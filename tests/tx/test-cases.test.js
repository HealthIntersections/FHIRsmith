// AUTO-GENERATED FILE - DO NOT EDIT
// Generated from test-cases.json
// Regenerate with: node generate-tests.js

const { runTest, startTxTests, finishTxTests, setForcedCaching } = require('../../tx/tests/test-runner');

describe('Tx Tests', () => {

  beforeAll(async () => {
    await startTxTests();
  }, 600000);
  afterAll(async () => {
    await finishTxTests();
  });
describe('metadata', () => {
  // tests for minimal requirements for metadata statements

  it("metadata" + 'R5', async () => {
    await runTest({"suite":"metadata","test":"metadata"}, "5.0");
  });

  it("metadata" + 'R4', async () => {
    await runTest({"suite":"metadata","test":"metadata"}, "4.0");
  });

  it("term-caps" + 'R5', async () => {
    await runTest({"suite":"metadata","test":"term-caps"}, "5.0");
  });

  it("term-caps" + 'R4', async () => {
    await runTest({"suite":"metadata","test":"term-caps"}, "4.0");
  });

});

describe('properties', () => {
  // Testing the ValueSet.compose.property element

  it("expand-with-valueset.compose.property-all-properties-wildcard" + 'R5', async () => {
    await runTest({"suite":"properties","test":"expand-with-valueset.compose.property-all-properties-wildcard"}, "5.0");
  });

  it("expand-with-valueset.compose.property-all-properties-wildcard" + 'R4', async () => {
    await runTest({"suite":"properties","test":"expand-with-valueset.compose.property-all-properties-wildcard"}, "4.0");
  });

  it("expand-with-valueset.compose.property-all-properties-enums" + 'R5', async () => {
    await runTest({"suite":"properties","test":"expand-with-valueset.compose.property-all-properties-enums"}, "5.0");
  });

  it("expand-with-valueset.compose.property-all-properties-enums" + 'R4', async () => {
    await runTest({"suite":"properties","test":"expand-with-valueset.compose.property-all-properties-enums"}, "4.0");
  });

});

describe('simple-cases', () => {
  // basic tests, setting up for the API tests to come

  it("simple-expand-all" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-all"}, "5.0");
  });

  it("simple-expand-all" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-all"}, "4.0");
  });

  it("simple-expand-active" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-active"}, "5.0");
  });

  it("simple-expand-active" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-active"}, "4.0");
  });

  it("simple-expand-inactive" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-inactive"}, "5.0");
  });

  it("simple-expand-inactive" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-inactive"}, "4.0");
  });

  it("simple-expand-enum" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum"}, "5.0");
  });

  it("simple-expand-enum" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum"}, "4.0");
  });

  it("simple-expand-enum-bad" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum-bad"}, "5.0");
  });

  it("simple-expand-enum-bad" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum-bad"}, "4.0");
  });

  it("simple-expand-enum-invalid" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum-invalid"}, "5.0");
  });

  it("simple-expand-enum-invalid" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum-invalid"}, "4.0");
  });

  it("simple-expand-isa-invalid" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-invalid"}, "5.0");
  });

  it("simple-expand-isa-invalid" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-invalid"}, "4.0");
  });

  it("simple-validate-enum-invalid" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-enum-invalid"}, "5.0");
  });

  it("simple-validate-enum-invalid" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-enum-invalid"}, "4.0");
  });

  it("simple-validate-isa-invalid" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-isa-invalid"}, "5.0");
  });

  it("simple-validate-isa-invalid" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-isa-invalid"}, "4.0");
  });

  it("simple-expand-isa" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa"}, "5.0");
  });

  it("simple-expand-isa" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa"}, "4.0");
  });

  it("simple-expand-child-of" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-child-of"}, "5.0");
  });

  it("simple-expand-child-of" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-child-of"}, "4.0");
  });

  it("simple-expand-concept-not-in" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-concept-not-in"}, "5.0");
  });

  it("simple-expand-concept-not-in" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-concept-not-in"}, "4.0");
  });

  it("simple-expand-code-not-in" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-code-not-in"}, "5.0");
  });

  it("simple-expand-code-not-in" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-code-not-in"}, "4.0");
  });

  it("simple-expand-isa-o2" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-o2"}, "5.0");
  });

  it("simple-expand-isa-o2" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-o2"}, "4.0");
  });

  it("simple-expand-isa-c2" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-c2"}, "5.0");
  });

  it("simple-expand-isa-c2" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-c2"}, "4.0");
  });

  it("simple-expand-isa-o2c2" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-o2c2"}, "5.0");
  });

  it("simple-expand-isa-o2c2" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-o2c2"}, "4.0");
  });

  it("simple-expand-prop" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop"}, "5.0");
  });

  it("simple-expand-prop" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop"}, "4.0");
  });

  it("simple-expand-repeating-prop" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-repeating-prop"}, "5.0");
  });

  it("simple-expand-repeating-prop" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-repeating-prop"}, "4.0");
  });

  it("simple-expand-repeating-prop-values" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-repeating-prop-values"}, "5.0");
  });

  it("simple-expand-repeating-prop-values" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-repeating-prop-values"}, "4.0");
  });

  it("simple-expand-regex" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex"}, "5.0");
  });

  it("simple-expand-regex" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex"}, "4.0");
  });

  it("simple-expand-regex-alt" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex-alt"}, "5.0");
  });

  it("simple-expand-regex-alt" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex-alt"}, "4.0");
  });

  it("simple-expand-regex2" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex2"}, "5.0");
  });

  it("simple-expand-regex2" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex2"}, "4.0");
  });

  it("simple-expand-regexp-prop" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regexp-prop"}, "5.0");
  });

  it("simple-expand-regexp-prop" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regexp-prop"}, "4.0");
  });

  it("simple-expand-regex-none" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex-none"}, "5.0");
  });

  it("simple-expand-regex-none" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex-none"}, "4.0");
  });

  it("simple-expand-prop-exists-true" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-exists-true"}, "5.0");
  });

  it("simple-expand-prop-exists-true" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-exists-true"}, "4.0");
  });

  it("simple-expand-prop-exists-false" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-exists-false"}, "5.0");
  });

  it("simple-expand-prop-exists-false" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-exists-false"}, "4.0");
  });

  it("simple-expand-prop-not-in" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-not-in"}, "5.0");
  });

  it("simple-expand-prop-not-in" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-not-in"}, "4.0");
  });

  it("simple-validate-prop-exists-true-good" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-true-good"}, "5.0");
  });

  it("simple-validate-prop-exists-true-good" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-true-good"}, "4.0");
  });

  it("simple-validate-prop-exists-true-bad" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-true-bad"}, "5.0");
  });

  it("simple-validate-prop-exists-true-bad" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-true-bad"}, "4.0");
  });

  it("simple-validate-prop-exists-false-good" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-false-good"}, "5.0");
  });

  it("simple-validate-prop-exists-false-good" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-false-good"}, "4.0");
  });

  it("simple-validate-prop-exists-false-bad" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-false-bad"}, "5.0");
  });

  it("simple-validate-prop-exists-false-bad" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-false-bad"}, "4.0");
  });

  it("simple-validate-prop-not-in-good" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-not-in-good"}, "5.0");
  });

  it("simple-validate-prop-not-in-good" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-not-in-good"}, "4.0");
  });

  it("simple-validate-prop-not-in-bad" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-not-in-bad"}, "5.0");
  });

  it("simple-validate-prop-not-in-bad" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-not-in-bad"}, "4.0");
  });

  it("simple-lookup-1" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-1"}, "5.0");
  });

  it("simple-lookup-1" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-1"}, "4.0");
  });

  it("simple-lookup-2" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-2"}, "5.0");
  });

  it("simple-lookup-2" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-2"}, "4.0");
  });

  it("simple-lookup-zxx" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-zxx"}, "5.0");
  });

  it("simple-lookup-zxx" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-zxx"}, "4.0");
  });

  it("simple-lookup-unknown-property" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-unknown-property"}, "5.0");
  });

  it("simple-lookup-unknown-property" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-unknown-property"}, "4.0");
  });

  it("simple-lookup-only-unknown-property" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-only-unknown-property"}, "5.0");
  });

  it("simple-lookup-only-unknown-property" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-only-unknown-property"}, "4.0");
  });

  it("simple-expand-unknown-property" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-unknown-property"}, "5.0");
  });

  it("simple-expand-unknown-property" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-unknown-property"}, "4.0");
  });

  it("simple-expand-all-count" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-all-count"}, "5.0");
  });

  it("simple-expand-all-count" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-all-count"}, "4.0");
  });

  it("simple-expand-contained" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained"}, "5.0");
  });

  it("simple-expand-contained" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained"}, "4.0");
  });

  it("simple-expand-contained-nested" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained-nested"}, "5.0");
  });

  it("simple-expand-contained-nested" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained-nested"}, "4.0");
  });

  it("simple-expand-contained-circular" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained-circular"}, "5.0");
  });

  it("simple-expand-contained-circular" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained-circular"}, "4.0");
  });

  it("simple-subsumes-parent" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-parent"}, "5.0");
  });

  it("simple-subsumes-parent" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-parent"}, "4.0");
  });

  it("simple-subsumes-child" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-child"}, "5.0");
  });

  it("simple-subsumes-child" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-child"}, "4.0");
  });

  it("simple-subsumes-equivalent" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-equivalent"}, "5.0");
  });

  it("simple-subsumes-equivalent" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-equivalent"}, "4.0");
  });

  it("simple-subsumes-transitive" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-transitive"}, "5.0");
  });

  it("simple-subsumes-transitive" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-transitive"}, "4.0");
  });

  it("simple-subsumes-siblings" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-siblings"}, "5.0");
  });

  it("simple-subsumes-siblings" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-siblings"}, "4.0");
  });

  it("simple-subsumes-unrelated" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unrelated"}, "5.0");
  });

  it("simple-subsumes-unrelated" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unrelated"}, "4.0");
  });

  it("simple-subsumes-root" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-root"}, "5.0");
  });

  it("simple-subsumes-root" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-root"}, "4.0");
  });

  it("simple-subsumes-unknown-code" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unknown-code"}, "5.0");
  });

  it("simple-subsumes-unknown-code" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unknown-code"}, "4.0");
  });

  it("simple-subsumes-parent-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-parent-coding"}, "5.0");
  });

  it("simple-subsumes-parent-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-parent-coding"}, "4.0");
  });

  it("simple-subsumes-child-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-child-coding"}, "5.0");
  });

  it("simple-subsumes-child-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-child-coding"}, "4.0");
  });

  it("simple-subsumes-equivalent-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-equivalent-coding"}, "5.0");
  });

  it("simple-subsumes-equivalent-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-equivalent-coding"}, "4.0");
  });

  it("simple-subsumes-transitive-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-transitive-coding"}, "5.0");
  });

  it("simple-subsumes-transitive-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-transitive-coding"}, "4.0");
  });

  it("simple-subsumes-siblings-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-siblings-coding"}, "5.0");
  });

  it("simple-subsumes-siblings-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-siblings-coding"}, "4.0");
  });

  it("simple-subsumes-unrelated-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unrelated-coding"}, "5.0");
  });

  it("simple-subsumes-unrelated-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unrelated-coding"}, "4.0");
  });

  it("simple-subsumes-root-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-root-coding"}, "5.0");
  });

  it("simple-subsumes-root-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-root-coding"}, "4.0");
  });

  it("simple-subsumes-unknown-code-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unknown-code-coding"}, "5.0");
  });

  it("simple-subsumes-unknown-code-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unknown-code-coding"}, "4.0");
  });

  it("simple-subsumes-no-system" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-no-system"}, "5.0");
  });

  it("simple-subsumes-no-system" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-no-system"}, "4.0");
  });

  it("simple-subsumes-no-system-coding" + 'R5', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-no-system-coding"}, "5.0");
  });

  it("simple-subsumes-no-system-coding" + 'R4', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-no-system-coding"}, "4.0");
  });

});

describe('parameters', () => {
  // Testing out the various expansion parameters that the IG publisher makes use of

  it("parameters-expand-all-hierarchy" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-hierarchy"}, "5.0");
  });

  it("parameters-expand-all-hierarchy" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-hierarchy"}, "4.0");
  });

  it("parameters-expand-enum-hierarchy" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-hierarchy"}, "5.0");
  });

  it("parameters-expand-enum-hierarchy" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-hierarchy"}, "4.0");
  });

  it("parameters-expand-isa-hierarchy" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-hierarchy"}, "5.0");
  });

  it("parameters-expand-isa-hierarchy" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-hierarchy"}, "4.0");
  });

  it("parameters-expand-all-active" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-active"}, "5.0");
  });

  it("parameters-expand-all-active" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-active"}, "4.0");
  });

  it("parameters-expand-active-active" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-active-active"}, "5.0");
  });

  it("parameters-expand-active-active" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-active-active"}, "4.0");
  });

  it("parameters-expand-inactive-active" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-inactive-active"}, "5.0");
  });

  it("parameters-expand-inactive-active" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-inactive-active"}, "4.0");
  });

  it("parameters-expand-enum-active" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-active"}, "5.0");
  });

  it("parameters-expand-enum-active" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-active"}, "4.0");
  });

  it("parameters-expand-isa-active" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-active"}, "5.0");
  });

  it("parameters-expand-isa-active" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-active"}, "4.0");
  });

  it("parameters-expand-all-inactive" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-inactive"}, "5.0");
  });

  it("parameters-expand-all-inactive" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-inactive"}, "4.0");
  });

  it("parameters-expand-active-inactive" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-active-inactive"}, "5.0");
  });

  it("parameters-expand-active-inactive" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-active-inactive"}, "4.0");
  });

  it("parameters-expand-inactive-inactive" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-inactive-inactive"}, "5.0");
  });

  it("parameters-expand-inactive-inactive" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-inactive-inactive"}, "4.0");
  });

  it("parameters-expand-enum-inactive" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-inactive"}, "5.0");
  });

  it("parameters-expand-enum-inactive" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-inactive"}, "4.0");
  });

  it("parameters-expand-isa-inactive" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-inactive"}, "5.0");
  });

  it("parameters-expand-isa-inactive" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-inactive"}, "4.0");
  });

  it("parameters-expand-all-designations" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-designations"}, "5.0");
  });

  it("parameters-expand-all-designations" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-designations"}, "4.0");
  });

  it("parameters-expand-enum-designations" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-designations"}, "5.0");
  });

  it("parameters-expand-enum-designations" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-designations"}, "4.0");
  });

  it("parameters-expand-isa-designations" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-designations"}, "5.0");
  });

  it("parameters-expand-isa-designations" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-designations"}, "4.0");
  });

  it("parameters-expand-all-definitions" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-definitions"}, "5.0");
  });

  it("parameters-expand-all-definitions" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-definitions"}, "4.0");
  });

  it("parameters-expand-enum-definitions" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions"}, "5.0");
  });

  it("parameters-expand-enum-definitions" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions"}, "4.0");
  });

  it("parameters-expand-isa-definitions" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-definitions"}, "5.0");
  });

  it("parameters-expand-isa-definitions" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-definitions"}, "4.0");
  });

  it("parameters-expand-all-definitions2" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-definitions2"}, "5.0");
  });

  it("parameters-expand-all-definitions2" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-definitions2"}, "4.0");
  });

  it("parameters-expand-enum-definitions2" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions2"}, "5.0");
  });

  it("parameters-expand-enum-definitions2" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions2"}, "4.0");
  });

  it("parameters-expand-enum-definitions3" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions3"}, "5.0");
  });

  it("parameters-expand-enum-definitions3" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions3"}, "4.0");
  });

  it("parameters-expand-isa-definitions2" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-definitions2"}, "5.0");
  });

  it("parameters-expand-isa-definitions2" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-definitions2"}, "4.0");
  });

  it("parameters-expand-all-property" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-property"}, "5.0");
  });

  it("parameters-expand-all-property" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-property"}, "4.0");
  });

  it("parameters-expand-enum-property" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-property"}, "5.0");
  });

  it("parameters-expand-enum-property" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-property"}, "4.0");
  });

  it("parameters-expand-isa-property" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-property"}, "5.0");
  });

  it("parameters-expand-isa-property" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-property"}, "4.0");
  });

  it("parameters-expand-supplement-none" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-none"}, "5.0");
  });

  it("parameters-expand-supplement-none" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-none"}, "4.0");
  });

  it("parameters-expand-supplement-good" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-good"}, "5.0");
  });

  it("parameters-expand-supplement-good" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-good"}, "4.0");
  });

  it("parameters-expand-supplement-bad" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-bad"}, "5.0");
  });

  it("parameters-expand-supplement-bad" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-bad"}, "4.0");
  });

  it("parameters-validate-supplement-none" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-none"}, "5.0");
  });

  it("parameters-validate-supplement-none" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-none"}, "4.0");
  });

  it("parameters-validate-supplement-good" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-good"}, "5.0");
  });

  it("parameters-validate-supplement-good" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-good"}, "4.0");
  });

  it("parameters-validate-supplement-bad" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-bad"}, "5.0");
  });

  it("parameters-validate-supplement-bad" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-bad"}, "4.0");
  });

  it("parameters-lookup-supplement-none" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-none"}, "5.0");
  });

  it("parameters-lookup-supplement-none" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-none"}, "4.0");
  });

  it("parameters-lookup-supplement-good" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-good"}, "5.0");
  });

  it("parameters-lookup-supplement-good" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-good"}, "4.0");
  });

  it("parameters-lookup-supplement-bad" + 'R5', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-bad"}, "5.0");
  });

  it("parameters-lookup-supplement-bad" + 'R4', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-bad"}, "4.0");
  });

});

describe('language', () => {
  // Testing returning language by request, getting the right designation

  it("language-echo-en-none" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-none"}, "5.0");
  });

  it("language-echo-en-none" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-none"}, "4.0");
  });

  it("language-echo-de-none" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-none"}, "5.0");
  });

  it("language-echo-de-none" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-none"}, "4.0");
  });

  it("language-echo-en-multi-none" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-none"}, "5.0");
  });

  it("language-echo-en-multi-none" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-none"}, "4.0");
  });

  it("language-echo-de-multi-none" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-none"}, "5.0");
  });

  it("language-echo-de-multi-none" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-none"}, "4.0");
  });

  it("language-echo-en-en-param" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-param"}, "5.0");
  });

  it("language-echo-en-en-param" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-param"}, "4.0");
  });

  it("language-echo-en-en-vs" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-vs"}, "5.0");
  });

  it("language-echo-en-en-vs" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-vs"}, "4.0");
  });

  it("language-echo-en-en-header" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-header"}, "5.0");
  });

  it("language-echo-en-en-header" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-header"}, "4.0");
  });

  it("language-echo-en-en-vslang" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-vslang"}, "5.0");
  });

  it("language-echo-en-en-vslang" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-vslang"}, "4.0");
  });

  it("language-echo-en-en-mixed" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-mixed"}, "5.0");
  });

  it("language-echo-en-en-mixed" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-mixed"}, "4.0");
  });

  it("language-echo-de-de-param" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-param"}, "5.0");
  });

  it("language-echo-de-de-param" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-param"}, "4.0");
  });

  it("language-echo-de-de-vs" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-vs"}, "5.0");
  });

  it("language-echo-de-de-vs" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-vs"}, "4.0");
  });

  it("language-echo-de-de-header" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-header"}, "5.0");
  });

  it("language-echo-de-de-header" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-header"}, "4.0");
  });

  it("language-echo-en-multi-en-param" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-param"}, "5.0");
  });

  it("language-echo-en-multi-en-param" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-param"}, "4.0");
  });

  it("language-echo-en-multi-en-vs" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-vs"}, "5.0");
  });

  it("language-echo-en-multi-en-vs" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-vs"}, "4.0");
  });

  it("language-echo-en-multi-en-header" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-header"}, "5.0");
  });

  it("language-echo-en-multi-en-header" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-header"}, "4.0");
  });

  it("language-echo-de-multi-de-param" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-param"}, "5.0");
  });

  it("language-echo-de-multi-de-param" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-param"}, "4.0");
  });

  it("language-echo-de-multi-de-vs" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-vs"}, "5.0");
  });

  it("language-echo-de-multi-de-vs" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-vs"}, "4.0");
  });

  it("language-echo-de-multi-de-header" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-header"}, "5.0");
  });

  it("language-echo-de-multi-de-header" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-header"}, "4.0");
  });

  it("language-echo-de-multi-de-header-unreadable" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-header-unreadable"}, "5.0");
  });

  it("language-echo-de-multi-de-header-unreadable" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-header-unreadable"}, "4.0");
  });

  it("language-xform-en-multi-de-soft" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-soft"}, "5.0");
  });

  it("language-xform-en-multi-de-soft" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-soft"}, "4.0");
  });

  it("language-xform-en-multi-de-hard" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-hard"}, "5.0");
  });

  it("language-xform-en-multi-de-hard" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-hard"}, "4.0");
  });

  it("language-lookup-en-multi-none" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-none"}, "5.0");
  });

  it("language-lookup-en-multi-none" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-none"}, "4.0");
  });

  it("language-lookup-en-multi-de-header" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-de-header"}, "5.0");
  });

  it("language-lookup-en-multi-de-header" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-de-header"}, "4.0");
  });

  it("language-lookup-en-multi-de-param" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-de-param"}, "5.0");
  });

  it("language-lookup-en-multi-de-param" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-de-param"}, "4.0");
  });

  it("language-xform-en-multi-de-default" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-default"}, "5.0");
  });

  it("language-xform-en-multi-de-default" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-default"}, "4.0");
  });

  it("language-xform-de-multi-en-soft" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-soft"}, "5.0");
  });

  it("language-xform-de-multi-en-soft" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-soft"}, "4.0");
  });

  it("language-xform-de-multi-en-hard" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-hard"}, "5.0");
  });

  it("language-xform-de-multi-en-hard" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-hard"}, "4.0");
  });

  it("language-xform-de-multi-en-default" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-default"}, "5.0");
  });

  it("language-xform-de-multi-en-default" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-default"}, "4.0");
  });

  it("language-echo-en-designation" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designation"}, "5.0");
  });

  it("language-echo-en-designation" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designation"}, "4.0");
  });

  it("language-echo-en-designation-bare" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designation-bare"}, "5.0");
  });

  it("language-echo-en-designation-bare" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designation-bare"}, "4.0");
  });

  it("language-echo-en-designations" + 'R5', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designations"}, "5.0");
  });

  it("language-echo-en-designations" + 'R4', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designations"}, "4.0");
  });

});

describe('language2', () => {
  // A series of tests that test display name validation for various permutations of languages

  it("validation-right-de-en" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-en"}, "5.0");
  });

  it("validation-right-de-en" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-en"}, "4.0");
  });

  it("validation-right-de-ende-N" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-ende-N"}, "5.0");
  });

  it("validation-right-de-ende-N" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-ende-N"}, "4.0");
  });

  it("validation-right-de-ende" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-ende"}, "5.0");
  });

  it("validation-right-de-ende" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-ende"}, "4.0");
  });

  it("validation-right-de-none" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-none"}, "5.0");
  });

  it("validation-right-de-none" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-none"}, "4.0");
  });

  it("validation-right-en-en" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-en"}, "5.0");
  });

  it("validation-right-en-en" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-en"}, "4.0");
  });

  it("validation-right-en-ende-N" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-ende-N"}, "5.0");
  });

  it("validation-right-en-ende-N" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-ende-N"}, "4.0");
  });

  it("validation-right-en-ende" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-ende"}, "5.0");
  });

  it("validation-right-en-ende" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-ende"}, "4.0");
  });

  it("validation-right-en-none" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-none"}, "5.0");
  });

  it("validation-right-en-none" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-none"}, "4.0");
  });

  it("validation-right-none-en" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-en"}, "5.0");
  });

  it("validation-right-none-en" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-en"}, "4.0");
  });

  it("validation-right-none-ende-N" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-ende-N"}, "5.0");
  });

  it("validation-right-none-ende-N" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-ende-N"}, "4.0");
  });

  it("validation-right-none-ende" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-ende"}, "5.0");
  });

  it("validation-right-none-ende" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-ende"}, "4.0");
  });

  it("validation-right-none-none" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-none"}, "5.0");
  });

  it("validation-right-none-none" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-none"}, "4.0");
  });

  it("validation-wrong-de-en" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-en"}, "5.0");
  });

  it("validation-wrong-de-en" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-en"}, "4.0");
  });

  it("validation-wrong-de-en-bad" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-en-bad"}, "5.0");
  });

  it("validation-wrong-de-en-bad" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-en-bad"}, "4.0");
  });

  it("validation-wrong-de-ende-N" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-ende-N"}, "5.0");
  });

  it("validation-wrong-de-ende-N" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-ende-N"}, "4.0");
  });

  it("validation-wrong-de-ende" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-ende"}, "5.0");
  });

  it("validation-wrong-de-ende" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-ende"}, "4.0");
  });

  it("validation-wrong-de-none" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-none"}, "5.0");
  });

  it("validation-wrong-de-none" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-none"}, "4.0");
  });

  it("validation-wrong-en-en" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-en"}, "5.0");
  });

  it("validation-wrong-en-en" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-en"}, "4.0");
  });

  it("validation-wrong-en-ende-N" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-ende-N"}, "5.0");
  });

  it("validation-wrong-en-ende-N" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-ende-N"}, "4.0");
  });

  it("validation-wrong-en-ende" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-ende"}, "5.0");
  });

  it("validation-wrong-en-ende" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-ende"}, "4.0");
  });

  it("validation-wrong-en-none" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-none"}, "5.0");
  });

  it("validation-wrong-en-none" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-none"}, "4.0");
  });

  it("validation-wrong-none-en" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-en"}, "5.0");
  });

  it("validation-wrong-none-en" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-en"}, "4.0");
  });

  it("validation-wrong-none-ende-N" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-ende-N"}, "5.0");
  });

  it("validation-wrong-none-ende-N" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-ende-N"}, "4.0");
  });

  it("validation-wrong-none-ende" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-ende"}, "5.0");
  });

  it("validation-wrong-none-ende" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-ende"}, "4.0");
  });

  it("validation-wrong-none-none" + 'R5', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-none"}, "5.0");
  });

  it("validation-wrong-none-none" + 'R4', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-none"}, "4.0");
  });

});

describe('global-lang-pack', () => {
  // Global language packs: a language pack (codesystem-supplement-type = lang-pack) marked with codesystem-supplement-global = true is used for the code system it supplements whether or not it is referenced; any other supplement is only used when it is referenced

  it("glp-cs-validate-de" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-de"}, "5.0");
  });

  it("glp-cs-validate-de" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-de"}, "4.0");
  });

  it("glp-validate-de" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-de"}, "5.0");
  });

  it("glp-validate-de" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-de"}, "4.0");
  });

  it("glp-validate-nl-unreferenced" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-nl-unreferenced"}, "5.0");
  });

  it("glp-validate-nl-unreferenced" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-nl-unreferenced"}, "4.0");
  });

  it("glp-validate-nl-referenced" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-nl-referenced"}, "5.0");
  });

  it("glp-validate-nl-referenced" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-nl-referenced"}, "4.0");
  });

  it("glp-cs-validate-nl-unreferenced" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-nl-unreferenced"}, "5.0");
  });

  it("glp-cs-validate-nl-unreferenced" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-nl-unreferenced"}, "4.0");
  });

  it("glp-cs-validate-nl-referenced" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-nl-referenced"}, "5.0");
  });

  it("glp-cs-validate-nl-referenced" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-nl-referenced"}, "4.0");
  });

  it("glp-lookup-de" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-de"}, "5.0");
  });

  it("glp-lookup-de" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-de"}, "4.0");
  });

  it("glp-lookup-nl-unreferenced" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-nl-unreferenced"}, "5.0");
  });

  it("glp-lookup-nl-unreferenced" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-nl-unreferenced"}, "4.0");
  });

  it("glp-lookup-other" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-other"}, "5.0");
  });

  it("glp-lookup-other" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-other"}, "4.0");
  });

  it("glp-expand-de" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-de"}, "5.0");
  });

  it("glp-expand-de" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-de"}, "4.0");
  });

  it("glp-expand-en" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-en"}, "5.0");
  });

  it("glp-expand-en" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-en"}, "4.0");
  });

  it("glp-expand-nl-unreferenced" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-nl-unreferenced"}, "5.0");
  });

  it("glp-expand-nl-unreferenced" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-nl-unreferenced"}, "4.0");
  });

  it("glp-own-expand-de" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-expand-de"}, "5.0");
  });

  it("glp-own-expand-de" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-expand-de"}, "4.0");
  });

  it("glp-own-lookup-de" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-lookup-de"}, "5.0");
  });

  it("glp-own-lookup-de" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-lookup-de"}, "4.0");
  });

  it("glp-own-validate-pack-display-de" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-validate-pack-display-de"}, "5.0");
  });

  it("glp-own-validate-pack-display-de" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-validate-pack-display-de"}, "4.0");
  });

  it("glp-expand-pinned-other-version" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-pinned-other-version"}, "5.0");
  });

  it("glp-expand-pinned-other-version" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-pinned-other-version"}, "4.0");
  });

  it("glp-expand-pinned-other-version-required" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-pinned-other-version-required"}, "5.0");
  });

  it("glp-expand-pinned-other-version-required" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-pinned-other-version-required"}, "4.0");
  });

  it("glp-cs-validate-pinned-other-version-required" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-pinned-other-version-required"}, "5.0");
  });

  it("glp-cs-validate-pinned-other-version-required" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-pinned-other-version-required"}, "4.0");
  });

  it("glp-cs-validate-server-supplement" + 'R5', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-server-supplement"}, "5.0");
  });

  it("glp-cs-validate-server-supplement" + 'R4', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-server-supplement"}, "4.0");
  });

});

describe('extension-codes', () => {
  // Extension-codes supplements: a code system reserves a code space (codesystem-reservedCodeSpace) for users to define their own codes, and a CodeSystem supplement of type extension-codes defines codes in it, with displays. A global one (codesystem-supplement-global) is used whether or not it is referenced, as if the code system defined the codes; one that is not global is only used when it is referenced. A code in the reserved code space that nothing in scope defines is valid, with the code space's default display (default-display, or User-assigned). In a value set, a reserved code is a member of an include of all of the code system (so its expansion is unclosed) and of an include that lists it; a filter never selects one

  it("ec-lookup-global" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-global"}, "5.0");
  });

  it("ec-lookup-global" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-global"}, "4.0");
  });

  it("ec-lookup-local-referenced" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-local-referenced"}, "5.0");
  });

  it("ec-lookup-local-referenced" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-local-referenced"}, "4.0");
  });

  it("ec-lookup-local-unreferenced" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-local-unreferenced"}, "5.0");
  });

  it("ec-lookup-local-unreferenced" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-local-unreferenced"}, "4.0");
  });

  it("ec-lookup-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-undefined"}, "5.0");
  });

  it("ec-lookup-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-undefined"}, "4.0");
  });

  it("ec-lookup-default-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-default-display"}, "5.0");
  });

  it("ec-lookup-default-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-default-display"}, "4.0");
  });

  it("ec-validate-global" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global"}, "5.0");
  });

  it("ec-validate-global" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global"}, "4.0");
  });

  it("ec-validate-global-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-display"}, "5.0");
  });

  it("ec-validate-global-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-display"}, "4.0");
  });

  it("ec-validate-global-wrong-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-wrong-display"}, "5.0");
  });

  it("ec-validate-global-wrong-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-wrong-display"}, "4.0");
  });

  it("ec-validate-global-wrong-display-lenient" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-wrong-display-lenient"}, "5.0");
  });

  it("ec-validate-global-wrong-display-lenient" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-wrong-display-lenient"}, "4.0");
  });

  it("ec-validate-local-referenced" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced"}, "5.0");
  });

  it("ec-validate-local-referenced" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced"}, "4.0");
  });

  it("ec-validate-local-referenced-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced-display"}, "5.0");
  });

  it("ec-validate-local-referenced-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced-display"}, "4.0");
  });

  it("ec-validate-local-referenced-wrong-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced-wrong-display"}, "5.0");
  });

  it("ec-validate-local-referenced-wrong-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced-wrong-display"}, "4.0");
  });

  it("ec-validate-local-unreferenced" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-unreferenced"}, "5.0");
  });

  it("ec-validate-local-unreferenced" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-unreferenced"}, "4.0");
  });

  it("ec-validate-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-undefined"}, "5.0");
  });

  it("ec-validate-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-undefined"}, "4.0");
  });

  it("ec-validate-default-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-default-display"}, "5.0");
  });

  it("ec-validate-default-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-default-display"}, "4.0");
  });

  it("ec-validate-outside" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-outside"}, "5.0");
  });

  it("ec-validate-outside" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-outside"}, "4.0");
  });

  it("ec-validate-supplement-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-supplement-display"}, "5.0");
  });

  it("ec-validate-supplement-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-supplement-display"}, "4.0");
  });

  it("ec-expand-enumerated" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-enumerated"}, "5.0");
  });

  it("ec-expand-enumerated" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-enumerated"}, "4.0");
  });

  it("ec-expand-enumerated-referenced" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-enumerated-referenced"}, "5.0");
  });

  it("ec-expand-enumerated-referenced" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-enumerated-referenced"}, "4.0");
  });

  it("ec-expand-all" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-all"}, "5.0");
  });

  it("ec-expand-all" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-all"}, "4.0");
  });

  it("ec-validate-global-referenced-wrong-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-referenced-wrong-display"}, "5.0");
  });

  it("ec-validate-global-referenced-wrong-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-referenced-wrong-display"}, "4.0");
  });

  it("ec-validate-global-referenced-wrong-display-lenient" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-referenced-wrong-display-lenient"}, "5.0");
  });

  it("ec-validate-global-referenced-wrong-display-lenient" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-referenced-wrong-display-lenient"}, "4.0");
  });

  it("ec-lookup-global-referenced" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-global-referenced"}, "5.0");
  });

  it("ec-lookup-global-referenced" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-global-referenced"}, "4.0");
  });

  it("ec-vs-validate-all-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-all-undefined"}, "5.0");
  });

  it("ec-vs-validate-all-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-all-undefined"}, "4.0");
  });

  it("ec-vs-validate-listed-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-listed-undefined"}, "5.0");
  });

  it("ec-vs-validate-listed-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-listed-undefined"}, "4.0");
  });

  it("ec-vs-validate-listed-a2" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-listed-a2"}, "5.0");
  });

  it("ec-vs-validate-listed-a2" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-listed-a2"}, "4.0");
  });

  it("ec-vs-expand-concept-in" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-concept-in"}, "5.0");
  });

  it("ec-vs-expand-concept-in" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-concept-in"}, "4.0");
  });

  it("ec-vs-validate-concept-in-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-concept-in-undefined"}, "5.0");
  });

  it("ec-vs-validate-concept-in-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-concept-in-undefined"}, "4.0");
  });

  it("ec-vs-expand-concept-not-in" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-concept-not-in"}, "5.0");
  });

  it("ec-vs-expand-concept-not-in" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-concept-not-in"}, "4.0");
  });

  it("ec-vs-validate-concept-not-in-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-concept-not-in-undefined"}, "5.0");
  });

  it("ec-vs-validate-concept-not-in-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-concept-not-in-undefined"}, "4.0");
  });

  it("ec-vs-expand-code-not-in" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-code-not-in"}, "5.0");
  });

  it("ec-vs-expand-code-not-in" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-code-not-in"}, "4.0");
  });

  it("ec-vs-validate-code-not-in-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-code-not-in-undefined"}, "5.0");
  });

  it("ec-vs-validate-code-not-in-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-code-not-in-undefined"}, "4.0");
  });

  it("ec-vs-expand-is-not-a" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-is-not-a"}, "5.0");
  });

  it("ec-vs-expand-is-not-a" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-is-not-a"}, "4.0");
  });

  it("ec-vs-validate-is-not-a-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-is-not-a-undefined"}, "5.0");
  });

  it("ec-vs-validate-is-not-a-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-is-not-a-undefined"}, "4.0");
  });

  it("ec-vs-expand-regex" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-regex"}, "5.0");
  });

  it("ec-vs-expand-regex" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-regex"}, "4.0");
  });

  it("ec-vs-validate-regex-undefined" + 'R5', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-regex-undefined"}, "5.0");
  });

  it("ec-vs-validate-regex-undefined" + 'R4', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-regex-undefined"}, "4.0");
  });

});

describe('extension-codes-3166', () => {
  // Extension-codes supplements for ISO 3166, whose user-assigned codes are its reserved code space. In the tx.fhir.org mode, since no general suite tests ISO 3166

  it("ec-3166-validate-global" + 'R5', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-global"}, "5.0");
  });

  it("ec-3166-validate-global" + 'R4', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-global"}, "4.0");
  });

  it("ec-3166-validate-global-wrong-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-global-wrong-display"}, "5.0");
  });

  it("ec-3166-validate-global-wrong-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-global-wrong-display"}, "4.0");
  });

  it("ec-3166-validate-local-referenced" + 'R5', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-local-referenced"}, "5.0");
  });

  it("ec-3166-validate-local-referenced" + 'R4', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-local-referenced"}, "4.0");
  });

  it("ec-3166-validate-local-referenced-wrong-display" + 'R5', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-local-referenced-wrong-display"}, "5.0");
  });

  it("ec-3166-validate-local-referenced-wrong-display" + 'R4', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-local-referenced-wrong-display"}, "4.0");
  });

  it("ec-3166-expand" + 'R5', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-expand"}, "5.0");
  });

  it("ec-3166-expand" + 'R4', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-expand"}, "4.0");
  });

  it("ec-3166-expand-referenced" + 'R5', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-expand-referenced"}, "5.0");
  });

  it("ec-3166-expand-referenced" + 'R4', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-expand-referenced"}, "4.0");
  });

});

describe('extensions', () => {
  // Testing proper handling of extensions, which depends on the extension

  it("extensions-echo-all" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-all"}, "5.0");
  });

  it("extensions-echo-all" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-all"}, "4.0");
  });

  it("extensions-echo-enumerated" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-enumerated"}, "5.0");
  });

  it("extensions-echo-enumerated" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-enumerated"}, "4.0");
  });

  it("extensions-echo-bad-supplement" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-bad-supplement"}, "5.0");
  });

  it("extensions-echo-bad-supplement" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-bad-supplement"}, "4.0");
  });

  it("validate-code-bad-supplement" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-code-bad-supplement"}, "5.0");
  });

  it("validate-code-bad-supplement" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-code-bad-supplement"}, "4.0");
  });

  it("validate-coding-bad-supplement" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-bad-supplement"}, "5.0");
  });

  it("validate-coding-bad-supplement" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-bad-supplement"}, "4.0");
  });

  it("validate-coding-bad-supplement-url" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-bad-supplement-url"}, "5.0");
  });

  it("validate-coding-bad-supplement-url" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-bad-supplement-url"}, "4.0");
  });

  it("validate-codeableconcept-bad-supplement" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-codeableconcept-bad-supplement"}, "5.0");
  });

  it("validate-codeableconcept-bad-supplement" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-codeableconcept-bad-supplement"}, "4.0");
  });

  it("validate-coding-good-supplement" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-good-supplement"}, "5.0");
  });

  it("validate-coding-good-supplement" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-good-supplement"}, "4.0");
  });

  it("validate-coding-good2-supplement" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-good2-supplement"}, "5.0");
  });

  it("validate-coding-good2-supplement" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-good2-supplement"}, "4.0");
  });

  it("validate-code-inactive-display-lenient" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive-display-lenient"}, "5.0");
  });

  it("validate-code-inactive-display-lenient" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive-display-lenient"}, "4.0");
  });

  it("validate-code-inactive-display-notlenient" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive-display-notlenient"}, "5.0");
  });

  it("validate-code-inactive-display-notlenient" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive-display-notlenient"}, "4.0");
  });

  it("validate-code-inactive" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive"}, "5.0");
  });

  it("validate-code-inactive" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive"}, "4.0");
  });

  it("lookup-supplements-hierarchy-child" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"lookup-supplements-hierarchy-child"}, "5.0");
  });

  it("lookup-supplements-hierarchy-child" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"lookup-supplements-hierarchy-child"}, "4.0");
  });

  it("lookup-supplements-hierarchy-grandchild" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"lookup-supplements-hierarchy-grandchild"}, "5.0");
  });

  it("lookup-supplements-hierarchy-grandchild" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"lookup-supplements-hierarchy-grandchild"}, "4.0");
  });

  it("validate-supplements-grandchild-wrong-display" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-supplements-grandchild-wrong-display"}, "5.0");
  });

  it("validate-supplements-grandchild-wrong-display" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-supplements-grandchild-wrong-display"}, "4.0");
  });

  it("validate-supplement-nolang-display" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-display"}, "5.0");
  });

  it("validate-supplement-nolang-display" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-display"}, "4.0");
  });

  it("validate-supplement-nolang-designation" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-designation"}, "5.0");
  });

  it("validate-supplement-nolang-designation" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-designation"}, "4.0");
  });

  it("validate-supplement-nolang-other-lang" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-other-lang"}, "5.0");
  });

  it("validate-supplement-nolang-other-lang" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-other-lang"}, "4.0");
  });

  it("expand-supplement-prop" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-prop"}, "5.0");
  });

  it("expand-supplement-prop" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-prop"}, "4.0");
  });

  it("expand-supplement-prop-base" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-prop-base"}, "5.0");
  });

  it("expand-supplement-prop-base" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-prop-base"}, "4.0");
  });

  it("validate-supplement-prop-base-code5" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-prop-base-code5"}, "5.0");
  });

  it("validate-supplement-prop-base-code5" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-prop-base-code5"}, "4.0");
  });

  it("validate-supplement-prop-base-code4" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-prop-base-code4"}, "5.0");
  });

  it("validate-supplement-prop-base-code4" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-prop-base-code4"}, "4.0");
  });

  it("expand-supplement-version" + 'R5', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-version"}, "5.0");
  });

  it("expand-supplement-version" + 'R4', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-version"}, "4.0");
  });

});

describe('validation', () => {
  // Testing various validation parameter combinations

  it("validation-simple-code-good" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good"}, "5.0");
  });

  it("validation-simple-code-good" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good"}, "4.0");
  });

  it("validation-simple-child-of-child" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-child-of-child"}, "5.0");
  });

  it("validation-simple-child-of-child" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-child-of-child"}, "4.0");
  });

  it("validation-simple-child-of-grandchild" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-child-of-grandchild"}, "5.0");
  });

  it("validation-simple-child-of-grandchild" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-child-of-grandchild"}, "4.0");
  });

  it("validation-simple-concept-not-in-listed" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-concept-not-in-listed"}, "5.0");
  });

  it("validation-simple-concept-not-in-listed" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-concept-not-in-listed"}, "4.0");
  });

  it("validation-simple-concept-not-in-child-of-listed" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-concept-not-in-child-of-listed"}, "5.0");
  });

  it("validation-simple-concept-not-in-child-of-listed" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-concept-not-in-child-of-listed"}, "4.0");
  });

  it("validation-simple-code-not-in-listed" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-not-in-listed"}, "5.0");
  });

  it("validation-simple-code-not-in-listed" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-not-in-listed"}, "4.0");
  });

  it("validation-simple-code-not-in-other" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-not-in-other"}, "5.0");
  });

  it("validation-simple-code-not-in-other" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-not-in-other"}, "4.0");
  });

  it("validation-simple-code-implied-good" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-implied-good"}, "5.0");
  });

  it("validation-simple-code-implied-good" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-implied-good"}, "4.0");
  });

  it("validation-simple-coding-good" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good"}, "5.0");
  });

  it("validation-simple-coding-good" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good"}, "4.0");
  });

  it("validation-simple-codeableconcept-good" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good"}, "5.0");
  });

  it("validation-simple-codeableconcept-good" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good"}, "4.0");
  });

  it("validation-simple-code-bad-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-code"}, "5.0");
  });

  it("validation-simple-code-bad-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-code"}, "4.0");
  });

  it("validation-simple-code-implied-bad-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-implied-bad-code"}, "5.0");
  });

  it("validation-simple-code-implied-bad-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-implied-bad-code"}, "4.0");
  });

  it("validation-simple-coding-bad-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-code"}, "5.0");
  });

  it("validation-simple-coding-bad-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-code"}, "4.0");
  });

  it("validation-simple-coding-bad-code-inactive" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-code-inactive"}, "5.0");
  });

  it("validation-simple-coding-bad-code-inactive" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-code-inactive"}, "4.0");
  });

  it("validation-simple-codeableconcept-bad-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-code"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-code"}, "4.0");
  });

  it("validation-simple-code-bad-valueSet" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-valueSet"}, "5.0");
  });

  it("validation-simple-code-bad-valueSet" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-valueSet"}, "4.0");
  });

  it("validation-simple-coding-bad-valueSet" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-valueSet"}, "5.0");
  });

  it("validation-simple-coding-bad-valueSet" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-valueSet"}, "4.0");
  });

  it("validation-simple-codeableconcept-bad-valueSet" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-valueSet"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-valueSet" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-valueSet"}, "4.0");
  });

  it("validation-simple-code-bad-import" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-import"}, "5.0");
  });

  it("validation-simple-code-bad-import" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-import"}, "4.0");
  });

  it("validation-simple-coding-bad-import" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-import"}, "5.0");
  });

  it("validation-simple-coding-bad-import" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-import"}, "4.0");
  });

  it("validation-simple-codeableconcept-bad-import" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-import"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-import" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-import"}, "4.0");
  });

  it("validation-simple-code-bad-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-system"}, "5.0");
  });

  it("validation-simple-code-bad-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-system"}, "4.0");
  });

  it("validation-simple-coding-bad-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system"}, "5.0");
  });

  it("validation-simple-coding-bad-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system"}, "4.0");
  });

  it("validation-simple-codeableconcept-unknown-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-unknown-system"}, "5.0");
  });

  it("validation-simple-codeableconcept-unknown-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-unknown-system"}, "4.0");
  });

  it("validation-simple-coding-bad-system2" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system2"}, "5.0");
  });

  it("validation-simple-coding-bad-system2" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system2"}, "4.0");
  });

  it("validation-simple-coding-bad-system-local" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system-local"}, "5.0");
  });

  it("validation-simple-coding-bad-system-local" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system-local"}, "4.0");
  });

  it("validation-simple-coding-no-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-no-system"}, "5.0");
  });

  it("validation-simple-coding-no-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-no-system"}, "4.0");
  });

  it("validation-simple-codeableconcept-bad-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-system"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-system"}, "4.0");
  });

  it("validation-simple-code-good-display" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-display"}, "5.0");
  });

  it("validation-simple-code-good-display" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-display"}, "4.0");
  });

  it("validation-simple-coding-good-display" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-display"}, "5.0");
  });

  it("validation-simple-coding-good-display" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-display"}, "4.0");
  });

  it("validation-simple-codeableconcept-good-display" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-display"}, "5.0");
  });

  it("validation-simple-codeableconcept-good-display" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-display"}, "4.0");
  });

  it("validation-simple-code-bad-display-lenient" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-lenient"}, "5.0");
  });

  it("validation-simple-code-bad-display-lenient" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-lenient"}, "4.0");
  });

  it("validation-simple-code-bad-display-notlenient" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-notlenient"}, "5.0");
  });

  it("validation-simple-code-bad-display-notlenient" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-notlenient"}, "4.0");
  });

  it("validation-simple-code-bad-display-ws" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-ws"}, "5.0");
  });

  it("validation-simple-code-bad-display-ws" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-ws"}, "4.0");
  });

  it("validation-simple-coding-bad-display" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-display"}, "5.0");
  });

  it("validation-simple-coding-bad-display" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-display"}, "4.0");
  });

  it("validation-simple-codeableconcept-bad-display" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-display"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-display" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-display"}, "4.0");
  });

  it("validation-simple-code-bad-display-warning" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-warning"}, "5.0");
  });

  it("validation-simple-code-bad-display-warning" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-warning"}, "4.0");
  });

  it("validation-simple-coding-bad-display-warning" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-display-warning"}, "5.0");
  });

  it("validation-simple-coding-bad-display-warning" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-display-warning"}, "4.0");
  });

  it("validation-simple-codeableconcept-bad-display-warning" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-display-warning"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-display-warning" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-display-warning"}, "4.0");
  });

  it("validation-simple-code-good-language" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-language"}, "5.0");
  });

  it("validation-simple-code-good-language" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-language"}, "4.0");
  });

  it("validation-simple-coding-good-language" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-language"}, "5.0");
  });

  it("validation-simple-coding-good-language" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-language"}, "4.0");
  });

  it("validation-simple-codeableconcept-good-language" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-language"}, "5.0");
  });

  it("validation-simple-codeableconcept-good-language" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-language"}, "4.0");
  });

  it("validation-simple-code-bad-language" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-language"}, "5.0");
  });

  it("validation-simple-code-bad-language" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-language"}, "4.0");
  });

  it("validation-simple-code-good-regex" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-regex"}, "5.0");
  });

  it("validation-simple-code-good-regex" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-regex"}, "4.0");
  });

  it("validation-simple-code-bad-regex" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-regex"}, "5.0");
  });

  it("validation-simple-code-bad-regex" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-regex"}, "4.0");
  });

  it("validation-simple-code-regex-none" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-regex-none"}, "5.0");
  });

  it("validation-simple-code-regex-none" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-regex-none"}, "4.0");
  });

  it("validation-simple-coding-bad-language" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language"}, "5.0");
  });

  it("validation-simple-coding-bad-language" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language"}, "4.0");
  });

  it("validation-simple-coding-bad-language-header" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-header"}, "5.0");
  });

  it("validation-simple-coding-bad-language-header" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-header"}, "4.0");
  });

  it("validation-simple-coding-bad-language-vs" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-vs"}, "5.0");
  });

  it("validation-simple-coding-bad-language-vs" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-vs"}, "4.0");
  });

  it("validation-simple-coding-bad-language-vslang" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-vslang"}, "5.0");
  });

  it("validation-simple-coding-bad-language-vslang" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-vslang"}, "4.0");
  });

  it("validation-simple-codeableconcept-bad-language" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-language"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-language" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-language"}, "4.0");
  });

  it("validation-simple-code-good-language-none" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-language-none"}, "5.0");
  });

  it("validation-simple-code-good-language-none" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-language-none"}, "4.0");
  });

  it("validation-simple-code-bad-language-none" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-language-none"}, "5.0");
  });

  it("validation-simple-code-bad-language-none" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-language-none"}, "4.0");
  });

  it("validation-simple-coding-good-language-none" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-language-none"}, "5.0");
  });

  it("validation-simple-coding-good-language-none" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-language-none"}, "4.0");
  });

  it("validation-simple-coding-bad-language-none" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-none"}, "5.0");
  });

  it("validation-simple-coding-bad-language-none" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-none"}, "4.0");
  });

  it("validation-simple-codeableconcept-good-language-none" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-language-none"}, "5.0");
  });

  it("validation-simple-codeableconcept-good-language-none" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-language-none"}, "4.0");
  });

  it("validation-simple-codeableconcept-bad-language-none" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-language-none"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-language-none" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-language-none"}, "4.0");
  });

  it("validation-complex-codeableconcept-full" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-complex-codeableconcept-full"}, "5.0");
  });

  it("validation-complex-codeableconcept-full" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-complex-codeableconcept-full"}, "4.0");
  });

  it("validation-complex-codeableconcept-vsonly" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-complex-codeableconcept-vsonly"}, "5.0");
  });

  it("validation-complex-codeableconcept-vsonly" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-complex-codeableconcept-vsonly"}, "4.0");
  });

  it("validation-cs-code-good" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-cs-code-good"}, "5.0");
  });

  it("validation-cs-code-good" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-cs-code-good"}, "4.0");
  });

  it("validation-cs-code-bad-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-cs-code-bad-code"}, "5.0");
  });

  it("validation-cs-code-bad-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-cs-code-bad-code"}, "4.0");
  });

  it("validation-contained-good" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-contained-good"}, "5.0");
  });

  it("validation-contained-good" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-contained-good"}, "4.0");
  });

  it("validation-contained-bad" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-contained-bad"}, "5.0");
  });

  it("validation-contained-bad" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-contained-bad"}, "4.0");
  });

  it("validation-contained-nested" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-contained-nested"}, "5.0");
  });

  it("validation-contained-nested" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-contained-nested"}, "4.0");
  });

  it("validation-missing-vs-code-no-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-code-no-system"}, "5.0");
  });

  it("validation-missing-vs-code-no-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-code-no-system"}, "4.0");
  });

  it("validation-missing-vs-system-no-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-system-no-code"}, "5.0");
  });

  it("validation-missing-vs-system-no-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-system-no-code"}, "4.0");
  });

  it("validation-missing-vs-nothing" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-nothing"}, "5.0");
  });

  it("validation-missing-vs-nothing" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-nothing"}, "4.0");
  });

  it("validation-missing-vs-coding-no-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-no-code"}, "5.0");
  });

  it("validation-missing-vs-coding-no-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-no-code"}, "4.0");
  });

  it("validation-missing-vs-coding-display-only" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-display-only"}, "5.0");
  });

  it("validation-missing-vs-coding-display-only" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-display-only"}, "4.0");
  });

  it("validation-missing-vs-cc-no-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-system"}, "5.0");
  });

  it("validation-missing-vs-cc-no-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-system"}, "4.0");
  });

  it("validation-missing-vs-cc-no-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-code"}, "5.0");
  });

  it("validation-missing-vs-cc-no-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-code"}, "4.0");
  });

  it("validation-missing-vs-cc-text-only" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-text-only"}, "5.0");
  });

  it("validation-missing-vs-cc-text-only" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-text-only"}, "4.0");
  });

  it("validation-missing-vs-cc-mixed" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-mixed"}, "5.0");
  });

  it("validation-missing-vs-cc-mixed" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-mixed"}, "4.0");
  });

  it("validation-missing-cs-code-no-url" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-code-no-url"}, "5.0");
  });

  it("validation-missing-cs-code-no-url" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-code-no-url"}, "4.0");
  });

  it("validation-missing-cs-url-no-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-url-no-code"}, "5.0");
  });

  it("validation-missing-cs-url-no-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-url-no-code"}, "4.0");
  });

  it("validation-missing-cs-nothing" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-nothing"}, "5.0");
  });

  it("validation-missing-cs-nothing" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-nothing"}, "4.0");
  });

  it("validation-missing-cs-coding-no-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-coding-no-code"}, "5.0");
  });

  it("validation-missing-cs-coding-no-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-coding-no-code"}, "4.0");
  });

  it("validation-missing-cs-coding-no-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-coding-no-system"}, "5.0");
  });

  it("validation-missing-cs-coding-no-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-coding-no-system"}, "4.0");
  });

  it("validation-missing-cs-cc-no-system" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-cc-no-system"}, "5.0");
  });

  it("validation-missing-cs-cc-no-system" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-cc-no-system"}, "4.0");
  });

  it("validation-missing-cs-cc-no-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-cc-no-code"}, "5.0");
  });

  it("validation-missing-cs-cc-no-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-cc-no-code"}, "4.0");
  });

  it("validation-missing-vs-coding-no-system-infer" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-no-system-infer"}, "5.0");
  });

  it("validation-missing-vs-coding-no-system-infer" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-no-system-infer"}, "4.0");
  });

  it("validation-missing-vs-cc-no-system-infer" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-system-infer"}, "5.0");
  });

  it("validation-missing-vs-cc-no-system-infer" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-system-infer"}, "4.0");
  });

  it("validation-vn-cs-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-code"}, "5.0");
  });

  it("validation-vn-cs-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-code"}, "4.0");
  });

  it("validation-vn-cs-coding" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding"}, "5.0");
  });

  it("validation-vn-cs-coding" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding"}, "4.0");
  });

  it("validation-vn-cs-cc" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-cc"}, "5.0");
  });

  it("validation-vn-cs-cc" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-cc"}, "4.0");
  });

  it("validation-vn-cs-coding-version-param" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding-version-param"}, "5.0");
  });

  it("validation-vn-cs-coding-version-param" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding-version-param"}, "4.0");
  });

  it("validation-vn-cs-coding-versioned" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding-versioned"}, "5.0");
  });

  it("validation-vn-cs-coding-versioned" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding-versioned"}, "4.0");
  });

  it("validation-vn-vs-code" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-code"}, "5.0");
  });

  it("validation-vn-vs-code" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-code"}, "4.0");
  });

  it("validation-vn-vs-coding" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding"}, "5.0");
  });

  it("validation-vn-vs-coding" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding"}, "4.0");
  });

  it("validation-vn-vs-cc" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-cc"}, "5.0");
  });

  it("validation-vn-vs-cc" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-cc"}, "4.0");
  });

  it("validation-vn-vs-coding-versioned" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-versioned"}, "5.0");
  });

  it("validation-vn-vs-coding-versioned" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-versioned"}, "4.0");
  });

  it("validation-vn-vs-coding-pinned" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-pinned"}, "5.0");
  });

  it("validation-vn-vs-coding-pinned" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-pinned"}, "4.0");
  });

  it("validation-vn-vs-coding-force" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-force"}, "5.0");
  });

  it("validation-vn-vs-coding-force" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-force"}, "4.0");
  });

  it("validation-vn-vs-coding-default" + 'R5', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-default"}, "5.0");
  });

  it("validation-vn-vs-coding-default" + 'R4', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-default"}, "4.0");
  });

});

describe('version', () => {
  // Testing various version issues. There's two versions of a code system, and three value sets that select different versions

  it("version-simple-code-bad-version1" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-simple-code-bad-version1"}, "5.0");
  });

  it("version-simple-code-bad-version1" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-simple-code-bad-version1"}, "4.0");
  });

  it("version-simple-coding-bad-version1" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-simple-coding-bad-version1"}, "5.0");
  });

  it("version-simple-coding-bad-version1" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-simple-coding-bad-version1"}, "4.0");
  });

  it("version-simple-codeableconcept-bad-version1" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-bad-version1"}, "5.0");
  });

  it("version-simple-codeableconcept-bad-version1" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-bad-version1"}, "4.0");
  });

  it("version-simple-codeableconcept-bad-version2" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-bad-version2"}, "5.0");
  });

  it("version-simple-codeableconcept-bad-version2" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-bad-version2"}, "4.0");
  });

  it("version-simple-code-good-version" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-simple-code-good-version"}, "5.0");
  });

  it("version-simple-code-good-version" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-simple-code-good-version"}, "4.0");
  });

  it("version-simple-coding-good-version" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-simple-coding-good-version"}, "5.0");
  });

  it("version-simple-coding-good-version" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-simple-coding-good-version"}, "4.0");
  });

  it("version-simple-codeableconcept-good-version" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-good-version"}, "5.0");
  });

  it("version-simple-codeableconcept-good-version" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-good-version"}, "4.0");
  });

  it("version-version-profile-none" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-version-profile-none"}, "5.0");
  });

  it("version-version-profile-none" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-version-profile-none"}, "4.0");
  });

  it("version-version-profile-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"version-version-profile-default"}, "5.0");
  });

  it("version-version-profile-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"version-version-profile-default"}, "4.0");
  });

  it("validation-version-profile-coding" + 'R5', async () => {
    await runTest({"suite":"version","test":"validation-version-profile-coding"}, "5.0");
  });

  it("validation-version-profile-coding" + 'R4', async () => {
    await runTest({"suite":"version","test":"validation-version-profile-coding"}, "4.0");
  });

  it("coding-vnn-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn"}, "5.0");
  });

  it("coding-vnn-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn"}, "4.0");
  });

  it("coding-v10-vs1w" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w"}, "5.0");
  });

  it("coding-v10-vs1w" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w"}, "4.0");
  });

  it("coding-v10-vs1wb" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb"}, "5.0");
  });

  it("coding-v10-vs1wb" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb"}, "4.0");
  });

  it("coding-v10-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10"}, "5.0");
  });

  it("coding-v10-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10"}, "4.0");
  });

  it("coding-v10-vs20" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20"}, "5.0");
  });

  it("coding-v10-vs20" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20"}, "4.0");
  });

  it("coding-v10-vsbb" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb"}, "5.0");
  });

  it("coding-v10-vsbb" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb"}, "4.0");
  });

  it("coding-v10-vsbb" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb"}, "5.0");
  });

  it("coding-v10-vsbb" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb"}, "4.0");
  });

  it("coding-v10-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn"}, "5.0");
  });

  it("coding-v10-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn"}, "4.0");
  });

  it("coding-vbb-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10"}, "5.0");
  });

  it("coding-vbb-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10"}, "4.0");
  });

  it("coding-vbb-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn"}, "5.0");
  });

  it("coding-vbb-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn"}, "4.0");
  });

  it("coding-vnn-vs1w" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w"}, "5.0");
  });

  it("coding-vnn-vs1w" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w"}, "4.0");
  });

  it("coding-vnn-vs1wb" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb"}, "5.0");
  });

  it("coding-vnn-vs1wb" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb"}, "4.0");
  });

  it("coding-vnn-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10"}, "5.0");
  });

  it("coding-vnn-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10"}, "4.0");
  });

  it("coding-vnn-vsbb" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb"}, "5.0");
  });

  it("coding-vnn-vsbb" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb"}, "4.0");
  });

  it("coding-vnn-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default"}, "5.0");
  });

  it("coding-vnn-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default"}, "4.0");
  });

  it("coding-v10-vs1w-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-default"}, "5.0");
  });

  it("coding-v10-vs1w-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-default"}, "4.0");
  });

  it("coding-v10-vs1wb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-default"}, "5.0");
  });

  it("coding-v10-vs1wb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-default"}, "4.0");
  });

  it("coding-v10-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-default"}, "5.0");
  });

  it("coding-v10-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-default"}, "4.0");
  });

  it("coding-v10-vs20-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-default"}, "5.0");
  });

  it("coding-v10-vs20-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-default"}, "4.0");
  });

  it("coding-v10-vsbb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-default"}, "5.0");
  });

  it("coding-v10-vsbb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-default"}, "4.0");
  });

  it("coding-v10-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-default"}, "5.0");
  });

  it("coding-v10-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-default"}, "4.0");
  });

  it("coding-vbb-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-default"}, "5.0");
  });

  it("coding-vbb-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-default"}, "4.0");
  });

  it("coding-vbb-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-default"}, "5.0");
  });

  it("coding-vbb-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-default"}, "4.0");
  });

  it("coding-vnn-vs1w-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-default"}, "5.0");
  });

  it("coding-vnn-vs1w-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-default"}, "4.0");
  });

  it("coding-vnn-vs1wb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-default"}, "5.0");
  });

  it("coding-vnn-vs1wb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-default"}, "4.0");
  });

  it("coding-vnn-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-default"}, "5.0");
  });

  it("coding-vnn-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-default"}, "4.0");
  });

  it("coding-vnn-vsbb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-default"}, "5.0");
  });

  it("coding-vnn-vsbb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-default"}, "4.0");
  });

  it("coding-vnn-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-check"}, "5.0");
  });

  it("coding-vnn-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-check"}, "4.0");
  });

  it("coding-v10-vs1w-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-check"}, "5.0");
  });

  it("coding-v10-vs1w-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-check"}, "4.0");
  });

  it("coding-v10-vs1wb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-check"}, "5.0");
  });

  it("coding-v10-vs1wb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-check"}, "4.0");
  });

  it("coding-v10-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-check"}, "5.0");
  });

  it("coding-v10-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-check"}, "4.0");
  });

  it("coding-v10-vs20-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-check"}, "5.0");
  });

  it("coding-v10-vs20-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-check"}, "4.0");
  });

  it("coding-v10-vsbb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-check"}, "5.0");
  });

  it("coding-v10-vsbb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-check"}, "4.0");
  });

  it("coding-v10-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-check"}, "5.0");
  });

  it("coding-v10-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-check"}, "4.0");
  });

  it("coding-vbb-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-check"}, "5.0");
  });

  it("coding-vbb-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-check"}, "4.0");
  });

  it("coding-vbb-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-check"}, "5.0");
  });

  it("coding-vbb-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-check"}, "4.0");
  });

  it("coding-vnn-vs1w-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-check"}, "5.0");
  });

  it("coding-vnn-vs1w-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-check"}, "4.0");
  });

  it("coding-vnn-vs1wb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-check"}, "5.0");
  });

  it("coding-vnn-vs1wb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-check"}, "4.0");
  });

  it("coding-vnn-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-check"}, "5.0");
  });

  it("coding-vnn-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-check"}, "4.0");
  });

  it("coding-vnn-vsbb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-check"}, "5.0");
  });

  it("coding-vnn-vsbb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-check"}, "4.0");
  });

  it("coding-vnn-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force"}, "5.0");
  });

  it("coding-vnn-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force"}, "4.0");
  });

  it("coding-v10-vs1w-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-force"}, "5.0");
  });

  it("coding-v10-vs1w-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-force"}, "4.0");
  });

  it("coding-v10-vs1wb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-force"}, "5.0");
  });

  it("coding-v10-vs1wb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-force"}, "4.0");
  });

  it("coding-v10-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-force"}, "5.0");
  });

  it("coding-v10-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-force"}, "4.0");
  });

  it("coding-v10-vs20-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-force"}, "5.0");
  });

  it("coding-v10-vs20-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-force"}, "4.0");
  });

  it("coding-v10-vsbb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-force"}, "5.0");
  });

  it("coding-v10-vsbb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-force"}, "4.0");
  });

  it("coding-v10-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-force"}, "5.0");
  });

  it("coding-v10-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-force"}, "4.0");
  });

  it("coding-vbb-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-force"}, "5.0");
  });

  it("coding-vbb-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-force"}, "4.0");
  });

  it("coding-vbb-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-force"}, "5.0");
  });

  it("coding-vbb-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-force"}, "4.0");
  });

  it("coding-vnn-vs1w-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-force"}, "5.0");
  });

  it("coding-vnn-vs1w-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-force"}, "4.0");
  });

  it("coding-vnn-vs1wb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-force"}, "5.0");
  });

  it("coding-vnn-vs1wb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-force"}, "4.0");
  });

  it("coding-vnn-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-force"}, "5.0");
  });

  it("coding-vnn-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-force"}, "4.0");
  });

  it("coding-vnn-vsbb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-force"}, "5.0");
  });

  it("coding-vnn-vsbb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-force"}, "4.0");
  });

  it("codeableconcept-vnn-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn"}, "5.0");
  });

  it("codeableconcept-vnn-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn"}, "4.0");
  });

  it("codeableconcept-v10-vs1w" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w"}, "5.0");
  });

  it("codeableconcept-v10-vs1w" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w"}, "4.0");
  });

  it("codeableconcept-v10-vs1wb" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb"}, "5.0");
  });

  it("codeableconcept-v10-vs1wb" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb"}, "4.0");
  });

  it("codeableconcept-v10-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10"}, "5.0");
  });

  it("codeableconcept-v10-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10"}, "4.0");
  });

  it("codeableconcept-v10-vs20" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20"}, "5.0");
  });

  it("codeableconcept-v10-vs20" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20"}, "4.0");
  });

  it("codeableconcept-v10-vsbb" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb"}, "5.0");
  });

  it("codeableconcept-v10-vsbb" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb"}, "4.0");
  });

  it("codeableconcept-v10-vsbb" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb"}, "5.0");
  });

  it("codeableconcept-v10-vsbb" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb"}, "4.0");
  });

  it("codeableconcept-v10-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn"}, "5.0");
  });

  it("codeableconcept-v10-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn"}, "4.0");
  });

  it("codeableconcept-vbb-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10"}, "5.0");
  });

  it("codeableconcept-vbb-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10"}, "4.0");
  });

  it("codeableconcept-vbb-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn"}, "5.0");
  });

  it("codeableconcept-vbb-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn"}, "4.0");
  });

  it("codeableconcept-vnn-vs1w" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w"}, "5.0");
  });

  it("codeableconcept-vnn-vs1w" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w"}, "4.0");
  });

  it("codeableconcept-vnn-vs1wb" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb"}, "5.0");
  });

  it("codeableconcept-vnn-vs1wb" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb"}, "4.0");
  });

  it("codeableconcept-vnn-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10"}, "5.0");
  });

  it("codeableconcept-vnn-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10"}, "4.0");
  });

  it("codeableconcept-vnn-vsbb" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb"}, "5.0");
  });

  it("codeableconcept-vnn-vsbb" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb"}, "4.0");
  });

  it("codeableconcept-vnn-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-default"}, "5.0");
  });

  it("codeableconcept-vnn-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-default"}, "4.0");
  });

  it("codeableconcept-v10-vs1w-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-default"}, "5.0");
  });

  it("codeableconcept-v10-vs1w-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-default"}, "4.0");
  });

  it("codeableconcept-v10-vs1wb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-default"}, "5.0");
  });

  it("codeableconcept-v10-vs1wb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-default"}, "4.0");
  });

  it("codeableconcept-v10-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-default"}, "5.0");
  });

  it("codeableconcept-v10-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-default"}, "4.0");
  });

  it("codeableconcept-v10-vs20-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-default"}, "5.0");
  });

  it("codeableconcept-v10-vs20-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-default"}, "4.0");
  });

  it("codeableconcept-v10-vsbb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-default"}, "5.0");
  });

  it("codeableconcept-v10-vsbb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-default"}, "4.0");
  });

  it("codeableconcept-v10-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-default"}, "5.0");
  });

  it("codeableconcept-v10-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-default"}, "4.0");
  });

  it("codeableconcept-vbb-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-default"}, "5.0");
  });

  it("codeableconcept-vbb-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-default"}, "4.0");
  });

  it("codeableconcept-vbb-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-default"}, "5.0");
  });

  it("codeableconcept-vbb-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-default"}, "4.0");
  });

  it("codeableconcept-vnn-vs1w-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-default"}, "5.0");
  });

  it("codeableconcept-vnn-vs1w-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-default"}, "4.0");
  });

  it("codeableconcept-vnn-vs1wb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-default"}, "5.0");
  });

  it("codeableconcept-vnn-vs1wb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-default"}, "4.0");
  });

  it("codeableconcept-vnn-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-default"}, "5.0");
  });

  it("codeableconcept-vnn-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-default"}, "4.0");
  });

  it("codeableconcept-vnn-vsbb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-default"}, "5.0");
  });

  it("codeableconcept-vnn-vsbb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-default"}, "4.0");
  });

  it("codeableconcept-vnn-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-check"}, "5.0");
  });

  it("codeableconcept-vnn-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-check"}, "4.0");
  });

  it("codeableconcept-v10-vs1w-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-check"}, "5.0");
  });

  it("codeableconcept-v10-vs1w-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-check"}, "4.0");
  });

  it("codeableconcept-v10-vs1wb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-check"}, "5.0");
  });

  it("codeableconcept-v10-vs1wb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-check"}, "4.0");
  });

  it("codeableconcept-v10-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-check"}, "5.0");
  });

  it("codeableconcept-v10-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-check"}, "4.0");
  });

  it("codeableconcept-v10-vs20-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-check"}, "5.0");
  });

  it("codeableconcept-v10-vs20-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-check"}, "4.0");
  });

  it("codeableconcept-v10-vsbb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-check"}, "5.0");
  });

  it("codeableconcept-v10-vsbb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-check"}, "4.0");
  });

  it("codeableconcept-v10-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-check"}, "5.0");
  });

  it("codeableconcept-v10-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-check"}, "4.0");
  });

  it("codeableconcept-vbb-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-check"}, "5.0");
  });

  it("codeableconcept-vbb-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-check"}, "4.0");
  });

  it("codeableconcept-vbb-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-check"}, "5.0");
  });

  it("codeableconcept-vbb-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-check"}, "4.0");
  });

  it("codeableconcept-vnn-vs1w-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-check"}, "5.0");
  });

  it("codeableconcept-vnn-vs1w-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-check"}, "4.0");
  });

  it("codeableconcept-vnn-vs1wb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-check"}, "5.0");
  });

  it("codeableconcept-vnn-vs1wb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-check"}, "4.0");
  });

  it("codeableconcept-vnn-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-check"}, "5.0");
  });

  it("codeableconcept-vnn-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-check"}, "4.0");
  });

  it("codeableconcept-vnn-vsbb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-check"}, "5.0");
  });

  it("codeableconcept-vnn-vsbb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-check"}, "4.0");
  });

  it("codeableconcept-vnn-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-force"}, "5.0");
  });

  it("codeableconcept-vnn-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-force"}, "4.0");
  });

  it("codeableconcept-v10-vs1w-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-force"}, "5.0");
  });

  it("codeableconcept-v10-vs1w-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-force"}, "4.0");
  });

  it("codeableconcept-v10-vs1wb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-force"}, "5.0");
  });

  it("codeableconcept-v10-vs1wb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-force"}, "4.0");
  });

  it("codeableconcept-v10-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-force"}, "5.0");
  });

  it("codeableconcept-v10-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-force"}, "4.0");
  });

  it("codeableconcept-v10-vs20-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-force"}, "5.0");
  });

  it("codeableconcept-v10-vs20-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-force"}, "4.0");
  });

  it("codeableconcept-v10-vsbb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-force"}, "5.0");
  });

  it("codeableconcept-v10-vsbb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-force"}, "4.0");
  });

  it("codeableconcept-v10-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-force"}, "5.0");
  });

  it("codeableconcept-v10-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-force"}, "4.0");
  });

  it("codeableconcept-vbb-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-force"}, "5.0");
  });

  it("codeableconcept-vbb-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-force"}, "4.0");
  });

  it("codeableconcept-vbb-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-force"}, "5.0");
  });

  it("codeableconcept-vbb-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-force"}, "4.0");
  });

  it("codeableconcept-vnn-vs1w-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-force"}, "5.0");
  });

  it("codeableconcept-vnn-vs1w-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-force"}, "4.0");
  });

  it("codeableconcept-vnn-vs1wb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-force"}, "5.0");
  });

  it("codeableconcept-vnn-vs1wb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-force"}, "4.0");
  });

  it("codeableconcept-vnn-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-force"}, "5.0");
  });

  it("codeableconcept-vnn-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-force"}, "4.0");
  });

  it("codeableconcept-vnn-vsbb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-force"}, "5.0");
  });

  it("codeableconcept-vnn-vsbb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-force"}, "4.0");
  });

  it("code-vnn-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn"}, "5.0");
  });

  it("code-vnn-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn"}, "4.0");
  });

  it("code-v10-vs1w" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w"}, "5.0");
  });

  it("code-v10-vs1w" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w"}, "4.0");
  });

  it("code-v10-vs1wb" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb"}, "5.0");
  });

  it("code-v10-vs1wb" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb"}, "4.0");
  });

  it("code-v10-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10"}, "5.0");
  });

  it("code-v10-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10"}, "4.0");
  });

  it("code-v10-vs20" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20"}, "5.0");
  });

  it("code-v10-vs20" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20"}, "4.0");
  });

  it("code-v10-vsbb" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb"}, "5.0");
  });

  it("code-v10-vsbb" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb"}, "4.0");
  });

  it("code-v10-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn"}, "5.0");
  });

  it("code-v10-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn"}, "4.0");
  });

  it("code-vbb-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10"}, "5.0");
  });

  it("code-vbb-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10"}, "4.0");
  });

  it("code-vbb-vsnn" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn"}, "5.0");
  });

  it("code-vbb-vsnn" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn"}, "4.0");
  });

  it("code-vnn-vs1w" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w"}, "5.0");
  });

  it("code-vnn-vs1w" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w"}, "4.0");
  });

  it("code-vnn-vs1wb" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb"}, "5.0");
  });

  it("code-vnn-vs1wb" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb"}, "4.0");
  });

  it("code-vnn-vs10" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10"}, "5.0");
  });

  it("code-vnn-vs10" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10"}, "4.0");
  });

  it("code-vnn-vsbb" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb"}, "5.0");
  });

  it("code-vnn-vsbb" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb"}, "4.0");
  });

  it("code-vnn-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-default"}, "5.0");
  });

  it("code-vnn-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-default"}, "4.0");
  });

  it("code-v10-vs1w-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-default"}, "5.0");
  });

  it("code-v10-vs1w-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-default"}, "4.0");
  });

  it("code-v10-vs1wb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-default"}, "5.0");
  });

  it("code-v10-vs1wb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-default"}, "4.0");
  });

  it("code-v10-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-default"}, "5.0");
  });

  it("code-v10-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-default"}, "4.0");
  });

  it("code-v10-vs20-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-default"}, "5.0");
  });

  it("code-v10-vs20-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-default"}, "4.0");
  });

  it("code-v10-vsbb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-default"}, "5.0");
  });

  it("code-v10-vsbb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-default"}, "4.0");
  });

  it("code-v10-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-default"}, "5.0");
  });

  it("code-v10-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-default"}, "4.0");
  });

  it("code-vbb-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-default"}, "5.0");
  });

  it("code-vbb-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-default"}, "4.0");
  });

  it("code-vbb-vsnn-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-default"}, "5.0");
  });

  it("code-vbb-vsnn-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-default"}, "4.0");
  });

  it("code-vnn-vs1wb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-default"}, "5.0");
  });

  it("code-vnn-vs1wb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-default"}, "4.0");
  });

  it("code-vnn-vs10-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-default"}, "5.0");
  });

  it("code-vnn-vs10-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-default"}, "4.0");
  });

  it("code-vnn-vsbb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-default"}, "5.0");
  });

  it("code-vnn-vsbb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-default"}, "4.0");
  });

  it("code-vnn-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-check"}, "5.0");
  });

  it("code-vnn-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-check"}, "4.0");
  });

  it("code-v10-vs1w-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-check"}, "5.0");
  });

  it("code-v10-vs1w-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-check"}, "4.0");
  });

  it("code-v10-vs1wb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-check"}, "5.0");
  });

  it("code-v10-vs1wb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-check"}, "4.0");
  });

  it("code-v10-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-check"}, "5.0");
  });

  it("code-v10-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-check"}, "4.0");
  });

  it("code-v10-vs20-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-check"}, "5.0");
  });

  it("code-v10-vs20-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-check"}, "4.0");
  });

  it("code-v10-vsbb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-check"}, "5.0");
  });

  it("code-v10-vsbb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-check"}, "4.0");
  });

  it("code-v10-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-check"}, "5.0");
  });

  it("code-v10-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-check"}, "4.0");
  });

  it("code-vbb-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-check"}, "5.0");
  });

  it("code-vbb-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-check"}, "4.0");
  });

  it("code-vbb-vsnn-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-check"}, "5.0");
  });

  it("code-vbb-vsnn-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-check"}, "4.0");
  });

  it("code-vnn-vs1w-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w-check"}, "5.0");
  });

  it("code-vnn-vs1w-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w-check"}, "4.0");
  });

  it("code-vnn-vs1wb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-check"}, "5.0");
  });

  it("code-vnn-vs1wb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-check"}, "4.0");
  });

  it("code-vnn-vs10-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-check"}, "5.0");
  });

  it("code-vnn-vs10-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-check"}, "4.0");
  });

  it("code-vnn-vsbb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-check"}, "5.0");
  });

  it("code-vnn-vsbb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-check"}, "4.0");
  });

  it("code-vnn-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-force"}, "5.0");
  });

  it("code-vnn-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-force"}, "4.0");
  });

  it("code-v10-vs1w-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-force"}, "5.0");
  });

  it("code-v10-vs1w-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-force"}, "4.0");
  });

  it("code-v10-vs1wb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-force"}, "5.0");
  });

  it("code-v10-vs1wb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-force"}, "4.0");
  });

  it("code-v10-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-force"}, "5.0");
  });

  it("code-v10-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-force"}, "4.0");
  });

  it("code-v10-vs20-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-force"}, "5.0");
  });

  it("code-v10-vs20-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-force"}, "4.0");
  });

  it("code-v10-vsbb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-force"}, "5.0");
  });

  it("code-v10-vsbb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-force"}, "4.0");
  });

  it("code-v10-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-force"}, "5.0");
  });

  it("code-v10-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-force"}, "4.0");
  });

  it("code-vbb-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-force"}, "5.0");
  });

  it("code-vbb-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-force"}, "4.0");
  });

  it("code-vbb-vsnn-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-force"}, "5.0");
  });

  it("code-vbb-vsnn-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-force"}, "4.0");
  });

  it("code-vnn-vs1w-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w-force"}, "5.0");
  });

  it("code-vnn-vs1w-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w-force"}, "4.0");
  });

  it("code-vnn-vs1wb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-force"}, "5.0");
  });

  it("code-vnn-vs1wb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-force"}, "4.0");
  });

  it("code-vnn-vs10-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-force"}, "5.0");
  });

  it("code-vnn-vs10-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-force"}, "4.0");
  });

  it("code-vnn-vsbb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-force"}, "5.0");
  });

  it("code-vnn-vsbb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-force"}, "4.0");
  });

  it("code-vnn-vsmix-1" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsmix-1"}, "5.0");
  });

  it("code-vnn-vsmix-1" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsmix-1"}, "4.0");
  });

  it("code-vnn-vsmix-2" + 'R5', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsmix-2"}, "5.0");
  });

  it("code-vnn-vsmix-2" + 'R4', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsmix-2"}, "4.0");
  });

  it("vs-expand-all-v" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v"}, "5.0");
  });

  it("vs-expand-all-v" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v"}, "4.0");
  });

  it("vs-expand-all-v1" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1"}, "5.0");
  });

  it("vs-expand-all-v1" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1"}, "4.0");
  });

  it("vs-expand-all-v2" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2"}, "5.0");
  });

  it("vs-expand-all-v2" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2"}, "4.0");
  });

  it("vs-expand-v-mixed" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed"}, "5.0");
  });

  it("vs-expand-v-mixed" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed"}, "4.0");
  });

  it("vs-expand-v-n-request" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-request"}, "5.0");
  });

  it("vs-expand-v-n-request" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-request"}, "4.0");
  });

  it("vs-expand-v-w" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w"}, "5.0");
  });

  it("vs-expand-v-w" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w"}, "4.0");
  });

  it("vs-expand-v-wb" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb"}, "5.0");
  });

  it("vs-expand-v-wb" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb"}, "4.0");
  });

  it("vs-expand-v1" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1"}, "5.0");
  });

  it("vs-expand-v1" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1"}, "4.0");
  });

  it("vs-expand-v2" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2"}, "5.0");
  });

  it("vs-expand-v2" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2"}, "4.0");
  });

  it("vs-expand-all-v-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-force"}, "5.0");
  });

  it("vs-expand-all-v-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-force"}, "4.0");
  });

  it("vs-expand-all-v1-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-force"}, "5.0");
  });

  it("vs-expand-all-v1-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-force"}, "4.0");
  });

  it("vs-expand-all-v2-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-force"}, "5.0");
  });

  it("vs-expand-all-v2-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-force"}, "4.0");
  });

  it("vs-expand-v-mixed-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-force"}, "5.0");
  });

  it("vs-expand-v-mixed-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-force"}, "4.0");
  });

  it("vs-expand-v-n-force-request" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-request"}, "5.0");
  });

  it("vs-expand-v-n-force-request" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-request"}, "4.0");
  });

  it("vs-expand-v-w-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-force"}, "5.0");
  });

  it("vs-expand-v-w-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-force"}, "4.0");
  });

  it("vs-expand-v-wb-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-force"}, "5.0");
  });

  it("vs-expand-v-wb-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-force"}, "4.0");
  });

  it("vs-expand-v1-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-force"}, "5.0");
  });

  it("vs-expand-v1-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-force"}, "4.0");
  });

  it("vs-expand-v2-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-force"}, "5.0");
  });

  it("vs-expand-v2-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-force"}, "4.0");
  });

  it("vs-expand-stale-import" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-stale-import"}, "5.0");
  });

  it("vs-expand-stale-import" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-stale-import"}, "4.0");
  });

  it("vs-expand-stale-import-force" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-stale-import-force"}, "5.0");
  });

  it("vs-expand-stale-import-force" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-stale-import-force"}, "4.0");
  });

  it("vs-expand-all-v-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-default"}, "5.0");
  });

  it("vs-expand-all-v-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-default"}, "4.0");
  });

  it("vs-expand-all-v1-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-default"}, "5.0");
  });

  it("vs-expand-all-v1-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-default"}, "4.0");
  });

  it("vs-expand-all-v2-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-default"}, "5.0");
  });

  it("vs-expand-all-v2-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-default"}, "4.0");
  });

  it("vs-expand-v-mixed-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-default"}, "5.0");
  });

  it("vs-expand-v-mixed-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-default"}, "4.0");
  });

  it("vs-expand-v-n-default-request" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-request"}, "5.0");
  });

  it("vs-expand-v-n-default-request" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-request"}, "4.0");
  });

  it("vs-expand-v-w-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-default"}, "5.0");
  });

  it("vs-expand-v-w-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-default"}, "4.0");
  });

  it("vs-expand-v-wb-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-default"}, "5.0");
  });

  it("vs-expand-v-wb-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-default"}, "4.0");
  });

  it("vs-expand-v1-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-default"}, "5.0");
  });

  it("vs-expand-v1-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-default"}, "4.0");
  });

  it("vs-expand-v2-default" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-default"}, "5.0");
  });

  it("vs-expand-v2-default" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-default"}, "4.0");
  });

  it("vs-expand-all-v-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-check"}, "5.0");
  });

  it("vs-expand-all-v-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-check"}, "4.0");
  });

  it("vs-expand-all-v1-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-check"}, "5.0");
  });

  it("vs-expand-all-v1-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-check"}, "4.0");
  });

  it("vs-expand-all-v2-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-check"}, "5.0");
  });

  it("vs-expand-all-v2-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-check"}, "4.0");
  });

  it("vs-expand-v-mixed-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-check"}, "5.0");
  });

  it("vs-expand-v-mixed-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-check"}, "4.0");
  });

  it("vs-expand-v-n-check-request" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-check-request"}, "5.0");
  });

  it("vs-expand-v-n-check-request" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-check-request"}, "4.0");
  });

  it("vs-expand-v-w-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-check"}, "5.0");
  });

  it("vs-expand-v-w-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-check"}, "4.0");
  });

  it("vs-expand-v-wb-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-check"}, "5.0");
  });

  it("vs-expand-v-wb-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-check"}, "4.0");
  });

  it("vs-expand-v1-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-check"}, "5.0");
  });

  it("vs-expand-v1-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-check"}, "4.0");
  });

  it("vs-expand-v2-check" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-check"}, "5.0");
  });

  it("vs-expand-v2-check" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-check"}, "4.0");
  });

  it("vs-expand-versionless" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-versionless"}, "5.0");
  });

  it("vs-expand-versionless" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-versionless"}, "4.0");
  });

  it("vs-expand-v-n-default-repeated" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-repeated"}, "5.0");
  });

  it("vs-expand-v-n-default-repeated" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-repeated"}, "4.0");
  });

  it("coding-vnn-vsnn-default-repeated" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default-repeated"}, "5.0");
  });

  it("coding-vnn-vsnn-default-repeated" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default-repeated"}, "4.0");
  });

  it("vs-expand-v-n-default-multiple" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-multiple"}, "5.0");
  });

  it("vs-expand-v-n-default-multiple" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-multiple"}, "4.0");
  });

  it("coding-vnn-vsnn-default-multiple" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default-multiple"}, "5.0");
  });

  it("coding-vnn-vsnn-default-multiple" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default-multiple"}, "4.0");
  });

  it("vs-expand-v-n-force-repeated" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-repeated"}, "5.0");
  });

  it("vs-expand-v-n-force-repeated" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-repeated"}, "4.0");
  });

  it("coding-vnn-vsnn-force-repeated" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force-repeated"}, "5.0");
  });

  it("coding-vnn-vsnn-force-repeated" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force-repeated"}, "4.0");
  });

  it("vs-expand-v-n-force-multiple" + 'R5', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-multiple"}, "5.0");
  });

  it("vs-expand-v-n-force-multiple" + 'R4', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-multiple"}, "4.0");
  });

  it("coding-vnn-vsnn-force-multiple" + 'R5', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force-multiple"}, "5.0");
  });

  it("coding-vnn-vsnn-force-multiple" + 'R4', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force-multiple"}, "4.0");
  });

});

describe('overload', () => {
  // A set of tests that test out handling of value sets that cross versions of the same code system

  it("expand-all" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-all"}, "5.0");
  });

  it("expand-all" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-all"}, "4.0");
  });

  it("expand-all-versioned" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-all-versioned"}, "5.0");
  });

  it("expand-all-versioned" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-all-versioned"}, "4.0");
  });

  it("expand-all-merged" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-all-merged"}, "5.0");
  });

  it("expand-all-merged" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-all-merged"}, "4.0");
  });

  it("expand-enum-good" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-enum-good"}, "5.0");
  });

  it("expand-enum-good" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-enum-good"}, "4.0");
  });

  it("expand-enum-bad" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-enum-bad"}, "5.0");
  });

  it("expand-enum-bad" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-enum-bad"}, "4.0");
  });

  it("expand-exclude" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-exclude"}, "5.0");
  });

  it("expand-exclude" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-exclude"}, "4.0");
  });

  it("expand-exclude-versioned" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-versioned"}, "5.0");
  });

  it("expand-exclude-versioned" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-versioned"}, "4.0");
  });

  it("expand-exclude-merged" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-merged"}, "5.0");
  });

  it("expand-exclude-merged" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-merged"}, "4.0");
  });

  it("validate-all-good" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-all-good"}, "5.0");
  });

  it("validate-all-good" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-all-good"}, "4.0");
  });

  it("validate-all-good2" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-all-good2"}, "5.0");
  });

  it("validate-all-good2" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-all-good2"}, "4.0");
  });

  it("validate-all-good3" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-all-good3"}, "5.0");
  });

  it("validate-all-good3" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-all-good3"}, "4.0");
  });

  it("validate-all-good4" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-all-good4"}, "5.0");
  });

  it("validate-all-good4" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-all-good4"}, "4.0");
  });

  it("validate-all-bad2" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-all-bad2"}, "5.0");
  });

  it("validate-all-bad2" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-all-bad2"}, "4.0");
  });

  it("validate-all-bad2v" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-all-bad2v"}, "5.0");
  });

  it("validate-all-bad2v" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-all-bad2v"}, "4.0");
  });

  it("expand-all-sysver" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-all-sysver"}, "5.0");
  });

  it("expand-all-sysver" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-all-sysver"}, "4.0");
  });

  it("expand-exclude-enum" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-enum"}, "5.0");
  });

  it("expand-exclude-enum" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-enum"}, "4.0");
  });

  it("expand-mixed" + 'R5', async () => {
    await runTest({"suite":"overload","test":"expand-mixed"}, "5.0");
  });

  it("expand-mixed" + 'R4', async () => {
    await runTest({"suite":"overload","test":"expand-mixed"}, "4.0");
  });

  it("validate-bad-enum-code1" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-bad-enum-code1"}, "5.0");
  });

  it("validate-bad-enum-code1" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-bad-enum-code1"}, "4.0");
  });

  it("validate-bad-exclude-code1" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-bad-exclude-code1"}, "5.0");
  });

  it("validate-bad-exclude-code1" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-bad-exclude-code1"}, "4.0");
  });

  it("validate-bad-unknown" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-bad-unknown"}, "5.0");
  });

  it("validate-bad-unknown" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-bad-unknown"}, "4.0");
  });

  it("validate-v1code2-wrongdisplay" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-v1code2-wrongdisplay"}, "5.0");
  });

  it("validate-v1code2-wrongdisplay" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-v1code2-wrongdisplay"}, "4.0");
  });

  it("validate-bad-v1code4" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-bad-v1code4"}, "5.0");
  });

  it("validate-bad-v1code4" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-bad-v1code4"}, "4.0");
  });

  it("validate-bad-v2code3" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-bad-v2code3"}, "5.0");
  });

  it("validate-bad-v2code3" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-bad-v2code3"}, "4.0");
  });

  it("validate-good-code2-v1display" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-good-code2-v1display"}, "5.0");
  });

  it("validate-good-code2-v1display" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-good-code2-v1display"}, "4.0");
  });

  it("validate-good-enum-code3" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-good-enum-code3"}, "5.0");
  });

  it("validate-good-enum-code3" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-good-enum-code3"}, "4.0");
  });

  it("validate-good-exclude-code4" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-good-exclude-code4"}, "5.0");
  });

  it("validate-good-exclude-code4" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-good-exclude-code4"}, "4.0");
  });

  it("validate-good-v1code1" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-good-v1code1"}, "5.0");
  });

  it("validate-good-v1code1" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-good-v1code1"}, "4.0");
  });

  it("validate-good-v1code2-display" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-good-v1code2-display"}, "5.0");
  });

  it("validate-good-v1code2-display" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-good-v1code2-display"}, "4.0");
  });

  it("validate-good2a" + 'R5', async () => {
    await runTest({"suite":"overload","test":"validate-good2a"}, "5.0");
  });

  it("validate-good2a" + 'R4', async () => {
    await runTest({"suite":"overload","test":"validate-good2a"}, "4.0");
  });

});

describe('fragment', () => {
  // Testing handling a code system fragment

  it("fragment-expansion" + 'R5', async () => {
    await runTest({"suite":"fragment","test":"fragment-expansion"}, "5.0");
  });

  it("fragment-expansion" + 'R4', async () => {
    await runTest({"suite":"fragment","test":"fragment-expansion"}, "4.0");
  });

  it("validation-fragment-code-good" + 'R5', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-code-good"}, "5.0");
  });

  it("validation-fragment-code-good" + 'R4', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-code-good"}, "4.0");
  });

  it("validation-fragment-coding-good" + 'R5', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-coding-good"}, "5.0");
  });

  it("validation-fragment-coding-good" + 'R4', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-coding-good"}, "4.0");
  });

  it("validation-fragment-codeableconcept-good" + 'R5', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-codeableconcept-good"}, "5.0");
  });

  it("validation-fragment-codeableconcept-good" + 'R4', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-codeableconcept-good"}, "4.0");
  });

  it("validation-fragment-code-bad-code" + 'R5', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-code-bad-code"}, "5.0");
  });

  it("validation-fragment-code-bad-code" + 'R4', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-code-bad-code"}, "4.0");
  });

  it("validation-fragment-coding-bad-code" + 'R5', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-coding-bad-code"}, "5.0");
  });

  it("validation-fragment-coding-bad-code" + 'R4', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-coding-bad-code"}, "4.0");
  });

  it("validation-fragment-codeableconcept-bad-code" + 'R5', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-codeableconcept-bad-code"}, "5.0");
  });

  it("validation-fragment-codeableconcept-bad-code" + 'R4', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-codeableconcept-bad-code"}, "4.0");
  });

});

describe('big', () => {
  // Testing handling a big code system

  it("big-echo-no-limit" + 'R5', async () => {
    await runTest({"suite":"big","test":"big-echo-no-limit"}, "5.0");
  });

  it("big-echo-no-limit" + 'R4', async () => {
    await runTest({"suite":"big","test":"big-echo-no-limit"}, "4.0");
  });

  it("big-echo-zero-fifty-limit" + 'R5', async () => {
    await runTest({"suite":"big","test":"big-echo-zero-fifty-limit"}, "5.0");
  });

  it("big-echo-zero-fifty-limit" + 'R4', async () => {
    await runTest({"suite":"big","test":"big-echo-zero-fifty-limit"}, "4.0");
  });

  it("big-echo-fifty-fifty-limit" + 'R5', async () => {
    await runTest({"suite":"big","test":"big-echo-fifty-fifty-limit"}, "5.0");
  });

  it("big-echo-fifty-fifty-limit" + 'R4', async () => {
    await runTest({"suite":"big","test":"big-echo-fifty-fifty-limit"}, "4.0");
  });

  it("big-circle-bang" + 'R5', async () => {
    await runTest({"suite":"big","test":"big-circle-bang"}, "5.0");
  });

  it("big-circle-bang" + 'R4', async () => {
    await runTest({"suite":"big","test":"big-circle-bang"}, "4.0");
  });

  it("big-circle-validate" + 'R5', async () => {
    await runTest({"suite":"big","test":"big-circle-validate"}, "5.0");
  });

  it("big-circle-validate" + 'R4', async () => {
    await runTest({"suite":"big","test":"big-circle-validate"}, "4.0");
  });

});

describe('other', () => {
  // Misc tests based on issues submitted by users

  it("dual-filter" + 'R5', async () => {
    await runTest({"suite":"other","test":"dual-filter"}, "5.0");
  });

  it("dual-filter" + 'R4', async () => {
    await runTest({"suite":"other","test":"dual-filter"}, "4.0");
  });

  it("validation-dual-filter-in" + 'R5', async () => {
    await runTest({"suite":"other","test":"validation-dual-filter-in"}, "5.0");
  });

  it("validation-dual-filter-in" + 'R4', async () => {
    await runTest({"suite":"other","test":"validation-dual-filter-in"}, "4.0");
  });

  it("validation-dual-filter-out" + 'R5', async () => {
    await runTest({"suite":"other","test":"validation-dual-filter-out"}, "5.0");
  });

  it("validation-dual-filter-out" + 'R4', async () => {
    await runTest({"suite":"other","test":"validation-dual-filter-out"}, "4.0");
  });

});

describe('errors', () => {
  // Testing Various Error Conditions

  it("unknown-system1" + 'R5', async () => {
    await runTest({"suite":"errors","test":"unknown-system1"}, "5.0");
  });

  it("unknown-system1" + 'R4', async () => {
    await runTest({"suite":"errors","test":"unknown-system1"}, "4.0");
  });

  it("unknown-system2" + 'R5', async () => {
    await runTest({"suite":"errors","test":"unknown-system2"}, "5.0");
  });

  it("unknown-system2" + 'R4', async () => {
    await runTest({"suite":"errors","test":"unknown-system2"}, "4.0");
  });

  it("unknown-system-version" + 'R5', async () => {
    await runTest({"suite":"errors","test":"unknown-system-version"}, "5.0");
  });

  it("unknown-system-version" + 'R4', async () => {
    await runTest({"suite":"errors","test":"unknown-system-version"}, "4.0");
  });

  it("broken-filter-validate" + 'R5', async () => {
    await runTest({"suite":"errors","test":"broken-filter-validate"}, "5.0");
  });

  it("broken-filter-validate" + 'R4', async () => {
    await runTest({"suite":"errors","test":"broken-filter-validate"}, "4.0");
  });

  it("broken-filter2-validate" + 'R5', async () => {
    await runTest({"suite":"errors","test":"broken-filter2-validate"}, "5.0");
  });

  it("broken-filter2-validate" + 'R4', async () => {
    await runTest({"suite":"errors","test":"broken-filter2-validate"}, "4.0");
  });

  it("broken-filter-expand" + 'R5', async () => {
    await runTest({"suite":"errors","test":"broken-filter-expand"}, "5.0");
  });

  it("broken-filter-expand" + 'R4', async () => {
    await runTest({"suite":"errors","test":"broken-filter-expand"}, "4.0");
  });

  it("filter-modifier-expand" + 'R5', async () => {
    await runTest({"suite":"errors","test":"filter-modifier-expand"}, "5.0");
  });

  it("filter-modifier-expand" + 'R4', async () => {
    await runTest({"suite":"errors","test":"filter-modifier-expand"}, "4.0");
  });

  it("combination-ok" + 'R5', async () => {
    await runTest({"suite":"errors","test":"combination-ok"}, "5.0");
  });

  it("combination-ok" + 'R4', async () => {
    await runTest({"suite":"errors","test":"combination-ok"}, "4.0");
  });

  it("combination-bad" + 'R5', async () => {
    await runTest({"suite":"errors","test":"combination-bad"}, "5.0");
  });

  it("combination-bad" + 'R4', async () => {
    await runTest({"suite":"errors","test":"combination-bad"}, "4.0");
  });

  it("infer-unknown-system" + 'R5', async () => {
    await runTest({"suite":"errors","test":"infer-unknown-system"}, "5.0");
  });

  it("infer-unknown-system" + 'R4', async () => {
    await runTest({"suite":"errors","test":"infer-unknown-system"}, "4.0");
  });

  it("infer-unknown-system-import" + 'R5', async () => {
    await runTest({"suite":"errors","test":"infer-unknown-system-import"}, "5.0");
  });

  it("infer-unknown-system-import" + 'R4', async () => {
    await runTest({"suite":"errors","test":"infer-unknown-system-import"}, "4.0");
  });

});

describe('deprecated', () => {
  // Testing Deprecated+Withdrawn warnings

  it("withdrawn" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"withdrawn"}, "5.0");
  });

  it("withdrawn" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"withdrawn"}, "4.0");
  });

  it("not-withdrawn" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"not-withdrawn"}, "5.0");
  });

  it("not-withdrawn" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"not-withdrawn"}, "4.0");
  });

  it("withdrawn-validate" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"withdrawn-validate"}, "5.0");
  });

  it("withdrawn-validate" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"withdrawn-validate"}, "4.0");
  });

  it("not-withdrawn-validate" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"not-withdrawn-validate"}, "5.0");
  });

  it("not-withdrawn-validate" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"not-withdrawn-validate"}, "4.0");
  });

  it("experimental" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"experimental"}, "5.0");
  });

  it("experimental" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"experimental"}, "4.0");
  });

  it("experimental-validate" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"experimental-validate"}, "5.0");
  });

  it("experimental-validate" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"experimental-validate"}, "4.0");
  });

  it("draft" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"draft"}, "5.0");
  });

  it("draft" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"draft"}, "4.0");
  });

  it("draft-validate" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"draft-validate"}, "5.0");
  });

  it("draft-validate" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"draft-validate"}, "4.0");
  });

  it("vs-deprecation" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"vs-deprecation"}, "5.0");
  });

  it("vs-deprecation" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"vs-deprecation"}, "4.0");
  });

  it("deprecating-validate" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"deprecating-validate"}, "5.0");
  });

  it("deprecating-validate" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"deprecating-validate"}, "4.0");
  });

  it("deprecating-validate-2" + 'R5', async () => {
    await runTest({"suite":"deprecated","test":"deprecating-validate-2"}, "5.0");
  });

  it("deprecating-validate-2" + 'R4', async () => {
    await runTest({"suite":"deprecated","test":"deprecating-validate-2"}, "4.0");
  });

});

describe('notSelectable', () => {
  // Testing notSelectable

  it("notSelectable-prop-all" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-all"}, "5.0");
  });

  it("notSelectable-prop-all" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-all"}, "4.0");
  });

  it("notSelectable-noprop-all" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-all"}, "5.0");
  });

  it("notSelectable-noprop-all" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-all"}, "4.0");
  });

  it("notSelectable-reprop-all" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-all"}, "5.0");
  });

  it("notSelectable-reprop-all" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-all"}, "4.0");
  });

  it("notSelectable-unprop-all" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-all"}, "5.0");
  });

  it("notSelectable-unprop-all" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-all"}, "4.0");
  });

  it("notSelectable-prop-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true"}, "5.0");
  });

  it("notSelectable-prop-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true"}, "4.0");
  });

  it("notSelectable-prop-trueUC" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-trueUC"}, "5.0");
  });

  it("notSelectable-prop-trueUC" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-trueUC"}, "4.0");
  });

  it("notSelectable-noprop-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true"}, "5.0");
  });

  it("notSelectable-noprop-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true"}, "4.0");
  });

  it("notSelectable-reprop-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true"}, "5.0");
  });

  it("notSelectable-reprop-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true"}, "4.0");
  });

  it("notSelectable-unprop-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true"}, "5.0");
  });

  it("notSelectable-unprop-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true"}, "4.0");
  });

  it("notSelectable-prop-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false"}, "5.0");
  });

  it("notSelectable-prop-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false"}, "4.0");
  });

  it("notSelectable-noprop-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false"}, "5.0");
  });

  it("notSelectable-noprop-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false"}, "4.0");
  });

  it("notSelectable-reprop-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false"}, "5.0");
  });

  it("notSelectable-reprop-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false"}, "4.0");
  });

  it("notSelectable-unprop-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false"}, "5.0");
  });

  it("notSelectable-unprop-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false"}, "4.0");
  });

  it("notSelectable-prop-in" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in"}, "5.0");
  });

  it("notSelectable-prop-in" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in"}, "4.0");
  });

  it("notSelectable-prop-out" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out"}, "5.0");
  });

  it("notSelectable-prop-out" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out"}, "4.0");
  });

  it("notSelectable-prop-true-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true"}, "5.0");
  });

  it("notSelectable-prop-true-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true"}, "4.0");
  });

  it("notSelectable-prop-trueUC-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-trueUC-true"}, "5.0");
  });

  it("notSelectable-prop-trueUC-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-trueUC-true"}, "4.0");
  });

  it("notSelectable-prop-in-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-true"}, "5.0");
  });

  it("notSelectable-prop-in-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-true"}, "4.0");
  });

  it("notSelectable-prop-out-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-true"}, "5.0");
  });

  it("notSelectable-prop-out-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-true"}, "4.0");
  });

  it("notSelectable-noprop-true-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-true"}, "5.0");
  });

  it("notSelectable-noprop-true-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-true"}, "4.0");
  });

  it("notSelectable-reprop-true-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-true"}, "5.0");
  });

  it("notSelectable-reprop-true-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-true"}, "4.0");
  });

  it("notSelectable-unprop-true-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-true"}, "5.0");
  });

  it("notSelectable-unprop-true-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-true"}, "4.0");
  });

  it("notSelectable-prop-true-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-false"}, "5.0");
  });

  it("notSelectable-prop-true-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-false"}, "4.0");
  });

  it("notSelectable-prop-in-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-false"}, "5.0");
  });

  it("notSelectable-prop-in-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-false"}, "4.0");
  });

  it("notSelectable-prop-in-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-unknown"}, "5.0");
  });

  it("notSelectable-prop-in-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-unknown"}, "4.0");
  });

  it("notSelectable-prop-out-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-unknown"}, "5.0");
  });

  it("notSelectable-prop-out-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-unknown"}, "4.0");
  });

  it("notSelectable-prop-out-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-false"}, "5.0");
  });

  it("notSelectable-prop-out-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-false"}, "4.0");
  });

  it("notSelectable-noprop-true-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-false"}, "5.0");
  });

  it("notSelectable-noprop-true-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-false"}, "4.0");
  });

  it("notSelectable-reprop-true-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-false"}, "5.0");
  });

  it("notSelectable-reprop-true-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-false"}, "4.0");
  });

  it("notSelectable-unprop-true-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-false"}, "5.0");
  });

  it("notSelectable-unprop-true-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-false"}, "4.0");
  });

  it("notSelectable-prop-false-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-true"}, "5.0");
  });

  it("notSelectable-prop-false-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-true"}, "4.0");
  });

  it("notSelectable-noprop-false-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-true"}, "5.0");
  });

  it("notSelectable-noprop-false-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-true"}, "4.0");
  });

  it("notSelectable-reprop-false-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-true"}, "5.0");
  });

  it("notSelectable-reprop-false-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-true"}, "4.0");
  });

  it("notSelectable-unprop-false-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-true"}, "5.0");
  });

  it("notSelectable-unprop-false-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-true"}, "4.0");
  });

  it("notSelectable-prop-false-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false"}, "5.0");
  });

  it("notSelectable-prop-false-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false"}, "4.0");
  });

  it("notSelectable-noprop-false-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-false"}, "5.0");
  });

  it("notSelectable-noprop-false-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-false"}, "4.0");
  });

  it("notSelectable-reprop-false-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-false"}, "5.0");
  });

  it("notSelectable-reprop-false-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-false"}, "4.0");
  });

  it("notSelectable-unprop-false-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-false"}, "5.0");
  });

  it("notSelectable-unprop-false-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-false"}, "4.0");
  });

  it("notSelectable-noprop-true-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-unknown"}, "5.0");
  });

  it("notSelectable-noprop-true-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-unknown"}, "4.0");
  });

  it("notSelectable-reprop-true-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-unknown"}, "5.0");
  });

  it("notSelectable-reprop-true-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-unknown"}, "4.0");
  });

  it("notSelectable-unprop-true-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-unknown"}, "5.0");
  });

  it("notSelectable-unprop-true-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-unknown"}, "4.0");
  });

  it("notSelectable-prop-true-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-unknown"}, "5.0");
  });

  it("notSelectable-prop-true-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-unknown"}, "4.0");
  });

  it("notSelectable-prop-false-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-unknown"}, "5.0");
  });

  it("notSelectable-prop-false-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-unknown"}, "4.0");
  });

  it("notSelectable-noprop-false-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-unknown"}, "5.0");
  });

  it("notSelectable-noprop-false-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-unknown"}, "4.0");
  });

  it("notSelectable-reprop-false-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-unknown"}, "5.0");
  });

  it("notSelectable-reprop-false-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-unknown"}, "4.0");
  });

  it("notSelectable-unprop-false-unknown" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-unknown"}, "5.0");
  });

  it("notSelectable-unprop-false-unknown" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-unknown"}, "4.0");
  });

  it("notSelectable-prop-true-true-param-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true-param-true"}, "5.0");
  });

  it("notSelectable-prop-true-true-param-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true-param-true"}, "4.0");
  });

  it("notSelectable-prop-true-true-param-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true-param-false"}, "5.0");
  });

  it("notSelectable-prop-true-true-param-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true-param-false"}, "4.0");
  });

  it("notSelectable-prop-false-false-param-true" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false-param-true"}, "5.0");
  });

  it("notSelectable-prop-false-false-param-true" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false-param-true"}, "4.0");
  });

  it("notSelectable-prop-false-false-param-false" + 'R5', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false-param-false"}, "5.0");
  });

  it("notSelectable-prop-false-false-param-false" + 'R4', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false-param-false"}, "4.0");
  });

});

describe('known-properties', () => {
  // Filters on the properties with a built-in meaning - notSelectable, status, inactive and deprecated - with =, in, not-in and exists. A concept with no value for the property is selected by not-in and exists false, and by nothing else. notSelectable and status have a value only when something says what it is; inactive and deprecated always have one (true or false)

  it("known-properties-expand-ns-eq" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-eq"}, "5.0");
  });

  it("known-properties-expand-ns-eq" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-eq"}, "4.0");
  });

  it("known-properties-expand-ns-in" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-in"}, "5.0");
  });

  it("known-properties-expand-ns-in" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-in"}, "4.0");
  });

  it("known-properties-expand-ns-not-in" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-not-in"}, "5.0");
  });

  it("known-properties-expand-ns-not-in" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-not-in"}, "4.0");
  });

  it("known-properties-expand-ns-exists-true" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-exists-true"}, "5.0");
  });

  it("known-properties-expand-ns-exists-true" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-exists-true"}, "4.0");
  });

  it("known-properties-expand-ns-exists-false" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-exists-false"}, "5.0");
  });

  it("known-properties-expand-ns-exists-false" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-exists-false"}, "4.0");
  });

  it("known-properties-expand-status-eq" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-eq"}, "5.0");
  });

  it("known-properties-expand-status-eq" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-eq"}, "4.0");
  });

  it("known-properties-expand-status-in" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-in"}, "5.0");
  });

  it("known-properties-expand-status-in" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-in"}, "4.0");
  });

  it("known-properties-expand-status-not-in" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-not-in"}, "5.0");
  });

  it("known-properties-expand-status-not-in" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-not-in"}, "4.0");
  });

  it("known-properties-expand-status-exists-true" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-exists-true"}, "5.0");
  });

  it("known-properties-expand-status-exists-true" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-exists-true"}, "4.0");
  });

  it("known-properties-expand-status-exists-false" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-exists-false"}, "5.0");
  });

  it("known-properties-expand-status-exists-false" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-exists-false"}, "4.0");
  });

  it("known-properties-expand-inactive-eq" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-eq"}, "5.0");
  });

  it("known-properties-expand-inactive-eq" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-eq"}, "4.0");
  });

  it("known-properties-expand-inactive-eq-uc" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-eq-uc"}, "5.0");
  });

  it("known-properties-expand-inactive-eq-uc" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-eq-uc"}, "4.0");
  });

  it("known-properties-expand-inactive-in" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-in"}, "5.0");
  });

  it("known-properties-expand-inactive-in" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-in"}, "4.0");
  });

  it("known-properties-expand-inactive-not-in" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-not-in"}, "5.0");
  });

  it("known-properties-expand-inactive-not-in" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-not-in"}, "4.0");
  });

  it("known-properties-expand-inactive-exists-true" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-exists-true"}, "5.0");
  });

  it("known-properties-expand-inactive-exists-true" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-exists-true"}, "4.0");
  });

  it("known-properties-expand-inactive-exists-false" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-exists-false"}, "5.0");
  });

  it("known-properties-expand-inactive-exists-false" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-exists-false"}, "4.0");
  });

  it("known-properties-expand-deprecated-eq" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-eq"}, "5.0");
  });

  it("known-properties-expand-deprecated-eq" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-eq"}, "4.0");
  });

  it("known-properties-expand-deprecated-in" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-in"}, "5.0");
  });

  it("known-properties-expand-deprecated-in" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-in"}, "4.0");
  });

  it("known-properties-expand-deprecated-not-in" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-not-in"}, "5.0");
  });

  it("known-properties-expand-deprecated-not-in" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-not-in"}, "4.0");
  });

  it("known-properties-expand-deprecated-exists-true" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-exists-true"}, "5.0");
  });

  it("known-properties-expand-deprecated-exists-true" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-exists-true"}, "4.0");
  });

  it("known-properties-expand-deprecated-exists-false" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-exists-false"}, "5.0");
  });

  it("known-properties-expand-deprecated-exists-false" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-exists-false"}, "4.0");
  });

  it("known-properties-validate-ns-exists-false-good" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-ns-exists-false-good"}, "5.0");
  });

  it("known-properties-validate-ns-exists-false-good" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-ns-exists-false-good"}, "4.0");
  });

  it("known-properties-validate-ns-exists-false-bad" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-ns-exists-false-bad"}, "5.0");
  });

  it("known-properties-validate-ns-exists-false-bad" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-ns-exists-false-bad"}, "4.0");
  });

  it("known-properties-validate-status-exists-false-good" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-status-exists-false-good"}, "5.0");
  });

  it("known-properties-validate-status-exists-false-good" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-status-exists-false-good"}, "4.0");
  });

  it("known-properties-validate-status-exists-false-bad" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-status-exists-false-bad"}, "5.0");
  });

  it("known-properties-validate-status-exists-false-bad" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-status-exists-false-bad"}, "4.0");
  });

  it("known-properties-validate-inactive-not-in-good" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-inactive-not-in-good"}, "5.0");
  });

  it("known-properties-validate-inactive-not-in-good" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-inactive-not-in-good"}, "4.0");
  });

  it("known-properties-validate-inactive-not-in-bad" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-inactive-not-in-bad"}, "5.0");
  });

  it("known-properties-validate-inactive-not-in-bad" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-inactive-not-in-bad"}, "4.0");
  });

  it("known-properties-validate-deprecated-in-good" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-in-good"}, "5.0");
  });

  it("known-properties-validate-deprecated-in-good" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-in-good"}, "4.0");
  });

  it("known-properties-validate-deprecated-not-in-bad" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-not-in-bad"}, "5.0");
  });

  it("known-properties-validate-deprecated-not-in-bad" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-not-in-bad"}, "4.0");
  });

  it("known-properties-validate-deprecated-status-good" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-status-good"}, "5.0");
  });

  it("known-properties-validate-deprecated-status-good" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-status-good"}, "4.0");
  });

  it("known-properties-validate-deprecated-status-bad" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-status-bad"}, "5.0");
  });

  it("known-properties-validate-deprecated-status-bad" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-status-bad"}, "4.0");
  });

  it("known-properties-validate-deprecated-flag-good" + 'R5', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-flag-good"}, "5.0");
  });

  it("known-properties-validate-deprecated-flag-good" + 'R4', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-flag-good"}, "4.0");
  });

});

describe('inactive', () => {
  // Testing Inactive codes

  it("inactive-expand" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-expand"}, "5.0");
  });

  it("inactive-expand" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-expand"}, "4.0");
  });

  it("inactive-inactive-expand" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-inactive-expand"}, "5.0");
  });

  it("inactive-inactive-expand" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-inactive-expand"}, "4.0");
  });

  it("inactive-active-expand" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-active-expand"}, "5.0");
  });

  it("inactive-active-expand" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-active-expand"}, "4.0");
  });

  it("inactive-1-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-1-validate"}, "5.0");
  });

  it("inactive-1-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-1-validate"}, "4.0");
  });

  it("inactive-2-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-2-validate"}, "5.0");
  });

  it("inactive-2-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-2-validate"}, "4.0");
  });

  it("inactive-3-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-3-validate"}, "5.0");
  });

  it("inactive-3-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-3-validate"}, "4.0");
  });

  it("inactive-1a-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-1a-validate"}, "5.0");
  });

  it("inactive-1a-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-1a-validate"}, "4.0");
  });

  it("inactive-2a-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-2a-validate"}, "5.0");
  });

  it("inactive-2a-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-2a-validate"}, "4.0");
  });

  it("inactive-3a-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-3a-validate"}, "5.0");
  });

  it("inactive-3a-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-3a-validate"}, "4.0");
  });

  it("inactive-1b-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-1b-validate"}, "5.0");
  });

  it("inactive-1b-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-1b-validate"}, "4.0");
  });

  it("inactive-2b-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-2b-validate"}, "5.0");
  });

  it("inactive-2b-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-2b-validate"}, "4.0");
  });

  it("inactive-3b-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-3b-validate"}, "5.0");
  });

  it("inactive-3b-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-3b-validate"}, "4.0");
  });

  it("inactive-4-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-4-validate"}, "5.0");
  });

  it("inactive-4-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-4-validate"}, "4.0");
  });

  it("inactive-5-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-5-validate"}, "5.0");
  });

  it("inactive-5-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-5-validate"}, "4.0");
  });

  it("inactive-enum-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-enum-validate"}, "5.0");
  });

  it("inactive-enum-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-enum-validate"}, "4.0");
  });

  it("inactive-enum-activeonly-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-enum-activeonly-validate"}, "5.0");
  });

  it("inactive-enum-activeonly-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-enum-activeonly-validate"}, "4.0");
  });

  it("inactive-filter-activeonly-validate" + 'R5', async () => {
    await runTest({"suite":"inactive","test":"inactive-filter-activeonly-validate"}, "5.0");
  });

  it("inactive-filter-activeonly-validate" + 'R4', async () => {
    await runTest({"suite":"inactive","test":"inactive-filter-activeonly-validate"}, "4.0");
  });

});

describe('case', () => {
  // Test Case Sensitivity handling

  it("case-insensitive-code1-1" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-1"}, "5.0");
  });

  it("case-insensitive-code1-1" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-1"}, "4.0");
  });

  it("case-insensitive-code1-2" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-2"}, "5.0");
  });

  it("case-insensitive-code1-2" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-2"}, "4.0");
  });

  it("case-insensitive-code1-3" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-3"}, "5.0");
  });

  it("case-insensitive-code1-3" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-3"}, "4.0");
  });

  it("case-sensitive-code1-1" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-1"}, "5.0");
  });

  it("case-sensitive-code1-1" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-1"}, "4.0");
  });

  it("case-sensitive-code1-2" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-2"}, "5.0");
  });

  it("case-sensitive-code1-2" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-2"}, "4.0");
  });

  it("case-sensitive-code1-3" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-3"}, "5.0");
  });

  it("case-sensitive-code1-3" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-3"}, "4.0");
  });

  it("case-ci-list-exact" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-list-exact"}, "5.0");
  });

  it("case-ci-list-exact" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-list-exact"}, "4.0");
  });

  it("case-ci-list-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-list-other-case"}, "5.0");
  });

  it("case-ci-list-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-list-other-case"}, "4.0");
  });

  it("case-ci-list-upper" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-list-upper"}, "5.0");
  });

  it("case-ci-list-upper" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-list-upper"}, "4.0");
  });

  it("case-ci-list-not-listed" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-list-not-listed"}, "5.0");
  });

  it("case-ci-list-not-listed" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-list-not-listed"}, "4.0");
  });

  it("case-ci-isa-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-other-case"}, "5.0");
  });

  it("case-ci-isa-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-other-case"}, "4.0");
  });

  it("case-ci-isa-root-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-root-other-case"}, "5.0");
  });

  it("case-ci-isa-root-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-root-other-case"}, "4.0");
  });

  it("case-ci-isa-filter-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-filter-other-case"}, "5.0");
  });

  it("case-ci-isa-filter-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-filter-other-case"}, "4.0");
  });

  it("case-ci-property-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-property-other-case"}, "5.0");
  });

  it("case-ci-property-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-property-other-case"}, "4.0");
  });

  it("case-ci-list-lower-exact" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-list-lower-exact"}, "5.0");
  });

  it("case-ci-list-lower-exact" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-list-lower-exact"}, "4.0");
  });

  it("case-cs-list-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-cs-list-other-case"}, "5.0");
  });

  it("case-cs-list-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-cs-list-other-case"}, "4.0");
  });

  it("case-ci-exclude-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-exclude-other-case"}, "5.0");
  });

  it("case-ci-exclude-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-exclude-other-case"}, "4.0");
  });

  it("case-ci-include-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-include-other-case"}, "5.0");
  });

  it("case-ci-include-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-include-other-case"}, "4.0");
  });

  it("case-ci-isa-filter-expand-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-filter-expand-other-case"}, "5.0");
  });

  it("case-ci-isa-filter-expand-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-filter-expand-other-case"}, "4.0");
  });

  it("case-ci-subsumes-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumes-other-case"}, "5.0");
  });

  it("case-ci-subsumes-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumes-other-case"}, "4.0");
  });

  it("case-ci-subsumed-by-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumed-by-other-case"}, "5.0");
  });

  it("case-ci-subsumed-by-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumed-by-other-case"}, "4.0");
  });

  it("case-ci-equivalent-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-equivalent-other-case"}, "5.0");
  });

  it("case-ci-equivalent-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-equivalent-other-case"}, "4.0");
  });

  it("case-ci-subsumes-both-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumes-both-other-case"}, "5.0");
  });

  it("case-ci-subsumes-both-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumes-both-other-case"}, "4.0");
  });

  it("case-cs-subsumes-other-case" + 'R5', async () => {
    await runTest({"suite":"case","test":"case-cs-subsumes-other-case"}, "5.0");
  });

  it("case-cs-subsumes-other-case" + 'R4', async () => {
    await runTest({"suite":"case","test":"case-cs-subsumes-other-case"}, "4.0");
  });

});

describe('translate', () => {
  // Tests for ConceptMap.$translate

  it("translate-1" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-1"}, "5.0");
  });

  it("translate-1" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-1"}, "4.0");
  });

  it("translate-1-coding" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-1-coding"}, "5.0");
  });

  it("translate-1-coding" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-1-coding"}, "4.0");
  });

  it("translate-1-codeableconcept" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-1-codeableconcept"}, "5.0");
  });

  it("translate-1-codeableconcept" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-1-codeableconcept"}, "4.0");
  });

  it("translate-1-r4-code" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-1-r4-code"}, "4.0");
  });

  it("translate-1-r4-coding" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-1-r4-coding"}, "4.0");
  });

  it("translate-1-r4-codeableconcept" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-1-r4-codeableconcept"}, "4.0");
  });

  it("translate-2" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-2"}, "5.0");
  });

  it("translate-2" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-2"}, "4.0");
  });

  it("translate-2b" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-2b"}, "5.0");
  });

  it("translate-2b" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-2b"}, "4.0");
  });

  it("translate-3" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-3"}, "5.0");
  });

  it("translate-3" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-3"}, "4.0");
  });

  it("translate-4" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-4"}, "5.0");
  });

  it("translate-4" + 'R4', async () => {
    await runTest({"suite":"translate","test":"translate-4"}, "4.0");
  });

  it("translate-scope-1" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-scope-1"}, "5.0");
  });

  it("translate-scope-2" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-scope-2"}, "5.0");
  });

  it("translate-scope-3" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-scope-3"}, "5.0");
  });

  it("translate-scope-4" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-scope-4"}, "5.0");
  });

  it("translate-scope-5" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-scope-5"}, "5.0");
  });

  it("translate-vs-target" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-vs-target"}, "5.0");
  });

  it("translate-vs-unmapped" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-vs-unmapped"}, "5.0");
  });

  it("translate-vs-element" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-vs-element"}, "5.0");
  });

  it("translate-vs-reverse-element" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-vs-reverse-element"}, "5.0");
  });

  it("translate-vs-reverse-target" + 'R5', async () => {
    await runTest({"suite":"translate","test":"translate-vs-reverse-target"}, "5.0");
  });

});

describe('translate2', () => {
  // Tests for ConceptMap.$translate

  it("translate-5" + 'R5', async () => {
    await runTest({"suite":"translate2","test":"translate-5"}, "5.0");
  });

  it("translate-5" + 'R4', async () => {
    await runTest({"suite":"translate2","test":"translate-5"}, "4.0");
  });

  it("translate-5a" + 'R5', async () => {
    await runTest({"suite":"translate2","test":"translate-5a"}, "5.0");
  });

  it("translate-5a" + 'R4', async () => {
    await runTest({"suite":"translate2","test":"translate-5a"}, "4.0");
  });

  it("translate-5b" + 'R5', async () => {
    await runTest({"suite":"translate2","test":"translate-5b"}, "5.0");
  });

  it("translate-5b" + 'R4', async () => {
    await runTest({"suite":"translate2","test":"translate-5b"}, "4.0");
  });

  it("translate-6a" + 'R5', async () => {
    await runTest({"suite":"translate2","test":"translate-6a"}, "5.0");
  });

  it("translate-6a" + 'R4', async () => {
    await runTest({"suite":"translate2","test":"translate-6a"}, "4.0");
  });

  it("translate-6b" + 'R5', async () => {
    await runTest({"suite":"translate2","test":"translate-6b"}, "5.0");
  });

  it("translate-6b" + 'R4', async () => {
    await runTest({"suite":"translate2","test":"translate-6b"}, "4.0");
  });

  it("translate-reverse-r5plus" + 'R5', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r5plus"}, "5.0");
  });

  it("translate-reverse-r5plus-a" + 'R5', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r5plus-a"}, "5.0");
  });

  it("translate-reverse-r4" + 'R4', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r4"}, "4.0");
  });

  it("translate-reverse-r4-a" + 'R4', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r4-a"}, "4.0");
  });

  it("translate-reverse-r4-b" + 'R4', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r4-b"}, "4.0");
  });

});

describe('translate-check', () => {
  // $validate-code on a CodeableConcept: what the ConceptMaps the server has say about its codings together. For each coding, the maps from its code system to the code system of another coding are consulted: a map that says the code is not-related-to the other coding, or has no map, is a warning; a map that relates it only to other codes is a hint. This is not a requirement on terminology servers - tx.fhir.org reports it in the issues, as hints and warnings. The tests that use LOINC's mappings to SNOMED CT also need the loinc mode

  it("translate-cc-confirmed" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-confirmed"}, "5.0");
  });

  it("translate-cc-other" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-other"}, "5.0");
  });

  it("translate-cc-nomap" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-nomap"}, "5.0");
  });

  it("translate-cc-denied" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-denied"}, "5.0");
  });

  it("translate-cc-target-vs" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-target-vs"}, "5.0");
  });

  it("translate-cc-target-vs-other" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-target-vs-other"}, "5.0");
  });

  it("translate-cc-element-vs" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-element-vs"}, "5.0");
  });

  it("translate-cc-element-vs-other" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-element-vs-other"}, "5.0");
  });

  it("translate-cc-unmapped-vs" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-unmapped-vs"}, "5.0");
  });

  it("translate-cc-unmapped-vs-other" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-unmapped-vs-other"}, "5.0");
  });

  it("loinc-cc-sct-confirmed" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"loinc-cc-sct-confirmed"}, "5.0");
  });

  it("loinc-cc-sct-confirmed" + 'R4', async () => {
    await runTest({"suite":"translate-check","test":"loinc-cc-sct-confirmed"}, "4.0");
  });

  it("loinc-cc-sct-other" + 'R5', async () => {
    await runTest({"suite":"translate-check","test":"loinc-cc-sct-other"}, "5.0");
  });

  it("loinc-cc-sct-other" + 'R4', async () => {
    await runTest({"suite":"translate-check","test":"loinc-cc-sct-other"}, "4.0");
  });

});

describe('tho', () => {
  // Misc assorted test cases from tho

  it("act-class" + 'R5', async () => {
    await runTest({"suite":"tho","test":"act-class"}, "5.0");
  });

  it("act-class" + 'R4', async () => {
    await runTest({"suite":"tho","test":"act-class"}, "4.0");
  });

  it("act-class-activeonly" + 'R5', async () => {
    await runTest({"suite":"tho","test":"act-class-activeonly"}, "5.0");
  });

  it("act-class-activeonly" + 'R4', async () => {
    await runTest({"suite":"tho","test":"act-class-activeonly"}, "4.0");
  });

  it("act-exclusion" + 'R5', async () => {
    await runTest({"suite":"tho","test":"act-exclusion"}, "5.0");
  });

  it("act-exclusion" + 'R4', async () => {
    await runTest({"suite":"tho","test":"act-exclusion"}, "4.0");
  });

  it("subsumes-act-class-property-parent" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-property-parent"}, "5.0");
  });

  it("subsumes-act-class-property-parent" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-property-parent"}, "4.0");
  });

  it("subsumes-act-class-property-child" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-property-child"}, "5.0");
  });

  it("subsumes-act-class-property-child" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-property-child"}, "4.0");
  });

  it("subsumes-act-class-transitive" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-transitive"}, "5.0");
  });

  it("subsumes-act-class-transitive" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-transitive"}, "4.0");
  });

  it("subsumes-act-class-transitive-reverse" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-transitive-reverse"}, "5.0");
  });

  it("subsumes-act-class-transitive-reverse" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-transitive-reverse"}, "4.0");
  });

  it("subsumes-act-class-equivalent" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-equivalent"}, "5.0");
  });

  it("subsumes-act-class-equivalent" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-equivalent"}, "4.0");
  });

  it("subsumes-act-class-siblings" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-siblings"}, "5.0");
  });

  it("subsumes-act-class-siblings" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-siblings"}, "4.0");
  });

  it("subsumes-act-class-cross-branch" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-cross-branch"}, "5.0");
  });

  it("subsumes-act-class-cross-branch" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-cross-branch"}, "4.0");
  });

  it("subsumes-act-class-multiple-parents-first" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-first"}, "5.0");
  });

  it("subsumes-act-class-multiple-parents-first" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-first"}, "4.0");
  });

  it("subsumes-act-class-multiple-parents-second" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-second"}, "5.0");
  });

  it("subsumes-act-class-multiple-parents-second" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-second"}, "4.0");
  });

  it("subsumes-act-class-multiple-parents-crossed" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-crossed"}, "5.0");
  });

  it("subsumes-act-class-multiple-parents-crossed" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-crossed"}, "4.0");
  });

  it("subsumes-act-class-unknown-code" + 'R5', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-unknown-code"}, "5.0");
  });

  it("subsumes-act-class-unknown-code" + 'R4', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-unknown-code"}, "4.0");
  });

  it("validate-isa-self" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isa-self"}, "5.0");
  });

  it("validate-isa-self" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isa-self"}, "4.0");
  });

  it("validate-isa-child" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isa-child"}, "5.0");
  });

  it("validate-isa-child" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isa-child"}, "4.0");
  });

  it("validate-isa-deep" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isa-deep"}, "5.0");
  });

  it("validate-isa-deep" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isa-deep"}, "4.0");
  });

  it("validate-isa-parent" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isa-parent"}, "5.0");
  });

  it("validate-isa-parent" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isa-parent"}, "4.0");
  });

  it("validate-isa-other-branch" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isa-other-branch"}, "5.0");
  });

  it("validate-isa-other-branch" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isa-other-branch"}, "4.0");
  });

  it("validate-descendent-of-self" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-self"}, "5.0");
  });

  it("validate-descendent-of-self" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-self"}, "4.0");
  });

  it("validate-descendent-of-child" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-child"}, "5.0");
  });

  it("validate-descendent-of-child" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-child"}, "4.0");
  });

  it("validate-descendent-of-deep" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-deep"}, "5.0");
  });

  it("validate-descendent-of-deep" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-deep"}, "4.0");
  });

  it("validate-isnota-self" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-self"}, "5.0");
  });

  it("validate-isnota-self" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-self"}, "4.0");
  });

  it("validate-isnota-descendant" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-descendant"}, "5.0");
  });

  it("validate-isnota-descendant" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-descendant"}, "4.0");
  });

  it("validate-isnota-parent" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-parent"}, "5.0");
  });

  it("validate-isnota-parent" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-parent"}, "4.0");
  });

  it("validate-isnota-other-branch" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-other-branch"}, "5.0");
  });

  it("validate-isnota-other-branch" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-other-branch"}, "4.0");
  });

  it("validate-child-of-child" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-child"}, "5.0");
  });

  it("validate-child-of-child" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-child"}, "4.0");
  });

  it("validate-child-of-self" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-self"}, "5.0");
  });

  it("validate-child-of-self" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-self"}, "4.0");
  });

  it("validate-child-of-grandchild" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-grandchild"}, "5.0");
  });

  it("validate-child-of-grandchild" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-grandchild"}, "4.0");
  });

  it("validate-isa-second-parent" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isa-second-parent"}, "5.0");
  });

  it("validate-isa-second-parent" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isa-second-parent"}, "4.0");
  });

  it("validate-isa-second-parent-out" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isa-second-parent-out"}, "5.0");
  });

  it("validate-isa-second-parent-out" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isa-second-parent-out"}, "4.0");
  });

  it("validate-isa-unknown-code" + 'R5', async () => {
    await runTest({"suite":"tho","test":"validate-isa-unknown-code"}, "5.0");
  });

  it("validate-isa-unknown-code" + 'R4', async () => {
    await runTest({"suite":"tho","test":"validate-isa-unknown-code"}, "4.0");
  });

});

describe('exclude', () => {
  // Tests for proper functioning of exclude

  it("exclude-1" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-1"}, "5.0");
  });

  it("exclude-1" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-1"}, "4.0");
  });

  it("exclude-2" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-2"}, "5.0");
  });

  it("exclude-2" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-2"}, "4.0");
  });

  it("exclude-zero" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-zero"}, "5.0");
  });

  it("exclude-zero" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-zero"}, "4.0");
  });

  it("exclude-all" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-all"}, "5.0");
  });

  it("exclude-all" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-all"}, "4.0");
  });

  it("exclude-combo" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-combo"}, "5.0");
  });

  it("exclude-combo" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-combo"}, "4.0");
  });

  it("exclude-valueset" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-valueset"}, "5.0");
  });

  it("exclude-valueset" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-valueset"}, "4.0");
  });

  it("exclude-contained" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-contained"}, "5.0");
  });

  it("exclude-contained" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-contained"}, "4.0");
  });

  it("include-combo" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"include-combo"}, "5.0");
  });

  it("include-combo" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"include-combo"}, "4.0");
  });

  it("exclude-gender" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-gender"}, "5.0");
  });

  it("exclude-gender" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-gender"}, "4.0");
  });

  it("exclude-gender2" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-gender2"}, "5.0");
  });

  it("exclude-gender2" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-gender2"}, "4.0");
  });

  it("exclude-validate-cc-in-first" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-validate-cc-in-first"}, "5.0");
  });

  it("exclude-validate-cc-in-first" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-validate-cc-in-first"}, "4.0");
  });

  it("exclude-validate-cc-in-last" + 'R5', async () => {
    await runTest({"suite":"exclude","test":"exclude-validate-cc-in-last"}, "5.0");
  });

  it("exclude-validate-cc-in-last" + 'R4', async () => {
    await runTest({"suite":"exclude","test":"exclude-validate-cc-in-last"}, "4.0");
  });

});

describe('search', () => {
  // Tests for proper functioning of text search. Note what we're not interested in the implementation of the text search itself, so we only test very obvious results. We're just interested in testing support for the parameter

  it("search-all-yes" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-all-yes"}, "5.0");
  });

  it("search-all-yes" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-all-yes"}, "4.0");
  });

  it("search-all-no" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-all-no"}, "5.0");
  });

  it("search-all-no" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-all-no"}, "4.0");
  });

  it("search-filter-yes" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-filter-yes"}, "5.0");
  });

  it("search-filter-yes" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-filter-yes"}, "4.0");
  });

  it("search-filter-no" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-filter-no"}, "5.0");
  });

  it("search-filter-no" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-filter-no"}, "4.0");
  });

  it("search-enum-yes" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-enum-yes"}, "5.0");
  });

  it("search-enum-yes" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-enum-yes"}, "4.0");
  });

  it("search-enum-no" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-enum-no"}, "5.0");
  });

  it("search-enum-no" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-enum-no"}, "4.0");
  });

  it("search-all-de-yes" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-all-de-yes"}, "5.0");
  });

  it("search-all-de-yes" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-all-de-yes"}, "4.0");
  });

  it("search-all-de-no-language" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-all-de-no-language"}, "5.0");
  });

  it("search-all-de-no-language" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-all-de-no-language"}, "4.0");
  });

  it("search-enum-de-yes" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-enum-de-yes"}, "5.0");
  });

  it("search-enum-de-yes" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-enum-de-yes"}, "4.0");
  });

  it("search-filter-de-yes" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-filter-de-yes"}, "5.0");
  });

  it("search-filter-de-yes" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-filter-de-yes"}, "4.0");
  });

  it("search-all-supplement-fr-yes" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-all-supplement-fr-yes"}, "5.0");
  });

  it("search-all-supplement-fr-yes" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-all-supplement-fr-yes"}, "4.0");
  });

  it("search-all-supplement-fr-no-language" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-all-supplement-fr-no-language"}, "5.0");
  });

  it("search-all-supplement-fr-no-language" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-all-supplement-fr-no-language"}, "4.0");
  });

  it("search-lang-supplement-display" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-lang-supplement-display"}, "5.0");
  });

  it("search-lang-supplement-display" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-lang-supplement-display"}, "4.0");
  });

  it("search-lang-supplement-only" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-lang-supplement-only"}, "5.0");
  });

  it("search-lang-supplement-only" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-lang-supplement-only"}, "4.0");
  });

  it("search-lang-own" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-lang-own"}, "5.0");
  });

  it("search-lang-own" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-lang-own"}, "4.0");
  });

  it("search-exclude" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-exclude"}, "5.0");
  });

  it("search-exclude" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-exclude"}, "4.0");
  });

  it("search-exclude-no-filter" + 'R5', async () => {
    await runTest({"suite":"search","test":"search-exclude-no-filter"}, "5.0");
  });

  it("search-exclude-no-filter" + 'R4', async () => {
    await runTest({"suite":"search","test":"search-exclude-no-filter"}, "4.0");
  });

});

describe('default-valueset-version', () => {
  // Test the default-valueset-version parameter

  it("direct-expand-one" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"direct-expand-one"}, "5.0");
  });

  it("direct-expand-one" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"direct-expand-one"}, "4.0");
  });

  it("direct-expand-two" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"direct-expand-two"}, "5.0");
  });

  it("direct-expand-two" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"direct-expand-two"}, "4.0");
  });

  it("indirect-expand-one" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-one"}, "5.0");
  });

  it("indirect-expand-one" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-one"}, "4.0");
  });

  it("indirect-expand-two" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-two"}, "5.0");
  });

  it("indirect-expand-two" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-two"}, "4.0");
  });

  it("indirect-expand-zero" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero"}, "5.0");
  });

  it("indirect-expand-zero" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero"}, "4.0");
  });

  it("indirect-expand-zero-pinned" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero-pinned"}, "5.0");
  });

  it("indirect-expand-zero-pinned" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero-pinned"}, "4.0");
  });

  it("indirect-expand-zero-pinned-wrong" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero-pinned-wrong"}, "5.0");
  });

  it("indirect-expand-zero-pinned-wrong" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero-pinned-wrong"}, "4.0");
  });

  it("indirect-validation-one" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-one"}, "5.0");
  });

  it("indirect-validation-one" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-one"}, "4.0");
  });

  it("indirect-validation-two" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-two"}, "5.0");
  });

  it("indirect-validation-two" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-two"}, "4.0");
  });

  it("indirect-validation-zero" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero"}, "5.0");
  });

  it("indirect-validation-zero" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero"}, "4.0");
  });

  it("indirect-validation-zero-pinned" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero-pinned"}, "5.0");
  });

  it("indirect-validation-zero-pinned" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero-pinned"}, "4.0");
  });

  it("indirect-validation-zero-pinned-wrong" + 'R5', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero-pinned-wrong"}, "5.0");
  });

  it("indirect-validation-zero-pinned-wrong" + 'R4', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero-pinned-wrong"}, "4.0");
  });

});

describe('supplement-url', () => {
  // A supplement with the same url as the code system it supplements, and a version of its own. This is not valid - a supplement needs a canonical url of its own, and with the code system's url, url|version claims to be a version of the code system - but it is found in published packages, so servers process the request as usual, and warn about the supplement whenever they look up the code system it has the url of. The supplement's version is not a version of the code system: a value set that asks for it can't be expanded or validated against, and the valid versions named are only those of the code system

  it("supplement-url-expand-v2" + 'R5', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v2"}, "5.0");
  });

  it("supplement-url-expand-v2" + 'R4', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v2"}, "4.0");
  });

  it("supplement-url-validate-v2" + 'R5', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-validate-v2"}, "5.0");
  });

  it("supplement-url-validate-v2" + 'R4', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-validate-v2"}, "4.0");
  });

  it("supplement-url-expand-v1" + 'R5', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v1"}, "5.0");
  });

  it("supplement-url-expand-v1" + 'R4', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v1"}, "4.0");
  });

  it("supplement-url-expand-v1-use-supplement" + 'R5', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v1-use-supplement"}, "5.0");
  });

  it("supplement-url-expand-v1-use-supplement" + 'R4', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v1-use-supplement"}, "4.0");
  });

});

describe('tx.fhir.org', () => {
  // These are tx.fhir.org specific tests. There's no expectation that other servers will pass these tests, and they are not executed by default. (other servers can, but they depend on other set up not controlled by the tests

  it("snomed-validation-1" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validation-1"}, "5.0");
  });

  it("snomed-validation-1" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validation-1"}, "4.0");
  });

  it("hgvs-expand-all" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"hgvs-expand-all"}, "5.0");
  });

  it("hgvs-expand-all" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"hgvs-expand-all"}, "4.0");
  });

  it("snomed-expand-active" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-active"}, "5.0");
  });

  it("snomed-expand-active" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-active"}, "4.0");
  });

  it("snomed-expand-inactive" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-inactive"}, "5.0");
  });

  it("snomed-expand-inactive" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-inactive"}, "4.0");
  });

  it("snomed-expand-inactive2" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-inactive2"}, "5.0");
  });

  it("snomed-expand-inactive2" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-inactive2"}, "4.0");
  });

  it("snomed-expand-moduleid-1" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-1"}, "5.0");
  });

  it("snomed-expand-moduleid-1" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-1"}, "4.0");
  });

  it("snomed-expand-moduleid-2" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-2"}, "5.0");
  });

  it("snomed-expand-moduleid-2" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-2"}, "4.0");
  });

  it("snomed-expand-moduleid-3" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-3"}, "5.0");
  });

  it("snomed-expand-moduleid-3" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-3"}, "4.0");
  });

  it("snomed-expand-moduleid-4" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-4"}, "5.0");
  });

  it("snomed-expand-moduleid-4" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-4"}, "4.0");
  });

  it("snomed-expand-property-1" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-property-1"}, "5.0");
  });

  it("snomed-expand-property-1" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-property-1"}, "4.0");
  });

  it("snomed-expand-property-2" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-property-2"}, "5.0");
  });

  it("snomed-expand-property-2" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-property-2"}, "4.0");
  });

  it("snomed-validate-active-bad" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-active-bad"}, "5.0");
  });

  it("snomed-validate-active-bad" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-active-bad"}, "4.0");
  });

  it("snomed-validate-active-good" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-active-good"}, "5.0");
  });

  it("snomed-validate-active-good" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-active-good"}, "4.0");
  });

  it("snomed-validate-inactive-bad" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-inactive-bad"}, "5.0");
  });

  it("snomed-validate-inactive-bad" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-inactive-bad"}, "4.0");
  });

  it("snomed-validate-inactive-good" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-inactive-good"}, "5.0");
  });

  it("snomed-validate-inactive-good" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-inactive-good"}, "4.0");
  });

  it("snomed-validate-moduleid-bad" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-moduleid-bad"}, "5.0");
  });

  it("snomed-validate-moduleid-bad" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-moduleid-bad"}, "4.0");
  });

  it("snomed-validate-moduleid-good" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-moduleid-good"}, "5.0");
  });

  it("snomed-validate-moduleid-good" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-moduleid-good"}, "4.0");
  });

  it("snomed-validate-property-bad" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-property-bad"}, "5.0");
  });

  it("snomed-validate-property-bad" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-property-bad"}, "4.0");
  });

  it("snomed-validate-property-good" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-property-good"}, "5.0");
  });

  it("snomed-validate-property-good" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-property-good"}, "4.0");
  });

  it("snomed-translate" + 'R5', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-translate"}, "5.0");
  });

  it("snomed-translate" + 'R4', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-translate"}, "4.0");
  });

});

describe('loinc', () => {
  // LOINC tests. These depend on the LOINC release (2.83) and the accessory files the server has loaded, and every request names version 2.83

  it("loinc-lookup-code" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-code"}, "5.0");
  });

  it("loinc-lookup-code" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-code"}, "4.0");
  });

  it("loinc-lookup-classtype" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-classtype"}, "5.0");
  });

  it("loinc-lookup-classtype" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-classtype"}, "4.0");
  });

  it("loinc-lookup-part" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part"}, "5.0");
  });

  it("loinc-lookup-part" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part"}, "4.0");
  });

  it("loinc-lookup-list" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-list"}, "5.0");
  });

  it("loinc-lookup-list" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-list"}, "4.0");
  });

  it("loinc-lookup-answer" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-answer"}, "5.0");
  });

  it("loinc-lookup-answer" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-answer"}, "4.0");
  });

  it("loinc-lookup-part-mappings" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-mappings"}, "5.0");
  });

  it("loinc-lookup-part-mappings" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-mappings"}, "4.0");
  });

  it("loinc-lookup-part-parent" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-parent"}, "5.0");
  });

  it("loinc-lookup-part-parent" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-parent"}, "4.0");
  });

  it("loinc-lookup-part-languages" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-languages"}, "5.0");
  });

  it("loinc-lookup-part-languages" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-languages"}, "4.0");
  });

  it("loinc-lookup-code-languages" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-code-languages"}, "5.0");
  });

  it("loinc-lookup-code-languages" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-code-languages"}, "4.0");
  });

  it("loinc-lookup-answer-race" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-answer-race"}, "5.0");
  });

  it("loinc-lookup-answer-race" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-answer-race"}, "4.0");
  });

  it("loinc-validate-code" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code"}, "5.0");
  });

  it("loinc-validate-code" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code"}, "4.0");
  });

  it("loinc-validate-code-uz" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-uz"}, "5.0");
  });

  it("loinc-validate-code-uz" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-uz"}, "4.0");
  });

  it("loinc-validate-discouraged-code" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-discouraged-code"}, "5.0");
  });

  it("loinc-validate-discouraged-code" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-discouraged-code"}, "4.0");
  });

  it("loinc-validate-code-supp1" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-supp1"}, "5.0");
  });

  it("loinc-validate-code-supp1" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-supp1"}, "4.0");
  });

  it("loinc-validate-code-supp2" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-supp2"}, "5.0");
  });

  it("loinc-validate-code-supp2" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-supp2"}, "4.0");
  });

  it("loinc-validate-part" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-part"}, "5.0");
  });

  it("loinc-validate-part" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-part"}, "4.0");
  });

  it("loinc-validate-list" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list"}, "5.0");
  });

  it("loinc-validate-list" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list"}, "4.0");
  });

  it("loinc-validate-answer" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-answer"}, "5.0");
  });

  it("loinc-validate-answer" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-answer"}, "4.0");
  });

  it("loinc-validate-invalid" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-invalid"}, "5.0");
  });

  it("loinc-validate-invalid" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-invalid"}, "4.0");
  });

  it("loinc-expand-enum" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum"}, "5.0");
  });

  it("loinc-expand-enum" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum"}, "4.0");
  });

  it("loinc-expand-property" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-property"}, "5.0");
  });

  it("loinc-expand-property" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-property"}, "4.0");
  });

  it("loinc-expand-compose-property" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-compose-property"}, "5.0");
  });

  it("loinc-expand-compose-property" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-compose-property"}, "4.0");
  });

  it("loinc-expand-search-de" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-de"}, "5.0");
  });

  it("loinc-expand-search-de" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-de"}, "4.0");
  });

  it("loinc-expand-search-no-language" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-no-language"}, "5.0");
  });

  it("loinc-expand-search-no-language" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-no-language"}, "4.0");
  });

  it("loinc-expand-search-filter-de" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-filter-de"}, "5.0");
  });

  it("loinc-expand-search-filter-de" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-filter-de"}, "4.0");
  });

  it("loinc-expand-all" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all"}, "5.0");
  });

  it("loinc-expand-all" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all"}, "4.0");
  });

  it("loinc-expand-all-limited" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all-limited"}, "5.0");
  });

  it("loinc-expand-all-limited" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all-limited"}, "4.0");
  });

  it("loinc-expand-all-limited-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all-limited-total"}, "5.0");
  });

  it("loinc-expand-all-limited-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all-limited-total"}, "4.0");
  });

  it("loinc-expand-enum-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-bad"}, "5.0");
  });

  it("loinc-expand-enum-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-bad"}, "4.0");
  });

  it("loinc-expand-enum-invalid" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-invalid"}, "5.0");
  });

  it("loinc-expand-enum-invalid" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-invalid"}, "4.0");
  });

  it("loinc-expand-enum-invalid-check-digit" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-invalid-check-digit"}, "5.0");
  });

  it("loinc-expand-enum-invalid-check-digit" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-invalid-check-digit"}, "4.0");
  });

  it("loinc-expand-isa-invalid" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-isa-invalid"}, "5.0");
  });

  it("loinc-expand-isa-invalid" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-isa-invalid"}, "4.0");
  });

  it("loinc-expand-isa-invalid-check-digit" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-isa-invalid-check-digit"}, "5.0");
  });

  it("loinc-expand-isa-invalid-check-digit" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-isa-invalid-check-digit"}, "4.0");
  });

  it("loinc-validate-enum-invalid" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-invalid"}, "5.0");
  });

  it("loinc-validate-enum-invalid" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-invalid"}, "4.0");
  });

  it("loinc-validate-enum-invalid-check-digit" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-invalid-check-digit"}, "5.0");
  });

  it("loinc-validate-enum-invalid-check-digit" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-invalid-check-digit"}, "4.0");
  });

  it("loinc-validate-isa-invalid" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-isa-invalid"}, "5.0");
  });

  it("loinc-validate-isa-invalid" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-isa-invalid"}, "4.0");
  });

  it("loinc-validate-isa-invalid-check-digit" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-isa-invalid-check-digit"}, "5.0");
  });

  it("loinc-validate-isa-invalid-check-digit" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-isa-invalid-check-digit"}, "4.0");
  });

  it("loinc-expand-status" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-status"}, "5.0");
  });

  it("loinc-expand-status" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-status"}, "4.0");
  });

  it("loinc-expand-status-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-status-total"}, "5.0");
  });

  it("loinc-expand-status-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-status-total"}, "4.0");
  });

  it("loinc-expand-parent" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-parent"}, "5.0");
  });

  it("loinc-expand-parent" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-parent"}, "4.0");
  });

  it("loinc-expand-class-regex" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-regex"}, "5.0");
  });

  it("loinc-expand-class-regex" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-regex"}, "4.0");
  });

  it("loinc-expand-class-regex-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-regex-total"}, "5.0");
  });

  it("loinc-expand-class-regex-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-regex-total"}, "4.0");
  });

  it("loinc-expand-prop-component" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-component"}, "5.0");
  });

  it("loinc-expand-prop-component" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-component"}, "4.0");
  });

  it("loinc-expand-prop-method" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-method"}, "5.0");
  });

  it("loinc-expand-prop-method" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-method"}, "4.0");
  });

  it("loinc-expand-prop-method-part" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-method-part"}, "5.0");
  });

  it("loinc-expand-prop-method-part" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-method-part"}, "4.0");
  });

  it("loinc-expand-prop-component-str" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-component-str"}, "5.0");
  });

  it("loinc-expand-prop-component-str" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-component-str"}, "4.0");
  });

  it("loinc-expand-prop-order-obs" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs"}, "5.0");
  });

  it("loinc-expand-prop-order-obs" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs"}, "4.0");
  });

  it("loinc-expand-prop-order-obs-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-total"}, "5.0");
  });

  it("loinc-expand-prop-order-obs-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-total"}, "4.0");
  });

  it("loinc-validate-filter-order-obs-in-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-order-obs-in-good"}, "5.0");
  });

  it("loinc-validate-filter-order-obs-in-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-order-obs-in-good"}, "4.0");
  });

  it("loinc-validate-filter-order-obs-in-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-order-obs-in-bad"}, "5.0");
  });

  it("loinc-validate-filter-order-obs-in-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-order-obs-in-bad"}, "4.0");
  });

  it("loinc-expand-prop-order-obs-in-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-in-total"}, "5.0");
  });

  it("loinc-expand-prop-order-obs-in-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-in-total"}, "4.0");
  });

  it("loinc-expand-prop-order-obs-in-case-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-in-case-total"}, "5.0");
  });

  it("loinc-expand-prop-order-obs-in-case-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-in-case-total"}, "4.0");
  });

  it("loinc-expand-concept-is-a" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-concept-is-a"}, "5.0");
  });

  it("loinc-expand-concept-is-a" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-concept-is-a"}, "4.0");
  });

  it("loinc-expand-implicit-part" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-implicit-part"}, "5.0");
  });

  it("loinc-expand-implicit-part" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-implicit-part"}, "4.0");
  });

  it("loinc-expand-copyright" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-copyright"}, "5.0");
  });

  it("loinc-expand-copyright" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-copyright"}, "4.0");
  });

  it("loinc-expand-copyright-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-copyright-total"}, "5.0");
  });

  it("loinc-expand-copyright-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-copyright-total"}, "4.0");
  });

  it("loinc-expand-scale-type" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type"}, "5.0");
  });

  it("loinc-expand-scale-type" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type"}, "4.0");
  });

  it("loinc-expand-scale-type-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-total"}, "5.0");
  });

  it("loinc-expand-scale-type-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-total"}, "4.0");
  });

  it("loinc-expand-scale-type-part" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-part"}, "5.0");
  });

  it("loinc-expand-scale-type-part" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-part"}, "4.0");
  });

  it("loinc-expand-scale-type-part-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-part-total"}, "5.0");
  });

  it("loinc-expand-scale-type-part-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-part-total"}, "4.0");
  });

  it("loinc-validate-enum-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-good"}, "5.0");
  });

  it("loinc-validate-enum-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-good"}, "4.0");
  });

  it("loinc-validate-enum-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-bad"}, "5.0");
  });

  it("loinc-validate-enum-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-bad"}, "4.0");
  });

  it("loinc-validate-filter-prop-component-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-prop-component-good"}, "5.0");
  });

  it("loinc-validate-filter-prop-component-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-prop-component-good"}, "4.0");
  });

  it("loinc-validate-filter-prop-component-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-prop-component-bad"}, "5.0");
  });

  it("loinc-validate-filter-prop-component-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-prop-component-bad"}, "4.0");
  });

  it("loinc-validate-filter-status-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-status-good"}, "5.0");
  });

  it("loinc-validate-filter-status-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-status-good"}, "4.0");
  });

  it("loinc-validate-filter-status-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-status-bad"}, "5.0");
  });

  it("loinc-validate-filter-status-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-status-bad"}, "4.0");
  });

  it("loinc-validate-filter-class-regex-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-regex-good"}, "5.0");
  });

  it("loinc-validate-filter-class-regex-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-regex-good"}, "4.0");
  });

  it("loinc-validate-filter-class-regex-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-regex-bad"}, "5.0");
  });

  it("loinc-validate-filter-class-regex-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-regex-bad"}, "4.0");
  });

  it("loinc-validate-filter-scale-type-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-good"}, "5.0");
  });

  it("loinc-validate-filter-scale-type-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-good"}, "4.0");
  });

  it("loinc-validate-filter-scale-type-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-bad"}, "5.0");
  });

  it("loinc-validate-filter-scale-type-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-bad"}, "4.0");
  });

  it("loinc-validate-filter-scale-type-part-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-part-good"}, "5.0");
  });

  it("loinc-validate-filter-scale-type-part-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-part-good"}, "4.0");
  });

  it("loinc-validate-filter-scale-type-part-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-part-bad"}, "5.0");
  });

  it("loinc-validate-filter-scale-type-part-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-part-bad"}, "4.0");
  });

  it("loinc-expand-class-scale" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-scale"}, "5.0");
  });

  it("loinc-expand-class-scale" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-scale"}, "4.0");
  });

  it("loinc-expand-class-scale-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-scale-total"}, "5.0");
  });

  it("loinc-expand-class-scale-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-scale-total"}, "4.0");
  });

  it("loinc-expand-class-part-scale" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-part-scale"}, "5.0");
  });

  it("loinc-expand-class-part-scale" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-part-scale"}, "4.0");
  });

  it("loinc-expand-class-part-scale-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-part-scale-total"}, "5.0");
  });

  it("loinc-expand-class-part-scale-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-part-scale-total"}, "4.0");
  });

  it("loinc-validate-filter-class-scale-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-good"}, "5.0");
  });

  it("loinc-validate-filter-class-scale-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-good"}, "4.0");
  });

  it("loinc-validate-filter-class-scale-bad-scale" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-bad-scale"}, "5.0");
  });

  it("loinc-validate-filter-class-scale-bad-scale" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-bad-scale"}, "4.0");
  });

  it("loinc-validate-filter-class-scale-bad-class" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-bad-class"}, "5.0");
  });

  it("loinc-validate-filter-class-scale-bad-class" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-bad-class"}, "4.0");
  });

  it("loinc-validate-filter-class-part-scale-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-part-scale-good"}, "5.0");
  });

  it("loinc-validate-filter-class-part-scale-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-part-scale-good"}, "4.0");
  });

  it("loinc-expand-list-request-parameters" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-list-request-parameters"}, "5.0");
  });

  it("loinc-expand-list-request-parameters" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-list-request-parameters"}, "4.0");
  });

  it("loinc-validate-list-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list-good"}, "5.0");
  });

  it("loinc-validate-list-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list-good"}, "4.0");
  });

  it("loinc-validate-list-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list-bad"}, "5.0");
  });

  it("loinc-validate-list-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list-bad"}, "4.0");
  });

  it("loinc-expand-filter-list-request-parameters" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-list-request-parameters"}, "5.0");
  });

  it("loinc-expand-filter-list-request-parameters" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-list-request-parameters"}, "4.0");
  });

  it("loinc-validate-filter-list-type-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-list-type-good"}, "5.0");
  });

  it("loinc-validate-filter-list-type-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-list-type-good"}, "4.0");
  });

  it("loinc-validate-filter-list-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-list-bad"}, "5.0");
  });

  it("loinc-validate-filter-list-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-list-bad"}, "4.0");
  });

  it("loinc-expand-filter-dockind-request-parameters" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-dockind-request-parameters"}, "5.0");
  });

  it("loinc-expand-filter-dockind-request-parameters" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-dockind-request-parameters"}, "4.0");
  });

  it("loinc-expand-prop-dockind-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-dockind-total"}, "5.0");
  });

  it("loinc-expand-prop-dockind-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-dockind-total"}, "4.0");
  });

  it("loinc-validate-filter-dockind-type-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-dockind-type-good"}, "5.0");
  });

  it("loinc-validate-filter-dockind-type-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-dockind-type-good"}, "4.0");
  });

  it("loinc-validate-filter-dockind-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-dockind-bad"}, "5.0");
  });

  it("loinc-validate-filter-dockind-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-dockind-bad"}, "4.0");
  });

  it("loinc-expand-filter-no-method" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-no-method"}, "5.0");
  });

  it("loinc-expand-filter-no-method" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-no-method"}, "4.0");
  });

  it("loinc-expand-filter-no-method-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-no-method-total"}, "5.0");
  });

  it("loinc-expand-filter-no-method-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-no-method-total"}, "4.0");
  });

  it("loinc-validate-filter-no-method-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-good"}, "5.0");
  });

  it("loinc-validate-filter-no-method-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-good"}, "4.0");
  });

  it("loinc-validate-filter-no-method-method-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-method-bad"}, "5.0");
  });

  it("loinc-validate-filter-no-method-method-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-method-bad"}, "4.0");
  });

  it("loinc-validate-filter-no-method-part-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-part-bad"}, "5.0");
  });

  it("loinc-validate-filter-no-method-part-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-part-bad"}, "4.0");
  });

  it("loinc-validate-filter-classtype-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-good"}, "5.0");
  });

  it("loinc-validate-filter-classtype-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-good"}, "4.0");
  });

  it("loinc-validate-filter-classtype-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-bad"}, "5.0");
  });

  it("loinc-validate-filter-classtype-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-bad"}, "4.0");
  });

  it("loinc-validate-filter-classtype-in-good-3" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-good-3"}, "5.0");
  });

  it("loinc-validate-filter-classtype-in-good-3" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-good-3"}, "4.0");
  });

  it("loinc-validate-filter-classtype-in-good-4" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-good-4"}, "5.0");
  });

  it("loinc-validate-filter-classtype-in-good-4" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-good-4"}, "4.0");
  });

  it("loinc-validate-filter-classtype-in-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-bad"}, "5.0");
  });

  it("loinc-validate-filter-classtype-in-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-bad"}, "4.0");
  });

  it("loinc-expand-filter-classtype-in-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-classtype-in-total"}, "5.0");
  });

  it("loinc-expand-filter-classtype-in-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-classtype-in-total"}, "4.0");
  });

  it("loinc-validate-filter-classtype-in-names-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-names-good"}, "5.0");
  });

  it("loinc-validate-filter-classtype-in-names-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-names-good"}, "4.0");
  });

  it("loinc-expand-filter-classtype-in-names-total" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-classtype-in-names-total"}, "5.0");
  });

  it("loinc-expand-filter-classtype-in-names-total" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-classtype-in-names-total"}, "4.0");
  });

  it("loinc-expand-filter-answers-for1" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answers-for1"}, "5.0");
  });

  it("loinc-expand-filter-answers-for1" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answers-for1"}, "4.0");
  });

  it("loinc-expand-filter-answers-for2" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answers-for2"}, "5.0");
  });

  it("loinc-expand-filter-answers-for2" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answers-for2"}, "4.0");
  });

  it("loinc-validate-filter-answers-for3-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for3-good"}, "5.0");
  });

  it("loinc-validate-filter-answers-for3-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for3-good"}, "4.0");
  });

  it("loinc-validate-filter-answers-for3-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for3-bad"}, "5.0");
  });

  it("loinc-validate-filter-answers-for3-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for3-bad"}, "4.0");
  });

  it("loinc-expand-filter-answer-list" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answer-list"}, "5.0");
  });

  it("loinc-expand-filter-answer-list" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answer-list"}, "4.0");
  });

  it("loinc-validate-filter-answer-list-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answer-list-good"}, "5.0");
  });

  it("loinc-validate-filter-answer-list-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answer-list-good"}, "4.0");
  });

  it("loinc-validate-filter-answer-list-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answer-list-bad"}, "5.0");
  });

  it("loinc-validate-filter-answer-list-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answer-list-bad"}, "4.0");
  });

  it("loinc-validate-filter-answers-for4-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for4-good"}, "5.0");
  });

  it("loinc-validate-filter-answers-for4-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for4-good"}, "4.0");
  });

  it("loinc-validate-filter-answers-for4-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for4-bad"}, "5.0");
  });

  it("loinc-validate-filter-answers-for4-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for4-bad"}, "4.0");
  });

  it("loinc-validate-concept-is-a-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-good"}, "5.0");
  });

  it("loinc-validate-concept-is-a-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-good"}, "4.0");
  });

  it("loinc-validate-concept-is-a-self" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-self"}, "5.0");
  });

  it("loinc-validate-concept-is-a-self" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-self"}, "4.0");
  });

  it("loinc-validate-concept-is-a-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-bad"}, "5.0");
  });

  it("loinc-validate-concept-is-a-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-bad"}, "4.0");
  });

  it("loinc-validate-filter-copyright-good" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-copyright-good"}, "5.0");
  });

  it("loinc-validate-filter-copyright-good" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-copyright-good"}, "4.0");
  });

  it("loinc-validate-filter-copyright-bad" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-copyright-bad"}, "5.0");
  });

  it("loinc-validate-filter-copyright-bad" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-copyright-bad"}, "4.0");
  });

  it("loinc-subsumes-equivalent" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-equivalent"}, "5.0");
  });

  it("loinc-subsumes-equivalent" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-equivalent"}, "4.0");
  });

  it("loinc-subsumes-parent" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-parent"}, "5.0");
  });

  it("loinc-subsumes-parent" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-parent"}, "4.0");
  });

  it("loinc-subsumes-child" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-child"}, "5.0");
  });

  it("loinc-subsumes-child" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-child"}, "4.0");
  });

  it("loinc-subsumes-unrelated" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-unrelated"}, "5.0");
  });

  it("loinc-subsumes-unrelated" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-unrelated"}, "4.0");
  });

  it("loinc-subsumes-unknown-code" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-unknown-code"}, "5.0");
  });

  it("loinc-subsumes-unknown-code" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-unknown-code"}, "4.0");
  });

  it("loinc-translate-part-sct" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-part-sct"}, "5.0");
  });

  it("loinc-translate-part-sct" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-part-sct"}, "4.0");
  });

  it("loinc-translate-sct-part" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-sct-part"}, "5.0");
  });

  it("loinc-translate-sct-part" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-sct-part"}, "4.0");
  });

  it("loinc-translate-part-sct-url" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-part-sct-url"}, "5.0");
  });

  it("loinc-translate-part-sct-url" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-part-sct-url"}, "4.0");
  });

  it("loinc-translate-code-mdc" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-code-mdc"}, "5.0");
  });

  it("loinc-translate-code-mdc" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-code-mdc"}, "4.0");
  });

  it("loinc-translate-answer-sct" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-answer-sct"}, "5.0");
  });

  it("loinc-translate-answer-sct" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-answer-sct"}, "4.0");
  });

  it("loinc-translate-sct-answer" + 'R5', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-sct-answer"}, "5.0");
  });

  it("loinc-translate-sct-answer" + 'R4', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-sct-answer"}, "4.0");
  });

});

describe('snomed', () => {
  // This snomed tests are based on the testing subset in the tx-ecosystem IG github repo (see /tx-source)

  it("snomed-inactive-display-lenient" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-inactive-display-lenient"}, "5.0");
  });

  it("snomed-inactive-display-lenient" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-inactive-display-lenient"}, "4.0");
  });

  it("snomed-inactive-display-notlenient" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-inactive-display-notlenient"}, "5.0");
  });

  it("snomed-inactive-display-notlenient" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-inactive-display-notlenient"}, "4.0");
  });

  it("snomed-isa-in" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-isa-in"}, "5.0");
  });

  it("snomed-isa-in" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-isa-in"}, "4.0");
  });

  it("snomed-isa-out" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-isa-out"}, "5.0");
  });

  it("snomed-isa-out" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-isa-out"}, "4.0");
  });

  it("snomed-expand-inactive" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-inactive"}, "5.0");
  });

  it("snomed-expand-inactive" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-inactive"}, "4.0");
  });

  it("snomed-expand-enum-invalid" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-enum-invalid"}, "5.0");
  });

  it("snomed-expand-enum-invalid" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-enum-invalid"}, "4.0");
  });

  it("snomed-expand-enum-invalid-check-digit" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-enum-invalid-check-digit"}, "5.0");
  });

  it("snomed-expand-enum-invalid-check-digit" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-enum-invalid-check-digit"}, "4.0");
  });

  it("snomed-expand-isa-invalid" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-invalid"}, "5.0");
  });

  it("snomed-expand-isa-invalid" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-invalid"}, "4.0");
  });

  it("snomed-expand-isa-invalid-check-digit" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-invalid-check-digit"}, "5.0");
  });

  it("snomed-expand-isa-invalid-check-digit" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-invalid-check-digit"}, "4.0");
  });

  it("snomed-expand-in-invalid" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-in-invalid"}, "5.0");
  });

  it("snomed-expand-in-invalid" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-in-invalid"}, "4.0");
  });

  it("snomed-validate-enum-invalid" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-enum-invalid"}, "5.0");
  });

  it("snomed-validate-enum-invalid" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-enum-invalid"}, "4.0");
  });

  it("snomed-validate-enum-invalid-check-digit" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-enum-invalid-check-digit"}, "5.0");
  });

  it("snomed-validate-enum-invalid-check-digit" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-enum-invalid-check-digit"}, "4.0");
  });

  it("snomed-validate-isa-invalid" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-isa-invalid"}, "5.0");
  });

  it("snomed-validate-isa-invalid" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-isa-invalid"}, "4.0");
  });

  it("snomed-validate-isa-invalid-check-digit" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-isa-invalid-check-digit"}, "5.0");
  });

  it("snomed-validate-isa-invalid-check-digit" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-isa-invalid-check-digit"}, "4.0");
  });

  it("snomed-validate-in-invalid" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-in-invalid"}, "5.0");
  });

  it("snomed-validate-in-invalid" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-in-invalid"}, "4.0");
  });

  it("snomed-expand-isa" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa"}, "5.0");
  });

  it("snomed-expand-isa" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa"}, "4.0");
  });

  it("snomed-expand-include-exclude" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-include-exclude"}, "5.0");
  });

  it("snomed-expand-include-exclude" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-include-exclude"}, "4.0");
  });

  it("snomed-expand-include-exclude-multi" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-include-exclude-multi"}, "5.0");
  });

  it("snomed-expand-include-exclude-multi" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-include-exclude-multi"}, "4.0");
  });

  it("snomed-expand-count-all" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-count-all"}, "5.0");
  });

  it("snomed-expand-count-all" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-count-all"}, "4.0");
  });

  it("snomed-expand-too-big" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-too-big"}, "5.0");
  });

  it("snomed-expand-too-big" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-too-big"}, "4.0");
  });

  it("lookup" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"lookup"}, "5.0");
  });

  it("lookup" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"lookup"}, "4.0");
  });

  it("lookup-pc" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"lookup-pc"}, "5.0");
  });

  it("lookup-pc" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"lookup-pc"}, "4.0");
  });

  it("lookup-pc-unbracketed" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"lookup-pc-unbracketed"}, "5.0");
  });

  it("lookup-pc-unbracketed" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"lookup-pc-unbracketed"}, "4.0");
  });

  it("validate-code-pc-good" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-good"}, "5.0");
  });

  it("validate-code-pc-good" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-good"}, "4.0");
  });

  it("validate-code-pc-bad1" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-bad1"}, "5.0");
  });

  it("validate-code-pc-bad1" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-bad1"}, "4.0");
  });

  it("validate-code-pc-bad2" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-bad2"}, "5.0");
  });

  it("validate-code-pc-bad2" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-bad2"}, "4.0");
  });

  it("validate-code-pc-nested-good" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-nested-good"}, "5.0");
  });

  it("validate-code-pc-nested-good" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-nested-good"}, "4.0");
  });

  it("validate-code-pc-unbracketed" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-unbracketed"}, "5.0");
  });

  it("validate-code-pc-unbracketed" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-unbracketed"}, "4.0");
  });

  it("validate-code-pc-mrcm-lateralizable" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-lateralizable"}, "5.0");
  });

  it("validate-code-pc-mrcm-lateralizable" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-lateralizable"}, "4.0");
  });

  it("validate-code-pc-mrcm-domain" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain"}, "5.0");
  });

  it("validate-code-pc-mrcm-domain" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain"}, "4.0");
  });

  it("validate-code-pc-mrcm-domain-finding" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-finding"}, "5.0");
  });

  it("validate-code-pc-mrcm-domain-finding" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-finding"}, "4.0");
  });

  it("validate-code-pc-mrcm-domain-event" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-event"}, "5.0");
  });

  it("validate-code-pc-mrcm-domain-event" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-event"}, "4.0");
  });

  it("validate-code-pc-mrcm-domain-multi" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-multi"}, "5.0");
  });

  it("validate-code-pc-mrcm-domain-multi" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-multi"}, "4.0");
  });

  it("validate-code-pc-mrcm-range" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-range"}, "5.0");
  });

  it("validate-code-pc-mrcm-range" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-range"}, "4.0");
  });

  it("validate-code-pc-mrcm-cardinality" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-cardinality"}, "5.0");
  });

  it("validate-code-pc-mrcm-cardinality" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-cardinality"}, "4.0");
  });

  it("validate-code-pc-mrcm-grouped" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-grouped"}, "5.0");
  });

  it("validate-code-pc-mrcm-grouped" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-grouped"}, "4.0");
  });

  it("validate-code-pc-concrete-good" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-concrete-good"}, "5.0");
  });

  it("validate-code-pc-concrete-good" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-concrete-good"}, "4.0");
  });

  it("validate-code-pc-scg-no-comma" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-scg-no-comma"}, "5.0");
  });

  it("validate-code-pc-scg-no-comma" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-scg-no-comma"}, "4.0");
  });

  it("validate-code-pc-scg-comma" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-scg-comma"}, "5.0");
  });

  it("validate-code-pc-scg-comma" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-scg-comma"}, "4.0");
  });

  it("validate-code-pc-mrcm-concrete-range" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-range"}, "5.0");
  });

  it("validate-code-pc-mrcm-concrete-range" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-range"}, "4.0");
  });

  it("validate-code-pc-mrcm-concrete-int" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-int"}, "5.0");
  });

  it("validate-code-pc-mrcm-concrete-int" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-int"}, "4.0");
  });

  it("validate-code-pc-mrcm-concrete-wanted" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-wanted"}, "5.0");
  });

  it("validate-code-pc-mrcm-concrete-wanted" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-wanted"}, "4.0");
  });

  it("validate-code-pc-mrcm-concept-wanted" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concept-wanted"}, "5.0");
  });

  it("validate-code-pc-mrcm-concept-wanted" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concept-wanted"}, "4.0");
  });

  it("validate-code-pc-none" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-none"}, "5.0");
  });

  it("validate-code-pc-none" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-none"}, "4.0");
  });

  it("validate-code-pc-list" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-list"}, "5.0");
  });

  it("validate-code-pc-list" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-list"}, "4.0");
  });

  it("validate-code-pc-list-bad" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-list-bad"}, "5.0");
  });

  it("validate-code-pc-list-bad" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-list-bad"}, "4.0");
  });

  it("validate-code-pc-filter" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-filter"}, "5.0");
  });

  it("validate-code-pc-filter" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-filter"}, "4.0");
  });

  it("expand-pc-none" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-none"}, "5.0");
  });

  it("expand-pc-none" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-none"}, "4.0");
  });

  it("expand-pc-list" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-list"}, "5.0");
  });

  it("expand-pc-list" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-list"}, "4.0");
  });

  it("expand-pc-filter" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-filter"}, "5.0");
  });

  it("expand-pc-filter" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-filter"}, "4.0");
  });

  it("validate-code-implied-1" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-1"}, "5.0");
  });

  it("validate-code-implied-1" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-1"}, "4.0");
  });

  it("validate-code-implied-1b" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-1b"}, "5.0");
  });

  it("validate-code-implied-1b" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-1b"}, "4.0");
  });

  it("validate-code-implied-2" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-2"}, "5.0");
  });

  it("validate-code-implied-2" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-2"}, "4.0");
  });

  it("validate-code-implied-2b" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-2b"}, "5.0");
  });

  it("validate-code-implied-2b" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-2b"}, "4.0");
  });

  it("subsumes-simple" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-simple"}, "5.0");
  });

  it("subsumes-simple" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-simple"}, "4.0");
  });

  it("subsumes-parent" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-parent"}, "5.0");
  });

  it("subsumes-parent" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-parent"}, "4.0");
  });

  it("subsumes-equivalent" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-equivalent"}, "5.0");
  });

  it("subsumes-equivalent" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-equivalent"}, "4.0");
  });

  it("subsumes-transitive" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-transitive"}, "5.0");
  });

  it("subsumes-transitive" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-transitive"}, "4.0");
  });

  it("subsumes-siblings" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-siblings"}, "5.0");
  });

  it("subsumes-siblings" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-siblings"}, "4.0");
  });

  it("subsumes-disjoint" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-disjoint"}, "5.0");
  });

  it("subsumes-disjoint" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-disjoint"}, "4.0");
  });

  it("subsumes-coding" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-coding"}, "5.0");
  });

  it("subsumes-coding" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-coding"}, "4.0");
  });

  it("subsumes-unknown-code-a" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-unknown-code-a"}, "5.0");
  });

  it("subsumes-unknown-code-a" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-unknown-code-a"}, "4.0");
  });

  it("subsumes-unknown-code-b" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-unknown-code-b"}, "5.0");
  });

  it("subsumes-unknown-code-b" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-unknown-code-b"}, "4.0");
  });

  it("subsumes-invalid-code" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-invalid-code"}, "5.0");
  });

  it("subsumes-invalid-code" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-invalid-code"}, "4.0");
  });

  it("subsumes-bad-version" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-bad-version"}, "5.0");
  });

  it("subsumes-bad-version" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-bad-version"}, "4.0");
  });

  it("subsumes-bad-system" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-bad-system"}, "5.0");
  });

  it("subsumes-bad-system" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-bad-system"}, "4.0");
  });

  it("subsumes-expr-refined-vs-parent" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-refined-vs-parent"}, "5.0");
  });

  it("subsumes-expr-refined-vs-parent" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-refined-vs-parent"}, "4.0");
  });

  it("subsumes-expr-parent-vs-refined" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-parent-vs-refined"}, "5.0");
  });

  it("subsumes-expr-parent-vs-refined" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-parent-vs-refined"}, "4.0");
  });

  it("subsumes-expr-vs-focus" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-vs-focus"}, "5.0");
  });

  it("subsumes-expr-vs-focus" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-vs-focus"}, "4.0");
  });

  it("subsumes-expr-attr-value" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-value"}, "5.0");
  });

  it("subsumes-expr-attr-value" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-value"}, "4.0");
  });

  it("subsumes-expr-attr-value-reverse" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-value-reverse"}, "5.0");
  });

  it("subsumes-expr-attr-value-reverse" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-value-reverse"}, "4.0");
  });

  it("subsumes-expr-attr-unrelated" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-unrelated"}, "5.0");
  });

  it("subsumes-expr-attr-unrelated" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-unrelated"}, "4.0");
  });

  it("subsumes-expr-extra-attribute" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-extra-attribute"}, "5.0");
  });

  it("subsumes-expr-extra-attribute" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-extra-attribute"}, "4.0");
  });

  it("subsumes-expr-different-attributes" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-different-attributes"}, "5.0");
  });

  it("subsumes-expr-different-attributes" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-different-attributes"}, "4.0");
  });

  it("subsumes-expr-primitive-focus" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-primitive-focus"}, "5.0");
  });

  it("subsumes-expr-primitive-focus" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-primitive-focus"}, "4.0");
  });

  it("subsumes-expr-normal-form" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-normal-form"}, "5.0");
  });

  it("subsumes-expr-normal-form" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-normal-form"}, "4.0");
  });

  it("subsumes-expr-redundant-refinement" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-redundant-refinement"}, "5.0");
  });

  it("subsumes-expr-redundant-refinement" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-redundant-refinement"}, "4.0");
  });

  it("subsumes-expr-grouped-ungrouped" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-grouped-ungrouped"}, "5.0");
  });

  it("subsumes-expr-grouped-ungrouped" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-grouped-ungrouped"}, "4.0");
  });

  it("subsumes-expr-ungrouped-morphology" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-ungrouped-morphology"}, "5.0");
  });

  it("subsumes-expr-ungrouped-morphology" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-ungrouped-morphology"}, "4.0");
  });

  it("subsumes-expr-ungrouped-laterality" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-ungrouped-laterality"}, "5.0");
  });

  it("subsumes-expr-ungrouped-laterality" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-ungrouped-laterality"}, "4.0");
  });

  it("subsumes-expr-with-terms" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-with-terms"}, "5.0");
  });

  it("subsumes-expr-with-terms" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-with-terms"}, "4.0");
  });

  it("subsumes-expr-conjunction" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-conjunction"}, "5.0");
  });

  it("subsumes-expr-conjunction" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-conjunction"}, "4.0");
  });

  it("subsumes-expr-precoordinated-match" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-precoordinated-match"}, "5.0");
  });

  it("subsumes-expr-precoordinated-match" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-precoordinated-match"}, "4.0");
  });

  it("subsumes-expr-subsumes-precoordinated" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-subsumes-precoordinated"}, "5.0");
  });

  it("subsumes-expr-subsumes-precoordinated" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-subsumes-precoordinated"}, "4.0");
  });

  it("snomed-translate-edition-intl" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-intl"}, "5.0");
  });

  it("snomed-translate-edition-intl" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-intl"}, "4.0");
  });

  it("snomed-translate-edition-module" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-module"}, "5.0");
  });

  it("snomed-translate-edition-module" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-module"}, "4.0");
  });

  it("snomed-translate-edition-ungrouped" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-ungrouped"}, "5.0");
  });

  it("snomed-translate-edition-ungrouped" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-ungrouped"}, "4.0");
  });

  it("snomed-translate-edition-grouped" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-grouped"}, "5.0");
  });

  it("snomed-translate-edition-grouped" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-grouped"}, "4.0");
  });

  it("snomed-translate-edition-equivalent" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-equivalent"}, "5.0");
  });

  it("snomed-translate-edition-equivalent" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-equivalent"}, "4.0");
  });

  it("snomed-translate-edition-primitive" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-primitive"}, "5.0");
  });

  it("snomed-translate-edition-primitive" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-primitive"}, "4.0");
  });

  it("snomed-translate-edition-toplevel" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-toplevel"}, "5.0");
  });

  it("snomed-translate-edition-toplevel" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-toplevel"}, "4.0");
  });

  it("snomed-translate-edition-inactive-none" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-inactive-none"}, "5.0");
  });

  it("snomed-translate-edition-inactive-none" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-inactive-none"}, "4.0");
  });

  it("snomed-translate-edition-inactive-replaced" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-inactive-replaced"}, "5.0");
  });

  it("snomed-translate-edition-inactive-replaced" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-inactive-replaced"}, "4.0");
  });

  it("snomed-lookup-loinc" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc"}, "5.0");
  });

  it("snomed-lookup-loinc" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc"}, "4.0");
  });

  it("snomed-lookup-loinc-inactive" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-inactive"}, "5.0");
  });

  it("snomed-lookup-loinc-inactive" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-inactive"}, "4.0");
  });

  it("snomed-lookup-loinc-none" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-none"}, "5.0");
  });

  it("snomed-lookup-loinc-none" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-none"}, "4.0");
  });

  it("snomed-lookup-loinc-default" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-default"}, "5.0");
  });

  it("snomed-lookup-loinc-default" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-default"}, "4.0");
  });

  it("snomed-expand-loinc" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc"}, "5.0");
  });

  it("snomed-expand-loinc" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc"}, "4.0");
  });

  it("snomed-expand-loinc-isa" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc-isa"}, "5.0");
  });

  it("snomed-expand-loinc-isa" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc-isa"}, "4.0");
  });

  it("snomed-expand-loinc-isa-none" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc-isa-none"}, "5.0");
  });

  it("snomed-expand-loinc-isa-none" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc-isa-none"}, "4.0");
  });

  it("snomed-translate-loinc" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc"}, "5.0");
  });

  it("snomed-translate-loinc" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc"}, "4.0");
  });

  it("snomed-translate-loinc-none" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-none"}, "5.0");
  });

  it("snomed-translate-loinc-none" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-none"}, "4.0");
  });

  it("snomed-translate-loinc-reverse" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-reverse"}, "5.0");
  });

  it("snomed-translate-loinc-reverse" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-reverse"}, "4.0");
  });

  it("snomed-translate-loinc-reverse-none" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-reverse-none"}, "5.0");
  });

  it("snomed-translate-loinc-reverse-none" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-reverse-none"}, "4.0");
  });

  it("snomed-translate-loinc-system" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-system"}, "5.0");
  });

  it("snomed-translate-loinc-system" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-system"}, "4.0");
  });

  it("snomed-translate-loinc-system-reverse" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-system-reverse"}, "5.0");
  });

  it("snomed-translate-loinc-system-reverse" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-system-reverse"}, "4.0");
  });

  it("snomed-expand-property-inactive-rel" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-property-inactive-rel"}, "5.0");
  });

  it("snomed-expand-property-inactive-rel" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-property-inactive-rel"}, "4.0");
  });

  it("snomed-lookup-inactive-rel" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-inactive-rel"}, "5.0");
  });

  it("snomed-lookup-inactive-rel" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-inactive-rel"}, "4.0");
  });

  it("snomed-lookup-inactive-isa-child" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-inactive-isa-child"}, "5.0");
  });

  it("snomed-lookup-inactive-isa-child" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-inactive-isa-child"}, "4.0");
  });

  it("snomed-lookup-concrete" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-concrete"}, "5.0");
  });

  it("snomed-lookup-concrete" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-concrete"}, "4.0");
  });

  it("snomed-lookup-all-properties" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-all-properties"}, "5.0");
  });

  it("snomed-lookup-all-properties" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-all-properties"}, "4.0");
  });

  it("snomed-lookup-normal-form" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-normal-form"}, "5.0");
  });

  it("snomed-lookup-normal-form" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-normal-form"}, "4.0");
  });

  it("snomed-validate-implied-refset-map" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-implied-refset-map"}, "5.0");
  });

  it("snomed-validate-implied-refset-map" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-implied-refset-map"}, "4.0");
  });

  it("snomed-expand-implicit-ecl" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-ecl"}, "5.0");
  });

  it("snomed-expand-implicit-ecl" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-ecl"}, "4.0");
  });

  it("snomed-expand-implicit-edition" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-edition"}, "5.0");
  });

  it("snomed-expand-implicit-edition" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-edition"}, "4.0");
  });

  it("snomed-expand-implicit-version" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-version"}, "5.0");
  });

  it("snomed-expand-implicit-version" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-version"}, "4.0");
  });

  it("snomed-expand-implicit-system-version" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-system-version"}, "5.0");
  });

  it("snomed-expand-implicit-system-version" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-system-version"}, "4.0");
  });

  it("snomed-expand-isa-inactive-isa" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-inactive-isa"}, "5.0");
  });

  it("snomed-expand-isa-inactive-isa" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-inactive-isa"}, "4.0");
  });

  it("subsumes-inactive-isa" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"subsumes-inactive-isa"}, "5.0");
  });

  it("subsumes-inactive-isa" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"subsumes-inactive-isa"}, "4.0");
  });

  it("snomed-expand-concept-in" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-concept-in"}, "5.0");
  });

  it("snomed-expand-concept-in" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-concept-in"}, "4.0");
  });

  it("snomed-expand-property" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-property"}, "5.0");
  });

  it("snomed-expand-property" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-property"}, "4.0");
  });

  it("snomed-validate-concept-in" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-concept-in"}, "5.0");
  });

  it("snomed-validate-concept-in" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-concept-in"}, "4.0");
  });

  it("snomed-expand-code-in" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-code-in"}, "5.0");
  });

  it("snomed-expand-code-in" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-code-in"}, "4.0");
  });

  it("snomed-validate-code-in" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-code-in"}, "5.0");
  });

  it("snomed-validate-code-in" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-code-in"}, "4.0");
  });

  it("snomed-expand-descendent-leaf" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-descendent-leaf"}, "5.0");
  });

  it("snomed-expand-descendent-leaf" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-descendent-leaf"}, "4.0");
  });

  it("snomed-expand-is-not-a" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-is-not-a"}, "5.0");
  });

  it("snomed-expand-is-not-a" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-is-not-a"}, "4.0");
  });

  it("snomed-expand-display-regex" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-display-regex"}, "5.0");
  });

  it("snomed-expand-display-regex" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-display-regex"}, "4.0");
  });

  it("snomed-validate-display-regex" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-display-regex"}, "5.0");
  });

  it("snomed-validate-display-regex" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-display-regex"}, "4.0");
  });

  it("snomed-expand-display-regex-nl" + 'R5', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-display-regex-nl"}, "5.0");
  });

  it("snomed-expand-display-regex-nl" + 'R4', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-display-regex-nl"}, "4.0");
  });

});

describe('sct-ec', () => {
  // Extension-codes supplements for the SNOMED CT test edition: a supplement gives some post-coordinated expressions human displays. In the snomed mode, and a suite of its own, since its global supplement would change the snomed suite's other tests

  it("ec-sct-lookup-global" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-global"}, "5.0");
  });

  it("ec-sct-lookup-global" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-global"}, "4.0");
  });

  it("ec-sct-lookup-local-referenced" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-local-referenced"}, "5.0");
  });

  it("ec-sct-lookup-local-referenced" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-local-referenced"}, "4.0");
  });

  it("ec-sct-lookup-local-unreferenced" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-local-unreferenced"}, "5.0");
  });

  it("ec-sct-lookup-local-unreferenced" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-local-unreferenced"}, "4.0");
  });

  it("ec-sct-validate-global" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global"}, "5.0");
  });

  it("ec-sct-validate-global" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global"}, "4.0");
  });

  it("ec-sct-validate-global-display" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-display"}, "5.0");
  });

  it("ec-sct-validate-global-display" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-display"}, "4.0");
  });

  it("ec-sct-validate-global-generated-display" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-generated-display"}, "5.0");
  });

  it("ec-sct-validate-global-generated-display" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-generated-display"}, "4.0");
  });

  it("ec-sct-validate-global-wrong-display" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-wrong-display"}, "5.0");
  });

  it("ec-sct-validate-global-wrong-display" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-wrong-display"}, "4.0");
  });

  it("ec-sct-validate-global-wrong-display-lenient" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-wrong-display-lenient"}, "5.0");
  });

  it("ec-sct-validate-global-wrong-display-lenient" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-wrong-display-lenient"}, "4.0");
  });

  it("ec-sct-validate-local-referenced" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-referenced"}, "5.0");
  });

  it("ec-sct-validate-local-referenced" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-referenced"}, "4.0");
  });

  it("ec-sct-validate-local-referenced-wrong-display" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-referenced-wrong-display"}, "5.0");
  });

  it("ec-sct-validate-local-referenced-wrong-display" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-referenced-wrong-display"}, "4.0");
  });

  it("ec-sct-validate-local-unreferenced" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-unreferenced"}, "5.0");
  });

  it("ec-sct-validate-local-unreferenced" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-unreferenced"}, "4.0");
  });

  it("ec-sct-expand" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-expand"}, "5.0");
  });

  it("ec-sct-expand" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-expand"}, "4.0");
  });

  it("ec-sct-expand-referenced" + 'R5', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-expand-referenced"}, "5.0");
  });

  it("ec-sct-expand-referenced" + 'R4', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-expand-referenced"}, "4.0");
  });

});

describe('sct-ecl', () => {
  // SNOMED CT ECL tests (expand + validate-code), split out of the snomed suite for manageability. Files live in sct/ecl/.

  it("snomed-validate-ecl-descendents-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-descendents-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-descendents-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-descendents-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-descendents-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-descendents-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-descendents-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-descendents-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-descOrSelf-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-descOrSelf-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-descOrSelf-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-descOrSelf-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-descOrSelf-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-descOrSelf-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-descOrSelf-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-descOrSelf-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-children-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-children-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-children-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-children-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-children-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-children-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-children-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-children-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-ancestors-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-ancestors-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-ancestors-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-ancestors-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-ancestors-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-ancestors-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-ancOrSelf-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-ancOrSelf-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-ancOrSelf-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-ancOrSelf-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-ancOrSelf-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-ancOrSelf-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-parents-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-parents-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-parents-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-parents-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-parents-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-parents-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-simple-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-simple-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-simple-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-simple-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-simple-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-simple-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-simple-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-simple-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-group-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-group-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-group-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-group-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-group-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-group-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-morphology-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-morphology-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-morphology-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-morphology-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-morphology-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-morphology-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-morphology-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-morphology-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-memberOf-refset-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-memberOf-refset-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-memberOf-refset-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-memberOf-refset-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-memberOf-refset-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-memberOf-refset-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-minus-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-minus-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-minus-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-minus-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-minus-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-minus-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-minus-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-minus-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-expr-out"}, "4.0");
  });

  it("snomed-validate-ecl-wildcard-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-wildcard-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-wildcard-minus-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-minus-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-wildcard-minus-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-minus-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-code-out"}, "4.0");
  });

  it("snomed-validate-ecl-wildcard-minus-expr-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-minus-expr-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-expr-in"}, "4.0");
  });

  it("snomed-validate-ecl-wildcard-minus-expr-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-minus-expr-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-expr-out"}, "4.0");
  });

  it("snomed-expand-ecl-descOrSelf" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descOrSelf"}, "5.0");
  });

  it("snomed-expand-ecl-descOrSelf" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descOrSelf"}, "4.0");
  });

  it("snomed-expand-ecl-descendents" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendents"}, "5.0");
  });

  it("snomed-expand-ecl-descendents" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendents"}, "4.0");
  });

  it("snomed-expand-ecl-ancestors" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancestors"}, "5.0");
  });

  it("snomed-expand-ecl-ancestors" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancestors"}, "4.0");
  });

  it("snomed-expand-ecl-ancOrSelf" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancOrSelf"}, "5.0");
  });

  it("snomed-expand-ecl-ancOrSelf" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancOrSelf"}, "4.0");
  });

  it("snomed-expand-ecl-childrenOrSelf" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-childrenOrSelf"}, "5.0");
  });

  it("snomed-expand-ecl-childrenOrSelf" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-childrenOrSelf"}, "4.0");
  });

  it("snomed-expand-ecl-children" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-children"}, "5.0");
  });

  it("snomed-expand-ecl-children" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-children"}, "4.0");
  });

  it("snomed-expand-ecl-parents" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-parents"}, "5.0");
  });

  it("snomed-expand-ecl-parents" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-parents"}, "4.0");
  });

  it("snomed-expand-ecl-parentsOrSelf" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-parentsOrSelf"}, "5.0");
  });

  it("snomed-expand-ecl-parentsOrSelf" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-parentsOrSelf"}, "4.0");
  });

  it("snomed-expand-ecl-wildcard" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-wildcard"}, "5.0");
  });

  it("snomed-expand-ecl-wildcard" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-wildcard"}, "4.0");
  });

  it("snomed-expand-ecl-memberOf-refset" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-refset"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-refset" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-refset"}, "4.0");
  });

  it("snomed-expand-ecl-memberOf-nonRefset" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-nonRefset"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-nonRefset" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-nonRefset"}, "4.0");
  });

  it("snomed-expand-ecl-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or"}, "5.0");
  });

  it("snomed-expand-ecl-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or"}, "4.0");
  });

  it("snomed-expand-ecl-and" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-and"}, "5.0");
  });

  it("snomed-expand-ecl-and" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-and"}, "4.0");
  });

  it("snomed-expand-ecl-minus" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-minus"}, "5.0");
  });

  it("snomed-expand-ecl-minus" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-minus"}, "4.0");
  });

  it("snomed-expand-ecl-minus-empty" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-minus-empty"}, "5.0");
  });

  it("snomed-expand-ecl-minus-empty" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-minus-empty"}, "4.0");
  });

  it("snomed-expand-ecl-wildcard-minus" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-wildcard-minus"}, "5.0");
  });

  it("snomed-expand-ecl-wildcard-minus" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-wildcard-minus"}, "4.0");
  });

  it("snomed-expand-ecl-grouped-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-grouped-or"}, "5.0");
  });

  it("snomed-expand-ecl-grouped-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-grouped-or"}, "4.0");
  });

  it("snomed-expand-ecl-grouped-and" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-grouped-and"}, "5.0");
  });

  it("snomed-expand-ecl-grouped-and" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-grouped-and"}, "4.0");
  });

  it("snomed-expand-ecl-ambiguous-precedence" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-precedence"}, "5.0");
  });

  it("snomed-expand-ecl-ambiguous-precedence" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-precedence"}, "4.0");
  });

  it("snomed-expand-ecl-member-filter-misplaced" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-misplaced"}, "5.0");
  });

  it("snomed-expand-ecl-member-filter-misplaced" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-misplaced"}, "4.0");
  });

  it("snomed-expand-ecl-member-filter-date-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-date-in"}, "5.0");
  });

  it("snomed-expand-ecl-member-filter-date-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-date-in"}, "4.0");
  });

  it("snomed-expand-ecl-member-filter-date-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-date-out"}, "5.0");
  });

  it("snomed-expand-ecl-member-filter-date-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-date-out"}, "4.0");
  });

  it("snomed-expand-ecl-operator-on-set" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-set"}, "5.0");
  });

  it("snomed-expand-ecl-operator-on-set" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-set"}, "4.0");
  });

  it("snomed-expand-ecl-operator-on-set-ancestors" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-set-ancestors"}, "5.0");
  });

  it("snomed-expand-ecl-operator-on-set-ancestors" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-set-ancestors"}, "4.0");
  });

  it("snomed-expand-ecl-operator-on-memberOf" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-memberOf"}, "5.0");
  });

  it("snomed-expand-ecl-operator-on-memberOf" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-memberOf"}, "4.0");
  });

  it("snomed-expand-ecl-top-of-set" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-set"}, "5.0");
  });

  it("snomed-expand-ecl-top-of-set" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-set"}, "4.0");
  });

  it("snomed-expand-ecl-top-of-set-children" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-set-children"}, "5.0");
  });

  it("snomed-expand-ecl-top-of-set-children" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-set-children"}, "4.0");
  });

  it("snomed-expand-ecl-bottom-of-set" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-bottom-of-set"}, "5.0");
  });

  it("snomed-expand-ecl-bottom-of-set" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-bottom-of-set"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-or"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-or"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-and" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-and"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-and" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-and"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-group-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-group-or"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-group-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-group-or"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-or-in-group" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-or-in-group"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-or-in-group" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-or-in-group"}, "4.0");
  });

  it("snomed-expand-ecl-attribute-name-expression" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-expression"}, "5.0");
  });

  it("snomed-expand-ecl-attribute-name-expression" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-expression"}, "4.0");
  });

  it("snomed-expand-ecl-attribute-name-set" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-set"}, "5.0");
  });

  it("snomed-expand-ecl-attribute-name-set" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-set"}, "4.0");
  });

  it("snomed-expand-ecl-attribute-name-wildcard" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-wildcard"}, "5.0");
  });

  it("snomed-expand-ecl-attribute-name-wildcard" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-wildcard"}, "4.0");
  });

  it("snomed-expand-ecl-dotted-expression-attribute" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-expression-attribute"}, "5.0");
  });

  it("snomed-expand-ecl-dotted-expression-attribute" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-expression-attribute"}, "4.0");
  });

  it("snomed-expand-ecl-comment" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-comment"}, "5.0");
  });

  it("snomed-expand-ecl-comment" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-comment"}, "4.0");
  });

  it("snomed-expand-ecl-concept-filter-primitive" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-primitive"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-primitive" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-primitive"}, "4.0");
  });

  it("snomed-expand-ecl-concept-filter-defined" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-defined"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-defined" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-defined"}, "4.0");
  });

  it("snomed-expand-ecl-concept-filter-effectiveTime" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-effectiveTime"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-effectiveTime" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-effectiveTime"}, "4.0");
  });

  it("snomed-expand-ecl-concept-filter-inactive" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-inactive"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-inactive" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-inactive"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-term" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-term-no-d" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-no-d"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term-no-d" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-no-d"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-term-set" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-set"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term-set" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-set"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-term-wild" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-wild"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term-wild" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-wild"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-typeId" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-typeId"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-typeId" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-typeId"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-typeId-fsn" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-typeId-fsn"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-typeId-fsn" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-typeId-fsn"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-language" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-language"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-language" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-language"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-language-en" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-language-en"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-language-en" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-language-en"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-active" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-active"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-active" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-active"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-active-default" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-active-default"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-active-default" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-active-default"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-two-blocks" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-two-blocks"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-two-blocks" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-two-blocks"}, "4.0");
  });

  it("snomed-expand-ecl-memberOf-descriptions" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-descriptions"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-descriptions" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-descriptions"}, "4.0");
  });

  it("snomed-expand-ecl-memberOf-field-selection" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-field-selection"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-field-selection" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-field-selection"}, "4.0");
  });

  it("snomed-expand-ecl-memberOf-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-any"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-any"}, "4.0");
  });

  it("snomed-expand-ecl-memberOf-nested" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-nested"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-nested" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-nested"}, "4.0");
  });

  it("snomed-expand-ecl-operator-on-memberOf-descendants" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-memberOf-descendants"}, "5.0");
  });

  it("snomed-expand-ecl-operator-on-memberOf-descendants" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-memberOf-descendants"}, "4.0");
  });

  it("snomed-expand-ecl-descendant-of-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendant-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-descendant-of-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendant-of-any"}, "4.0");
  });

  it("snomed-expand-ecl-child-of-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-child-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-child-of-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-child-of-any"}, "4.0");
  });

  it("snomed-expand-ecl-descendant-or-self-of-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendant-or-self-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-descendant-or-self-of-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendant-or-self-of-any"}, "4.0");
  });

  it("snomed-expand-ecl-child-or-self-of-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-child-or-self-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-child-or-self-of-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-child-or-self-of-any"}, "4.0");
  });

  it("snomed-expand-ecl-ancestor-or-self-of-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancestor-or-self-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-ancestor-or-self-of-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancestor-or-self-of-any"}, "4.0");
  });

  it("snomed-expand-ecl-top-of-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-top-of-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-any"}, "4.0");
  });

  it("snomed-expand-ecl-bottom-of-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-bottom-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-bottom-of-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-bottom-of-any"}, "4.0");
  });

  it("snomed-expand-ecl-self-and-self" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-self-and-self"}, "5.0");
  });

  it("snomed-expand-ecl-self-and-self" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-self-and-self"}, "4.0");
  });

  it("snomed-expand-ecl-comma-conjunction" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-comma-conjunction"}, "5.0");
  });

  it("snomed-expand-ecl-comma-conjunction" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-comma-conjunction"}, "4.0");
  });

  it("snomed-expand-ecl-and-chain" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-and-chain"}, "5.0");
  });

  it("snomed-expand-ecl-and-chain" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-and-chain"}, "4.0");
  });

  it("snomed-expand-ecl-or-chain" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or-chain"}, "5.0");
  });

  it("snomed-expand-ecl-or-chain" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or-chain"}, "4.0");
  });

  it("snomed-expand-ecl-ambiguous-precedence-and-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-precedence-and-or"}, "5.0");
  });

  it("snomed-expand-ecl-ambiguous-precedence-and-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-precedence-and-or"}, "4.0");
  });

  it("snomed-expand-ecl-ambiguous-or-in-refinement" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-or-in-refinement"}, "5.0");
  });

  it("snomed-expand-ecl-ambiguous-or-in-refinement" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-or-in-refinement"}, "4.0");
  });

  it("snomed-expand-ecl-or-with-refined-operand" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or-with-refined-operand"}, "5.0");
  });

  it("snomed-expand-ecl-or-with-refined-operand" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or-with-refined-operand"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-attribute-and-value-sets" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-attribute-and-value-sets"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-attribute-and-value-sets" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-attribute-and-value-sets"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-not-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-not-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-not-equals"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-not-equals-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-not-equals-any"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-not-equals-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-not-equals-any"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-reverse" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-reverse" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-reverse-any-attribute" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-any-attribute"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-reverse-any-attribute" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-any-attribute"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-reverse-any-value" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-any-value"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-reverse-any-value" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-any-value"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-reverse-cardinality" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-cardinality"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-reverse-cardinality" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-cardinality"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-to-many" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-to-many"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-to-many" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-to-many"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-at-least-one" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-at-least-one"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-at-least-one" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-at-least-one"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-not-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-not-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-not-equals"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-not-equals-single" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-not-equals-single"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-not-equals-single" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-not-equals-single"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-to-one" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-to-one"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-to-one" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-to-one"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-one-to-two" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-one-to-two"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-one-to-two" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-one-to-two"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-nested-and-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-nested-and-or"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-nested-and-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-nested-and-or"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-ambiguous-and-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-ambiguous-and-or"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-ambiguous-and-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-ambiguous-and-or"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-ambiguous-or-and" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-ambiguous-or-and"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-ambiguous-or-and" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-ambiguous-or-and"}, "4.0");
  });

  it("snomed-expand-ecl-dotted-single-concept" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-single-concept"}, "5.0");
  });

  it("snomed-expand-ecl-dotted-single-concept" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-single-concept"}, "4.0");
  });

  it("snomed-expand-ecl-dotted-complex-left-side" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-complex-left-side"}, "5.0");
  });

  it("snomed-expand-ecl-dotted-complex-left-side" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-complex-left-side"}, "4.0");
  });

  it("snomed-expand-ecl-group-cardinality-two" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-two"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-two" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-two"}, "4.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-many" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-many"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-many" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-many"}, "4.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero"}, "4.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-one" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-one"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-one" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-one"}, "4.0");
  });

  it("snomed-expand-ecl-group-cardinality-with-conjunction" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-with-conjunction"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-with-conjunction" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-with-conjunction"}, "4.0");
  });

  it("snomed-expand-ecl-group-cardinality-with-disjunction" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-with-disjunction"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-with-disjunction" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-with-disjunction"}, "4.0");
  });

  it("snomed-expand-ecl-group-nested-and-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-nested-and-or"}, "5.0");
  });

  it("snomed-expand-ecl-group-nested-and-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-nested-and-or"}, "4.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero"}, "5.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero"}, "4.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero-not-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero-not-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero-not-equals"}, "4.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero-to-one" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero-to-one"}, "5.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero-to-one" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero-to-one"}, "4.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-one-not-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-one-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-one-not-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-one-not-equals"}, "4.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-zero" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-zero"}, "5.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-zero" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-zero"}, "4.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-zero" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-zero"}, "5.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-zero" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-zero"}, "4.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-zero-zero-one" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-zero-zero-one"}, "5.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-zero-zero-one" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-zero-zero-one"}, "4.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-one" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-one"}, "5.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-one" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-one"}, "4.0");
  });

  it("snomed-expand-ecl-group-mixed-attribute-cardinalities" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-mixed-attribute-cardinalities"}, "5.0");
  });

  it("snomed-expand-ecl-group-mixed-attribute-cardinalities" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-mixed-attribute-cardinalities"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-integer-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-equals"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-integer-equals-large" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-equals-large"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-equals-large" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-equals-large"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-integer-not-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-not-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-not-equals"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-integer-less-than" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-less-than"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-less-than" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-less-than"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-integer-less-than-or-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-less-than-or-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-less-than-or-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-less-than-or-equals"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-integer-greater-than" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-greater-than"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-greater-than" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-greater-than"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-integer-greater-than-or-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-greater-than-or-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-greater-than-or-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-greater-than-or-equals"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-integer-negative" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-negative"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-negative" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-negative"}, "4.0");
  });

  it("snomed-expand-ecl-concept-filter-active-not-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-active-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-active-not-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-active-not-equals"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-term-match-and-wild" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-match-and-wild"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term-match-and-wild" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-match-and-wild"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-wild-case-insensitive" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-case-insensitive"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-wild-case-insensitive" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-case-insensitive"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-wild-any" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-any"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-wild-any" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-any"}, "4.0");
  });

  it("snomed-expand-ecl-filters-across-and" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-and"}, "5.0");
  });

  it("snomed-expand-ecl-filters-across-and" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-and"}, "4.0");
  });

  it("snomed-expand-ecl-filters-across-or" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-or"}, "5.0");
  });

  it("snomed-expand-ecl-filters-across-or" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-or"}, "4.0");
  });

  it("snomed-expand-ecl-filters-across-minus" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-minus"}, "5.0");
  });

  it("snomed-expand-ecl-filters-across-minus" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-minus"}, "4.0");
  });

  it("snomed-expand-ecl-history-default" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-default"}, "5.0");
  });

  it("snomed-expand-ecl-history-default" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-default"}, "4.0");
  });

  it("snomed-expand-ecl-history-max" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-max"}, "5.0");
  });

  it("snomed-expand-ecl-history-max" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-max"}, "4.0");
  });

  it("snomed-expand-ecl-history-mod" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-mod"}, "5.0");
  });

  it("snomed-expand-ecl-history-mod" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-mod"}, "4.0");
  });

  it("snomed-expand-ecl-history-min" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-min"}, "5.0");
  });

  it("snomed-expand-ecl-history-min" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-min"}, "4.0");
  });

  it("snomed-expand-ecl-history-explicit-refset" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-explicit-refset"}, "5.0");
  });

  it("snomed-expand-ecl-history-explicit-refset" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-explicit-refset"}, "4.0");
  });

  it("snomed-expand-ecl-history-all-refsets" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-all-refsets"}, "5.0");
  });

  it("snomed-expand-ecl-history-all-refsets" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-all-refsets"}, "4.0");
  });

  it("snomed-expand-ecl-alt-identifier" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier"}, "5.0");
  });

  it("snomed-expand-ecl-alt-identifier" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier"}, "4.0");
  });

  it("snomed-expand-ecl-alt-identifier-quoted-operator" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier-quoted-operator"}, "5.0");
  });

  it("snomed-expand-ecl-alt-identifier-quoted-operator" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier-quoted-operator"}, "4.0");
  });

  it("snomed-expand-ecl-alt-identifier-unknown" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier-unknown"}, "5.0");
  });

  it("snomed-expand-ecl-alt-identifier-unknown" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier-unknown"}, "4.0");
  });

  it("snomed-expand-ecl-term-match" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-match"}, "5.0");
  });

  it("snomed-expand-ecl-term-match" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-match"}, "4.0");
  });

  it("snomed-expand-ecl-term-mismatch" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-mismatch"}, "5.0");
  });

  it("snomed-expand-ecl-term-mismatch" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-mismatch"}, "4.0");
  });

  it("snomed-expand-ecl-term-with-operator" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-with-operator"}, "5.0");
  });

  it("snomed-expand-ecl-term-with-operator" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-with-operator"}, "4.0");
  });

  it("snomed-expand-ecl-unknown-concept" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-unknown-concept"}, "5.0");
  });

  it("snomed-expand-ecl-unknown-concept" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-unknown-concept"}, "4.0");
  });

  it("snomed-expand-ecl-invalid-sctid" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-invalid-sctid"}, "5.0");
  });

  it("snomed-expand-ecl-invalid-sctid" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-invalid-sctid"}, "4.0");
  });

  it("snomed-expand-ecl-missing-focus" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-missing-focus"}, "5.0");
  });

  it("snomed-expand-ecl-missing-focus" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-missing-focus"}, "4.0");
  });

  it("snomed-expand-ecl-trailing-tokens" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-trailing-tokens"}, "5.0");
  });

  it("snomed-expand-ecl-trailing-tokens" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-trailing-tokens"}, "4.0");
  });

  it("snomed-expand-ecl-nested-parens" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-nested-parens"}, "5.0");
  });

  it("snomed-expand-ecl-nested-parens" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-nested-parens"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-simple" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-simple"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-simple" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-simple"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-morphology" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-morphology"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-morphology" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-morphology"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-wildcard" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-wildcard"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-wildcard" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-wildcard"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-group" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-group"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-group" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-group"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-grouped" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-grouped"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-grouped" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-grouped"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-rolegroup" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-rolegroup"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-rolegroup" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-rolegroup"}, "4.0");
  });

  it("snomed-expand-ecl-dotted" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted"}, "5.0");
  });

  it("snomed-expand-ecl-dotted" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted"}, "4.0");
  });

  it("snomed-expand-ecl-refinement-inactive-rel" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-inactive-rel"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-inactive-rel" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-inactive-rel"}, "4.0");
  });

  it("snomed-expand-ecl-descendants-inactive-isa" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendants-inactive-isa"}, "5.0");
  });

  it("snomed-expand-ecl-descendants-inactive-isa" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendants-inactive-isa"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-wild-all-language" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-all-language"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-wild-all-language" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-all-language"}, "4.0");
  });

  it("snomed-expand-ecl-description-filter-wild-nl" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-nl"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-wild-nl" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-nl"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-decimal-literal" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal-literal"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-decimal-literal" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal-literal"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-decimal" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-decimal" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-decimal-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-decimal-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal-equals"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-grouped" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-grouped"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-grouped" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-grouped"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-type-mismatch" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-type-mismatch"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-type-mismatch" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-type-mismatch"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-string" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-string" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-string-not-equals" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-string-not-equals" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string-not-equals"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-string-wild" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string-wild"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-string-wild" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string-wild"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-boolean-true" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-boolean-true"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-boolean-true" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-boolean-true"}, "4.0");
  });

  it("snomed-expand-ecl-concrete-boolean-false" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-boolean-false"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-boolean-false" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-boolean-false"}, "4.0");
  });

  it("snomed-validate-ecl-concrete-code-in" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-concrete-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-concrete-code-in" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-concrete-code-in"}, "4.0");
  });

  it("snomed-validate-ecl-concrete-code-out" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-concrete-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-concrete-code-out" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-concrete-code-out"}, "4.0");
  });

  it("snomed-expand-ecl-memberOf-simple-map" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-simple-map"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-simple-map" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-simple-map"}, "4.0");
  });

  it("snomed-expand-ecl-memberOf-extended-map" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-extended-map"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-extended-map" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-extended-map"}, "4.0");
  });

  it("snomed-expand-ecl-member-filter-map-target" + 'R5', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-map-target"}, "5.0");
  });

  it("snomed-expand-ecl-member-filter-map-target" + 'R4', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-map-target"}, "4.0");
  });

});

describe('batch', () => {
  // Test Batch Validation

  it("batch-validate" + 'R5', async () => {
    await runTest({"suite":"batch","test":"batch-validate"}, "5.0");
  });

  it("batch-validate" + 'R4', async () => {
    await runTest({"suite":"batch","test":"batch-validate"}, "4.0");
  });

  it("batch-validate-bad" + 'R5', async () => {
    await runTest({"suite":"batch","test":"batch-validate-bad"}, "5.0");
  });

  it("batch-validate-bad" + 'R4', async () => {
    await runTest({"suite":"batch","test":"batch-validate-bad"}, "4.0");
  });

  it("cs-batch-validate" + 'R5', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate"}, "5.0");
  });

  it("cs-batch-validate" + 'R4', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate"}, "4.0");
  });

  it("cs-batch-validate-bad" + 'R5', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate-bad"}, "5.0");
  });

  it("cs-batch-validate-bad" + 'R4', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate-bad"}, "4.0");
  });

  it("cs-batch-validate-codings" + 'R5', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate-codings"}, "5.0");
  });

  it("cs-batch-validate-codings" + 'R4', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate-codings"}, "4.0");
  });

});

describe('omop', () => {
  // Tests for OMOP implementations. Note that some servers only do OMOP (and some don't). The tests are based on a stable subset of OMOP maintained by Davera Gabriel

  it("omop-basic-validation-code-good" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good"}, "5.0");
  });

  it("omop-basic-validation-code-good" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good"}, "4.0");
  });

  it("omop-basic-validation-coding-good" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-good"}, "5.0");
  });

  it("omop-basic-validation-coding-good" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-good"}, "4.0");
  });

  it("omop-basic-validation-codeableconcept-good" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-good"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-good" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-good"}, "4.0");
  });

  it("omop-basic-validation-code-bad" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad"}, "5.0");
  });

  it("omop-basic-validation-code-bad" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad"}, "4.0");
  });

  it("omop-basic-validation-coding-bad" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad"}, "5.0");
  });

  it("omop-basic-validation-coding-bad" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad"}, "4.0");
  });

  it("omop-basic-validation-codeableconcept-bad" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-bad" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad"}, "4.0");
  });

  it("omop-basic-validation-code-bad-display" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-display"}, "5.0");
  });

  it("omop-basic-validation-code-bad-display" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-display"}, "4.0");
  });

  it("omop-basic-validation-coding-bad-display" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-display"}, "5.0");
  });

  it("omop-basic-validation-coding-bad-display" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-display"}, "4.0");
  });

  it("omop-basic-validation-codeableconcept-bad-display" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-display"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-bad-display" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-display"}, "4.0");
  });

  it("omop-basic-validation-code-bad-version" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-version"}, "5.0");
  });

  it("omop-basic-validation-code-bad-version" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-version"}, "4.0");
  });

  it("omop-basic-validation-coding-bad-version" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-version"}, "5.0");
  });

  it("omop-basic-validation-coding-bad-version" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-version"}, "4.0");
  });

  it("omop-basic-validation-codeableconcept-bad-version" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-version"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-bad-version" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-version"}, "4.0");
  });

  it("omop-basic-validation-code-good-vs" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good-vs"}, "5.0");
  });

  it("omop-basic-validation-code-good-vs" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good-vs"}, "4.0");
  });

  it("omop-basic-validation-coding-good-vs" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-good-vs"}, "5.0");
  });

  it("omop-basic-validation-coding-good-vs" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-good-vs"}, "4.0");
  });

  it("omop-basic-validation-codeableconcept-good-vs" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-good-vs"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-good-vs" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-good-vs"}, "4.0");
  });

  it("omop-basic-validation-code-bad-vs" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-vs"}, "5.0");
  });

  it("omop-basic-validation-code-bad-vs" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-vs"}, "4.0");
  });

  it("omop-basic-validation-coding-bad-vs" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-vs"}, "5.0");
  });

  it("omop-basic-validation-coding-bad-vs" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-vs"}, "4.0");
  });

  it("omop-basic-validation-codeableconcept-bad-vs" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-vs"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-bad-vs" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-vs"}, "4.0");
  });

  it("omop-lookup-code" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code"}, "5.0");
  });

  it("omop-lookup-code" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code"}, "4.0");
  });

  it("omop-lookup-code2" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code2"}, "5.0");
  });

  it("omop-lookup-code2" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code2"}, "4.0");
  });

  it("omop-lookup-code3" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code3"}, "5.0");
  });

  it("omop-lookup-code3" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code3"}, "4.0");
  });

  it("omop-basic-validation-code-good-vs-url" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good-vs-url"}, "5.0");
  });

  it("omop-basic-validation-code-good-vs-url" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good-vs-url"}, "4.0");
  });

  it("omop-basic-validation-code-bad-vs-url" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-vs-url"}, "5.0");
  });

  it("omop-basic-validation-code-bad-vs-url" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-vs-url"}, "4.0");
  });

  it("omop-expand-explicit" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-expand-explicit"}, "5.0");
  });

  it("omop-expand-explicit" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-expand-explicit"}, "4.0");
  });

  it("omop-expand-property" + 'R5', async () => {
    await runTest({"suite":"omop","test":"omop-expand-property"}, "5.0");
  });

  it("omop-expand-property" + 'R4', async () => {
    await runTest({"suite":"omop","test":"omop-expand-property"}, "4.0");
  });

  it("translate-loinc-implicit" + 'R5', async () => {
    await runTest({"suite":"omop","test":"translate-loinc-implicit"}, "5.0");
  });

  it("translate-loinc-implicit" + 'R4', async () => {
    await runTest({"suite":"omop","test":"translate-loinc-implicit"}, "4.0");
  });

  it("translate-loinc-implicit-bad" + 'R5', async () => {
    await runTest({"suite":"omop","test":"translate-loinc-implicit-bad"}, "5.0");
  });

  it("translate-loinc-implicit-bad" + 'R4', async () => {
    await runTest({"suite":"omop","test":"translate-loinc-implicit-bad"}, "4.0");
  });

});

describe('UCUM', () => {
  // UCUM Test Cases

  it("lookup" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"lookup"}, "5.0");
  });

  it("lookup" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"lookup"}, "4.0");
  });

  it("lookup-with-annotation" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"lookup-with-annotation"}, "5.0");
  });

  it("lookup-with-annotation" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"lookup-with-annotation"}, "4.0");
  });

  it("expand-ucum-all-4" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-all-4"}, "4.0");
  });

  it("expand-ucum-all-5" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-all-5"}, "5.0");
  });

  it("expand-ucum-canonical" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-canonical"}, "5.0");
  });

  it("expand-ucum-canonical" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-canonical"}, "4.0");
  });

  it("expand-ucum-property" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-property"}, "5.0");
  });

  it("expand-ucum-property" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-property"}, "4.0");
  });

  it("validate-ucum-canonical-good" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-canonical-good"}, "5.0");
  });

  it("validate-ucum-canonical-good" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-canonical-good"}, "4.0");
  });

  it("validate-ucum-canonical-bad" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-canonical-bad"}, "5.0");
  });

  it("validate-ucum-canonical-bad" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-canonical-bad"}, "4.0");
  });

  it("validate-all-canonical-good" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"validate-all-canonical-good"}, "5.0");
  });

  it("validate-all-canonical-good" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"validate-all-canonical-good"}, "4.0");
  });

  it("validate-ucum-all-bad" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-all-bad"}, "5.0");
  });

  it("validate-ucum-all-bad" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-all-bad"}, "4.0");
  });

  it("ucum-subsumes-equivalent" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-equivalent"}, "5.0");
  });

  it("ucum-subsumes-equivalent" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-equivalent"}, "4.0");
  });

  it("ucum-subsumes-canonical" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-canonical"}, "5.0");
  });

  it("ucum-subsumes-canonical" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-canonical"}, "4.0");
  });

  it("ucum-subsumes-unrelated" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-unrelated"}, "5.0");
  });

  it("ucum-subsumes-unrelated" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-unrelated"}, "4.0");
  });

  it("ucum-subsumes-scaled" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-scaled"}, "5.0");
  });

  it("ucum-subsumes-scaled" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-scaled"}, "4.0");
  });

  it("ucum-subsumes-invalid-code" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-invalid-code"}, "5.0");
  });

  it("ucum-subsumes-invalid-code" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-invalid-code"}, "4.0");
  });

  it("ucum-subsumes-annotation" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-annotation"}, "5.0");
  });

  it("ucum-subsumes-annotation" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-annotation"}, "4.0");
  });

  it("ucum-subsumes-derived" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-derived"}, "5.0");
  });

  it("ucum-subsumes-derived" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-derived"}, "4.0");
  });

  it("ucum-subsumes-offset" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-offset"}, "5.0");
  });

  it("ucum-subsumes-offset" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-offset"}, "4.0");
  });

  it("ucum-subsumes-same-canonical" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-same-canonical"}, "5.0");
  });

  it("ucum-subsumes-same-canonical" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-same-canonical"}, "4.0");
  });

  it("ucum-subsumes-both-scaled" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-both-scaled"}, "5.0");
  });

  it("ucum-subsumes-both-scaled" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-both-scaled"}, "4.0");
  });

  it("ucum-subsumes-dimensionless" + 'R5', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-dimensionless"}, "5.0");
  });

  it("ucum-subsumes-dimensionless" + 'R4', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-dimensionless"}, "4.0");
  });

});

describe('mimetypes', () => {
  // Tests for the mime types code system (BCP 13). Type and subtype have no hierarchy, but parameters narrow a media type, and the base filter selects by type or type/subtype

  it("mimetype-subsumes-equivalent" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-equivalent"}, "5.0");
  });

  it("mimetype-subsumes-equivalent" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-equivalent"}, "4.0");
  });

  it("mimetype-subsumes-unrelated" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unrelated"}, "5.0");
  });

  it("mimetype-subsumes-unrelated" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unrelated"}, "4.0");
  });

  it("mimetype-subsumes-suffix" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-suffix"}, "5.0");
  });

  it("mimetype-subsumes-suffix" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-suffix"}, "4.0");
  });

  it("mimetype-subsumes-parameter" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter"}, "5.0");
  });

  it("mimetype-subsumes-parameter" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter"}, "4.0");
  });

  it("mimetype-subsumes-parameter-reverse" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-reverse"}, "5.0");
  });

  it("mimetype-subsumes-parameter-reverse" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-reverse"}, "4.0");
  });

  it("mimetype-subsumes-parameter-siblings" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-siblings"}, "5.0");
  });

  it("mimetype-subsumes-parameter-siblings" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-siblings"}, "4.0");
  });

  it("mimetype-subsumes-parameter-added" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-added"}, "5.0");
  });

  it("mimetype-subsumes-parameter-added" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-added"}, "4.0");
  });

  it("mimetype-subsumes-parameter-disjoint" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-disjoint"}, "5.0");
  });

  it("mimetype-subsumes-parameter-disjoint" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-disjoint"}, "4.0");
  });

  it("mimetype-subsumes-default-explicit" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-explicit"}, "5.0");
  });

  it("mimetype-subsumes-default-explicit" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-explicit"}, "4.0");
  });

  it("mimetype-subsumes-default-contradicted" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-contradicted"}, "5.0");
  });

  it("mimetype-subsumes-default-contradicted" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-contradicted"}, "4.0");
  });

  it("mimetype-subsumes-default-format" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-format"}, "5.0");
  });

  it("mimetype-subsumes-default-format" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-format"}, "4.0");
  });

  it("mimetype-subsumes-charset-unknown-default" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-charset-unknown-default"}, "5.0");
  });

  it("mimetype-subsumes-charset-unknown-default" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-charset-unknown-default"}, "4.0");
  });

  it("mimetype-subsumes-case" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-case"}, "5.0");
  });

  it("mimetype-subsumes-case" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-case"}, "4.0");
  });

  it("mimetype-enumerated-case" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-enumerated-case"}, "5.0");
  });

  it("mimetype-enumerated-case" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-enumerated-case"}, "4.0");
  });

  it("mimetype-subsumes-unknown-parameter" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter"}, "5.0");
  });

  it("mimetype-subsumes-unknown-parameter" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter"}, "4.0");
  });

  it("mimetype-subsumes-unknown-parameter-value" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter-value"}, "5.0");
  });

  it("mimetype-subsumes-unknown-parameter-value" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter-value"}, "4.0");
  });

  it("mimetype-subsumes-unknown-parameter-shared" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter-shared"}, "5.0");
  });

  it("mimetype-subsumes-unknown-parameter-shared" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter-shared"}, "4.0");
  });

  it("mimetype-subsumes-invalid-code" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-invalid-code"}, "5.0");
  });

  it("mimetype-subsumes-invalid-code" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-invalid-code"}, "4.0");
  });

  it("mimetype-filter-base-type-in" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-in"}, "5.0");
  });

  it("mimetype-filter-base-type-in" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-in"}, "4.0");
  });

  it("mimetype-filter-base-type-params" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-params"}, "5.0");
  });

  it("mimetype-filter-base-type-params" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-params"}, "4.0");
  });

  it("mimetype-filter-base-type-other-subtype" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-other-subtype"}, "5.0");
  });

  it("mimetype-filter-base-type-other-subtype" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-other-subtype"}, "4.0");
  });

  it("mimetype-filter-base-type-out" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-out"}, "5.0");
  });

  it("mimetype-filter-base-type-out" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-out"}, "4.0");
  });

  it("mimetype-filter-base-subtype-in" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-in"}, "5.0");
  });

  it("mimetype-filter-base-subtype-in" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-in"}, "4.0");
  });

  it("mimetype-filter-base-subtype-params" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-params"}, "5.0");
  });

  it("mimetype-filter-base-subtype-params" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-params"}, "4.0");
  });

  it("mimetype-filter-base-subtype-out" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-out"}, "5.0");
  });

  it("mimetype-filter-base-subtype-out" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-out"}, "4.0");
  });

  it("mimetype-filter-registered-in" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-in"}, "5.0");
  });

  it("mimetype-filter-registered-in" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-in"}, "4.0");
  });

  it("mimetype-filter-registered-params" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-params"}, "5.0");
  });

  it("mimetype-filter-registered-params" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-params"}, "4.0");
  });

  it("mimetype-filter-registered-out" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-out"}, "5.0");
  });

  it("mimetype-filter-registered-out" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-out"}, "4.0");
  });

  it("mimetype-filter-unregistered-in" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-in"}, "5.0");
  });

  it("mimetype-filter-unregistered-in" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-in"}, "4.0");
  });

  it("mimetype-filter-unregistered-out" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-out"}, "5.0");
  });

  it("mimetype-filter-unregistered-out" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-out"}, "4.0");
  });

  it("mimetype-filter-registered-params-out" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-params-out"}, "5.0");
  });

  it("mimetype-filter-registered-params-out" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-params-out"}, "4.0");
  });

  it("mimetype-filter-unregistered-params-in" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-params-in"}, "5.0");
  });

  it("mimetype-filter-unregistered-params-in" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-params-in"}, "4.0");
  });

  it("mimetype-filter-unregistered-params-out" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-params-out"}, "5.0");
  });

  it("mimetype-filter-unregistered-params-out" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-params-out"}, "4.0");
  });

  it("mimetype-expand-enumerated" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-enumerated"}, "5.0");
  });

  it("mimetype-expand-enumerated" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-enumerated"}, "4.0");
  });

  it("mimetype-expand-all" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-all"}, "5.0");
  });

  it("mimetype-expand-all" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-all"}, "4.0");
  });

  it("mimetype-expand-base" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-base"}, "5.0");
  });

  it("mimetype-expand-base" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-base"}, "4.0");
  });

  it("mimetype-expand-unregistered" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-unregistered"}, "5.0");
  });

  it("mimetype-expand-unregistered" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-unregistered"}, "4.0");
  });

  it("mimetype-expand-registered-narrow" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-narrow"}, "5.0");
  });

  it("mimetype-expand-registered-narrow" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-narrow"}, "4.0");
  });

  it("mimetype-expand-registered-too-costly" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-too-costly"}, "5.0");
  });

  it("mimetype-expand-registered-too-costly" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-too-costly"}, "4.0");
  });

  it("mimetype-expand-registered-paged" + 'R5', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-paged"}, "5.0");
  });

  it("mimetype-expand-registered-paged" + 'R4', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-paged"}, "4.0");
  });

});

describe('compare', () => {
  // Tests for candidate new 'related' operation

  it("related-all" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-all"}, "5.0");
  });

  it("related-all" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-all"}, "4.0");
  });

  it("related-active" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-active"}, "5.0");
  });

  it("related-active" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-active"}, "4.0");
  });

  it("related-inactive" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-inactive"}, "5.0");
  });

  it("related-inactive" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-inactive"}, "4.0");
  });

  it("related-enumerated" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-enumerated"}, "5.0");
  });

  it("related-enumerated" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-enumerated"}, "4.0");
  });

  it("related-is-a" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-is-a"}, "5.0");
  });

  it("related-is-a" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-is-a"}, "4.0");
  });

  it("related-regex-1" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-regex-1"}, "5.0");
  });

  it("related-regex-1" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-regex-1"}, "4.0");
  });

  it("related-regex-2" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-regex-2"}, "5.0");
  });

  it("related-regex-2" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-regex-2"}, "4.0");
  });

  it("related-lists" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-lists"}, "5.0");
  });

  it("related-lists" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-lists"}, "4.0");
  });

  it("related-lists-more" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-lists-more"}, "5.0");
  });

  it("related-lists-more" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-lists-more"}, "4.0");
  });

  it("related-lists-less" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-lists-less"}, "5.0");
  });

  it("related-lists-less" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-lists-less"}, "4.0");
  });

  it("related-lists-over" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-lists-over"}, "5.0");
  });

  it("related-lists-over" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-lists-over"}, "4.0");
  });

  it("related-lists-disj" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-lists-disj"}, "5.0");
  });

  it("related-lists-disj" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-lists-disj"}, "4.0");
  });

  it("related-systems" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-systems"}, "5.0");
  });

  it("related-systems" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-systems"}, "4.0");
  });

  it("related-systems" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-systems"}, "5.0");
  });

  it("related-systems" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-systems"}, "4.0");
  });

  it("related-systems-less" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-systems-less"}, "5.0");
  });

  it("related-systems-less" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-systems-less"}, "4.0");
  });

  it("related-systems-more" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-systems-more"}, "5.0");
  });

  it("related-systems-more" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-systems-more"}, "4.0");
  });

  it("related-system-disj" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-system-disj"}, "5.0");
  });

  it("related-system-disj" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-system-disj"}, "4.0");
  });

  it("related-system-over" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-system-over"}, "5.0");
  });

  it("related-system-over" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-system-over"}, "4.0");
  });

  it("related-filters-1" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-filters-1"}, "5.0");
  });

  it("related-filters-1" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-filters-1"}, "4.0");
  });

  it("related-filters-2" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-filters-2"}, "5.0");
  });

  it("related-filters-2" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-filters-2"}, "4.0");
  });

  it("related-filters-3" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-filters-3"}, "5.0");
  });

  it("related-filters-3" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-filters-3"}, "4.0");
  });

  it("related-mixed-1" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1"}, "5.0");
  });

  it("related-mixed-1" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1"}, "4.0");
  });

  it("related-mixed-1-less" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-less"}, "5.0");
  });

  it("related-mixed-1-less" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-less"}, "4.0");
  });

  it("related-mixed-1-more" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-more"}, "5.0");
  });

  it("related-mixed-1-more" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-more"}, "4.0");
  });

  it("related-mixed-1-disj" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-disj"}, "5.0");
  });

  it("related-mixed-1-disj" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-disj"}, "4.0");
  });

  it("related-mixed-1-over" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-over"}, "5.0");
  });

  it("related-mixed-1-over" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-over"}, "4.0");
  });

  it("related-filters-less" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-filters-less"}, "5.0");
  });

  it("related-filters-less" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-filters-less"}, "4.0");
  });

  it("related-filters-more" + 'R5', async () => {
    await runTest({"suite":"compare","test":"related-filters-more"}, "5.0");
  });

  it("related-filters-more" + 'R4', async () => {
    await runTest({"suite":"compare","test":"related-filters-more"}, "4.0");
  });

});

describe('bugs', () => {
  // A series of tests that deal with discovered bugs in FHIRsmith. These tests are specific to FHIRsmith - internal QA

  it("country-codes" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"country-codes"}, "5.0");
  });

  it("country-codes" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"country-codes"}, "4.0");
  });

  it("no-system" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"no-system"}, "5.0");
  });

  it("no-system" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"no-system"}, "4.0");
  });

  it("sct-parse" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"sct-parse"}, "5.0");
  });

  it("sct-parse" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"sct-parse"}, "4.0");
  });

  it("sct-parse-pc" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"sct-parse-pc"}, "5.0");
  });

  it("sct-parse-pc" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"sct-parse-pc"}, "4.0");
  });

  it("lang-case" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"lang-case"}, "5.0");
  });

  it("lang-case" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"lang-case"}, "4.0");
  });

  it("lang-case2" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"lang-case2"}, "5.0");
  });

  it("lang-case2" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"lang-case2"}, "4.0");
  });

  it("provenance" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"provenance"}, "5.0");
  });

  it("provenance" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"provenance"}, "4.0");
  });

  it("country-code" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"country-code"}, "5.0");
  });

  it("country-code" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"country-code"}, "4.0");
  });

  it("sct-msg-4" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"sct-msg-4"}, "4.0");
  });

  it("sct-msg-5" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"sct-msg-5"}, "5.0");
  });

  it("sct-display-1" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"sct-display-1"}, "5.0");
  });

  it("sct-display-1" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"sct-display-1"}, "4.0");
  });

  it("sct-display-2" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"sct-display-2"}, "5.0");
  });

  it("sct-display-2" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"sct-display-2"}, "4.0");
  });

  it("x12-bad" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"x12-bad"}, "5.0");
  });

  it("x12-bad" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"x12-bad"}, "4.0");
  });

  it("3166-a" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"3166-a"}, "5.0");
  });

  it("3166-a" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"3166-a"}, "4.0");
  });

  it("3166-b" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"3166-b"}, "5.0");
  });

  it("3166-b" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"3166-b"}, "4.0");
  });

  it("3166-c" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"3166-c"}, "5.0");
  });

  it("3166-c" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"3166-c"}, "4.0");
  });

  it("3166-d" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"3166-d"}, "5.0");
  });

  it("3166-d" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"3166-d"}, "4.0");
  });

  it("exclude-limit" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"exclude-limit"}, "5.0");
  });

  it("exclude-limit" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"exclude-limit"}, "4.0");
  });

  it("import-limit" + 'R5', async () => {
    await runTest({"suite":"bugs","test":"import-limit"}, "5.0");
  });

  it("import-limit" + 'R4', async () => {
    await runTest({"suite":"bugs","test":"import-limit"}, "4.0");
  });

});

describe('permutations', () => {
  // A set of permutations generated by Claude with the goal of increasing test coverage.

  it("bad-cc1-all-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-all-request"}, "5.0");
  });

  it("bad-cc1-all-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-all-request"}, "4.0");
  });

  it("bad-cc1-enumerated-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-enumerated-request"}, "5.0");
  });

  it("bad-cc1-enumerated-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-enumerated-request"}, "4.0");
  });

  it("bad-cc1-exclude-filter-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-filter-request"}, "5.0");
  });

  it("bad-cc1-exclude-filter-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-filter-request"}, "4.0");
  });

  it("bad-cc1-exclude-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-import-request"}, "5.0");
  });

  it("bad-cc1-exclude-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-import-request"}, "4.0");
  });

  it("bad-cc1-exclude-list-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-list-request"}, "5.0");
  });

  it("bad-cc1-exclude-list-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-list-request"}, "4.0");
  });

  it("bad-cc1-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-import-request"}, "5.0");
  });

  it("bad-cc1-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-import-request"}, "4.0");
  });

  it("bad-cc1-isa-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-isa-request"}, "5.0");
  });

  it("bad-cc1-isa-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-isa-request"}, "4.0");
  });

  it("bad-cc2-all-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-all-request"}, "5.0");
  });

  it("bad-cc2-all-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-all-request"}, "4.0");
  });

  it("bad-cc2-enumerated-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-enumerated-request"}, "5.0");
  });

  it("bad-cc2-enumerated-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-enumerated-request"}, "4.0");
  });

  it("bad-cc2-exclude-filter-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-filter-request"}, "5.0");
  });

  it("bad-cc2-exclude-filter-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-filter-request"}, "4.0");
  });

  it("bad-cc2-exclude-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-import-request"}, "5.0");
  });

  it("bad-cc2-exclude-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-import-request"}, "4.0");
  });

  it("bad-cc2-exclude-list-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-list-request"}, "5.0");
  });

  it("bad-cc2-exclude-list-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-list-request"}, "4.0");
  });

  it("bad-cc2-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-import-request"}, "5.0");
  });

  it("bad-cc2-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-import-request"}, "4.0");
  });

  it("bad-cc2-isa-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-isa-request"}, "5.0");
  });

  it("bad-cc2-isa-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-isa-request"}, "4.0");
  });

  it("bad-coding-all-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-all-request"}, "5.0");
  });

  it("bad-coding-all-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-all-request"}, "4.0");
  });

  it("bad-coding-enumerated-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-enumerated-request"}, "5.0");
  });

  it("bad-coding-enumerated-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-enumerated-request"}, "4.0");
  });

  it("bad-coding-exclude-filter-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-filter-request"}, "5.0");
  });

  it("bad-coding-exclude-filter-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-filter-request"}, "4.0");
  });

  it("bad-coding-exclude-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-import-request"}, "5.0");
  });

  it("bad-coding-exclude-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-import-request"}, "4.0");
  });

  it("bad-coding-exclude-list-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-list-request"}, "5.0");
  });

  it("bad-coding-exclude-list-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-list-request"}, "4.0");
  });

  it("bad-coding-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-import-request"}, "5.0");
  });

  it("bad-coding-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-import-request"}, "4.0");
  });

  it("bad-coding-isa-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-isa-request"}, "5.0");
  });

  it("bad-coding-isa-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-isa-request"}, "4.0");
  });

  it("bad-scd-all-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-all-request"}, "5.0");
  });

  it("bad-scd-all-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-all-request"}, "4.0");
  });

  it("bad-scd-enumerated-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-enumerated-request"}, "5.0");
  });

  it("bad-scd-enumerated-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-enumerated-request"}, "4.0");
  });

  it("bad-scd-exclude-filter-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-filter-request"}, "5.0");
  });

  it("bad-scd-exclude-filter-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-filter-request"}, "4.0");
  });

  it("bad-scd-exclude-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-import-request"}, "5.0");
  });

  it("bad-scd-exclude-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-import-request"}, "4.0");
  });

  it("bad-scd-exclude-list-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-list-request"}, "5.0");
  });

  it("bad-scd-exclude-list-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-list-request"}, "4.0");
  });

  it("bad-scd-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-import-request"}, "5.0");
  });

  it("bad-scd-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-import-request"}, "4.0");
  });

  it("bad-scd-isa-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-isa-request"}, "5.0");
  });

  it("bad-scd-isa-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-isa-request"}, "4.0");
  });

  it("good-cc1-all-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-all-request"}, "5.0");
  });

  it("good-cc1-all-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-all-request"}, "4.0");
  });

  it("good-cc1-enumerated-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-enumerated-request"}, "5.0");
  });

  it("good-cc1-enumerated-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-enumerated-request"}, "4.0");
  });

  it("good-cc1-exclude-filter-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-filter-request"}, "5.0");
  });

  it("good-cc1-exclude-filter-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-filter-request"}, "4.0");
  });

  it("good-cc1-exclude-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-import-request"}, "5.0");
  });

  it("good-cc1-exclude-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-import-request"}, "4.0");
  });

  it("good-cc1-exclude-list-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-list-request"}, "5.0");
  });

  it("good-cc1-exclude-list-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-list-request"}, "4.0");
  });

  it("good-cc1-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-import-request"}, "5.0");
  });

  it("good-cc1-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-import-request"}, "4.0");
  });

  it("good-cc1-isa-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-isa-request"}, "5.0");
  });

  it("good-cc1-isa-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-isa-request"}, "4.0");
  });

  it("good-cc2-all-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-all-request"}, "5.0");
  });

  it("good-cc2-all-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-all-request"}, "4.0");
  });

  it("good-cc2-enumerated-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-enumerated-request"}, "5.0");
  });

  it("good-cc2-enumerated-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-enumerated-request"}, "4.0");
  });

  it("good-cc2-exclude-filter-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-filter-request"}, "5.0");
  });

  it("good-cc2-exclude-filter-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-filter-request"}, "4.0");
  });

  it("good-cc2-exclude-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-import-request"}, "5.0");
  });

  it("good-cc2-exclude-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-import-request"}, "4.0");
  });

  it("good-cc2-exclude-list-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-list-request"}, "5.0");
  });

  it("good-cc2-exclude-list-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-list-request"}, "4.0");
  });

  it("good-cc2-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-import-request"}, "5.0");
  });

  it("good-cc2-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-import-request"}, "4.0");
  });

  it("good-cc2-isa-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-isa-request"}, "5.0");
  });

  it("good-cc2-isa-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-isa-request"}, "4.0");
  });

  it("good-coding-all-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-coding-all-request"}, "5.0");
  });

  it("good-coding-all-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-coding-all-request"}, "4.0");
  });

  it("good-coding-enumerated-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-coding-enumerated-request"}, "5.0");
  });

  it("good-coding-enumerated-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-coding-enumerated-request"}, "4.0");
  });

  it("good-coding-exclude-filter-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-filter-request"}, "5.0");
  });

  it("good-coding-exclude-filter-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-filter-request"}, "4.0");
  });

  it("good-coding-exclude-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-import-request"}, "5.0");
  });

  it("good-coding-exclude-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-import-request"}, "4.0");
  });

  it("good-coding-exclude-list-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-list-request"}, "5.0");
  });

  it("good-coding-exclude-list-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-list-request"}, "4.0");
  });

  it("good-coding-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-coding-import-request"}, "5.0");
  });

  it("good-coding-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-coding-import-request"}, "4.0");
  });

  it("good-coding-isa-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-coding-isa-request"}, "5.0");
  });

  it("good-coding-isa-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-coding-isa-request"}, "4.0");
  });

  it("good-scd-all-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-scd-all-request"}, "5.0");
  });

  it("good-scd-all-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-scd-all-request"}, "4.0");
  });

  it("good-scd-enumerated-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-scd-enumerated-request"}, "5.0");
  });

  it("good-scd-enumerated-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-scd-enumerated-request"}, "4.0");
  });

  it("good-scd-exclude-filter-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-filter-request"}, "5.0");
  });

  it("good-scd-exclude-filter-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-filter-request"}, "4.0");
  });

  it("good-scd-exclude-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-import-request"}, "5.0");
  });

  it("good-scd-exclude-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-import-request"}, "4.0");
  });

  it("good-scd-exclude-list-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-list-request"}, "5.0");
  });

  it("good-scd-exclude-list-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-list-request"}, "4.0");
  });

  it("good-scd-import-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-scd-import-request"}, "5.0");
  });

  it("good-scd-import-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-scd-import-request"}, "4.0");
  });

  it("good-scd-isa-request" + 'R5', async () => {
    await runTest({"suite":"permutations","test":"good-scd-isa-request"}, "5.0");
  });

  it("good-scd-isa-request" + 'R4', async () => {
    await runTest({"suite":"permutations","test":"good-scd-isa-request"}, "4.0");
  });

});

describe('icd-11', () => {
  // ICD-11 Test Cases. See tests/icd-11/doco.txt for what these assert and why several of them are expected to fail against the current ICD-API.

  it("term-caps" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"term-caps"}, "5.0");
  });

  it("term-caps" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"term-caps"}, "4.0");
  });

  it("lookup-mms-code" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-code"}, "5.0");
  });

  it("lookup-mms-code" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-code"}, "4.0");
  });

  it("lookup-mms-uri" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-uri"}, "5.0");
  });

  it("lookup-mms-uri" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-uri"}, "4.0");
  });

  it("lookup-mms-id" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-id"}, "5.0");
  });

  it("lookup-mms-id" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-id"}, "4.0");
  });

  it("lookup-mms-grouper" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-grouper"}, "5.0");
  });

  it("lookup-mms-grouper" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-grouper"}, "4.0");
  });

  it("lookup-mms-no-code" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-no-code"}, "5.0");
  });

  it("lookup-mms-no-code" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-no-code"}, "4.0");
  });

  it("lookup-mms-residual" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-residual"}, "5.0");
  });

  it("lookup-mms-residual" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-residual"}, "4.0");
  });

  it("lookup-mms-fr" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-fr"}, "5.0");
  });

  it("lookup-mms-fr" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-fr"}, "4.0");
  });

  it("lookup-icf-code" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-code"}, "5.0");
  });

  it("lookup-icf-code" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-code"}, "4.0");
  });

  it("lookup-foundation" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation"}, "5.0");
  });

  it("lookup-foundation" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation"}, "4.0");
  });

  it("lookup-bad-code" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-code"}, "5.0");
  });

  it("lookup-bad-code" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-code"}, "4.0");
  });

  it("lookup-bad-system" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-system"}, "5.0");
  });

  it("lookup-bad-system" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-system"}, "4.0");
  });

  it("lookup-bad-version" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-version"}, "5.0");
  });

  it("lookup-bad-version" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-version"}, "4.0");
  });

  it("lookup-foundation-bare" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-bare"}, "5.0");
  });

  it("lookup-foundation-bare" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-bare"}, "4.0");
  });

  it("lookup-foundation-residual" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-residual"}, "5.0");
  });

  it("lookup-foundation-residual" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-residual"}, "4.0");
  });

  it("lookup-bad-language" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-language"}, "5.0");
  });

  it("lookup-bad-language" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-language"}, "4.0");
  });

  it("lookup-mms-zxx" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-zxx"}, "5.0");
  });

  it("lookup-mms-zxx" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-zxx"}, "4.0");
  });

  it("lookup-pc-simple" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-simple"}, "5.0");
  });

  it("lookup-pc-simple" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-simple"}, "4.0");
  });

  it("lookup-pc-breast" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-breast"}, "5.0");
  });

  it("lookup-pc-breast" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-breast"}, "4.0");
  });

  it("lookup-pc-breast-no-metadata" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-breast-no-metadata"}, "5.0");
  });

  it("lookup-pc-breast-no-metadata" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-breast-no-metadata"}, "4.0");
  });

  it("lookup-pc-uri-form" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-uri-form"}, "5.0");
  });

  it("lookup-pc-uri-form" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-uri-form"}, "4.0");
  });

  it("lookup-pc-id-form" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-id-form"}, "5.0");
  });

  it("lookup-pc-id-form" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-id-form"}, "4.0");
  });

  it("lookup-pc-residual-id" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-residual-id"}, "5.0");
  });

  it("lookup-pc-residual-id" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-residual-id"}, "4.0");
  });

  it("lookup-pc-cluster" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster"}, "5.0");
  });

  it("lookup-pc-cluster" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster"}, "4.0");
  });

  it("lookup-pc-cluster-properties" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster-properties"}, "5.0");
  });

  it("lookup-pc-cluster-properties" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster-properties"}, "4.0");
  });

  it("lookup-pc-cluster-medication" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster-medication"}, "5.0");
  });

  it("lookup-pc-cluster-medication" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster-medication"}, "4.0");
  });

  it("lookup-pc-injury-fall" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-injury-fall"}, "5.0");
  });

  it("lookup-pc-injury-fall" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-injury-fall"}, "4.0");
  });

  it("lookup-pc-injury-fall-no-metadata" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-injury-fall-no-metadata"}, "5.0");
  });

  it("lookup-pc-injury-fall-no-metadata" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-injury-fall-no-metadata"}, "4.0");
  });

  it("lookup-pc-retinopathy" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-retinopathy"}, "5.0");
  });

  it("lookup-pc-retinopathy" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-retinopathy"}, "4.0");
  });

  it("lookup-pc-pneumonia-cluster" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-pneumonia-cluster"}, "5.0");
  });

  it("lookup-pc-pneumonia-cluster" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-pneumonia-cluster"}, "4.0");
  });

  it("lookup-pc-pneumonia-cluster-no-metadata" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-pneumonia-cluster-no-metadata"}, "5.0");
  });

  it("lookup-pc-pneumonia-cluster-no-metadata" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-pneumonia-cluster-no-metadata"}, "4.0");
  });

  it("lookup-pc-repeated-value" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-repeated-value"}, "5.0");
  });

  it("lookup-pc-repeated-value" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-repeated-value"}, "4.0");
  });

  it("lookup-pc-nondisjoint" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-nondisjoint"}, "5.0");
  });

  it("lookup-pc-nondisjoint" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-nondisjoint"}, "4.0");
  });

  it("lookup-pc-invalid-axis" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-invalid-axis"}, "5.0");
  });

  it("lookup-pc-invalid-axis" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-invalid-axis"}, "4.0");
  });

  it("lookup-pc-other" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-other"}, "5.0");
  });

  it("lookup-pc-other" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-other"}, "4.0");
  });

  it("lookup-icf-pc" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-pc"}, "5.0");
  });

  it("lookup-icf-pc" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-pc"}, "4.0");
  });

  it("lookup-icf-pc-old" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-pc-old"}, "5.0");
  });

  it("lookup-icf-pc-old" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-pc-old"}, "4.0");
  });

  it("cs-validate-good" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-good"}, "5.0");
  });

  it("cs-validate-good" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-good"}, "4.0");
  });

  it("cs-validate-good-display" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-good-display"}, "5.0");
  });

  it("cs-validate-good-display" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-good-display"}, "4.0");
  });

  it("cs-validate-display-case" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-display-case"}, "5.0");
  });

  it("cs-validate-display-case" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-display-case"}, "4.0");
  });

  it("cs-validate-coding-cc-good" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-good"}, "5.0");
  });

  it("cs-validate-coding-cc-good" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-good"}, "4.0");
  });

  it("cs-validate-coding-cc-pc" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-pc"}, "5.0");
  });

  it("cs-validate-coding-cc-pc" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-pc"}, "4.0");
  });

  it("cs-validate-coding-cc-wrong" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-wrong"}, "5.0");
  });

  it("cs-validate-coding-cc-wrong" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-wrong"}, "4.0");
  });

  it("cs-validate-coding-cc-no-short" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-no-short"}, "5.0");
  });

  it("cs-validate-coding-cc-no-short" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-no-short"}, "4.0");
  });

  it("cs-validate-coding-cc-short" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-short"}, "5.0");
  });

  it("cs-validate-coding-cc-short" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-short"}, "4.0");
  });

  it("cs-validate-coding-cc-icf" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-icf"}, "5.0");
  });

  it("cs-validate-coding-cc-icf" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-icf"}, "4.0");
  });

  it("cs-validate-coding-cc-foundation" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-foundation"}, "5.0");
  });

  it("cs-validate-coding-cc-foundation" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-foundation"}, "4.0");
  });

  it("cs-validate-bad-display" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-bad-display"}, "5.0");
  });

  it("cs-validate-bad-display" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-bad-display"}, "4.0");
  });

  it("cs-validate-bad-code" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-bad-code"}, "5.0");
  });

  it("cs-validate-bad-code" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-bad-code"}, "4.0");
  });

  it("cs-validate-case" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-case"}, "5.0");
  });

  it("cs-validate-case" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-case"}, "4.0");
  });

  it("cs-validate-lang" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-lang"}, "5.0");
  });

  it("cs-validate-lang" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-lang"}, "4.0");
  });

  it("cs-validate-pc" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc"}, "5.0");
  });

  it("cs-validate-pc" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc"}, "4.0");
  });

  it("cs-validate-pc-injury-fall" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-injury-fall"}, "5.0");
  });

  it("cs-validate-pc-injury-fall" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-injury-fall"}, "4.0");
  });

  it("cs-validate-pc-retinopathy" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-retinopathy"}, "5.0");
  });

  it("cs-validate-pc-retinopathy" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-retinopathy"}, "4.0");
  });

  it("cs-validate-pc-pneumonia-cluster" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-pneumonia-cluster"}, "5.0");
  });

  it("cs-validate-pc-pneumonia-cluster" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-pneumonia-cluster"}, "4.0");
  });

  it("cs-validate-nf-normal" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-normal"}, "5.0");
  });

  it("cs-validate-nf-normal" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-normal"}, "4.0");
  });

  it("cs-validate-nf-qualifier-order" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-qualifier-order"}, "5.0");
  });

  it("cs-validate-nf-qualifier-order" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-qualifier-order"}, "4.0");
  });

  it("cs-validate-nf-same-axis" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-same-axis"}, "5.0");
  });

  it("cs-validate-nf-same-axis" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-same-axis"}, "4.0");
  });

  it("cs-validate-nf-member-order" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-member-order"}, "5.0");
  });

  it("cs-validate-nf-member-order" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-member-order"}, "4.0");
  });

  it("cs-validate-nf-member-qualifiers" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-member-qualifiers"}, "5.0");
  });

  it("cs-validate-nf-member-qualifiers" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-member-qualifiers"}, "4.0");
  });

  it("cs-validate-nf-binding-a" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-binding-a"}, "5.0");
  });

  it("cs-validate-nf-binding-a" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-binding-a"}, "4.0");
  });

  it("cs-validate-nf-binding-b" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-binding-b"}, "5.0");
  });

  it("cs-validate-nf-binding-b" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-binding-b"}, "4.0");
  });

  it("cs-validate-nf-duplicate-qualifier" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-duplicate-qualifier"}, "5.0");
  });

  it("cs-validate-nf-duplicate-qualifier" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-duplicate-qualifier"}, "4.0");
  });

  it("cs-validate-nf-duplicate-member" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-duplicate-member"}, "5.0");
  });

  it("cs-validate-nf-duplicate-member" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-duplicate-member"}, "4.0");
  });

  it("cs-validate-nf-not-duplicate" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-not-duplicate"}, "5.0");
  });

  it("cs-validate-nf-not-duplicate" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-not-duplicate"}, "4.0");
  });

  it("cs-validate-nf-syntax-kept" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-syntax-kept"}, "5.0");
  });

  it("cs-validate-nf-syntax-kept" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-syntax-kept"}, "4.0");
  });

  it("cs-validate-nf-icf-dot" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-icf-dot"}, "5.0");
  });

  it("cs-validate-nf-icf-dot" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-icf-dot"}, "4.0");
  });

  it("cs-validate-nf-axis-not-multiple" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-axis-not-multiple"}, "5.0");
  });

  it("cs-validate-nf-axis-not-multiple" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-axis-not-multiple"}, "4.0");
  });

  it("cs-validate-pc-required-axis-empty" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-required-axis-empty"}, "5.0");
  });

  it("cs-validate-pc-required-axis-empty" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-required-axis-empty"}, "4.0");
  });

  it("cs-validate-required-axis-empty" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-required-axis-empty"}, "5.0");
  });

  it("cs-validate-required-axis-empty" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-required-axis-empty"}, "4.0");
  });

  it("cs-validate-nf-short-codes" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-short-codes"}, "5.0");
  });

  it("cs-validate-nf-short-codes" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-short-codes"}, "4.0");
  });

  it("cs-validate-uri" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-uri"}, "5.0");
  });

  it("cs-validate-uri" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-uri"}, "4.0");
  });

  it("cs-validate-id" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-id"}, "5.0");
  });

  it("cs-validate-id" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-id"}, "4.0");
  });

  it("expand-pcs" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs"}, "5.0");
  });

  it("expand-pcs" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs"}, "4.0");
  });

  it("expand-pcs-count" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-count"}, "5.0");
  });

  it("expand-pcs-count" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-count"}, "4.0");
  });

  it("expand-pcs-offset" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-offset"}, "5.0");
  });

  it("expand-pcs-offset" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-offset"}, "4.0");
  });

  it("expand-pcs-filter" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-filter"}, "5.0");
  });

  it("expand-pcs-filter" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-filter"}, "4.0");
  });

  it("expand-pcs-filter-code" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-filter-code"}, "5.0");
  });

  it("expand-pcs-filter-code" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-filter-code"}, "4.0");
  });

  it("expand-pcs-fr" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-fr"}, "5.0");
  });

  it("expand-pcs-fr" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-fr"}, "4.0");
  });

  it("expand-bad-url" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-bad-url"}, "5.0");
  });

  it("expand-bad-url" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-bad-url"}, "4.0");
  });

  it("expand-inline-vs" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-inline-vs"}, "5.0");
  });

  it("expand-inline-vs" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-inline-vs"}, "4.0");
  });

  it("expand-adhoc-enum" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum"}, "5.0");
  });

  it("expand-adhoc-enum" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum"}, "4.0");
  });

  it("expand-adhoc-enum-uri" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum-uri"}, "5.0");
  });

  it("expand-adhoc-enum-uri" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum-uri"}, "4.0");
  });

  it("expand-adhoc-enum-id" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum-id"}, "5.0");
  });

  it("expand-adhoc-enum-id" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum-id"}, "4.0");
  });

  it("expand-adhoc-isa" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa"}, "5.0");
  });

  it("expand-adhoc-isa" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa"}, "4.0");
  });

  it("expand-adhoc-isa-uri" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa-uri"}, "5.0");
  });

  it("expand-adhoc-isa-uri" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa-uri"}, "4.0");
  });

  it("expand-adhoc-isa-id" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa-id"}, "5.0");
  });

  it("expand-adhoc-isa-id" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa-id"}, "4.0");
  });

  it("expand-adhoc-bad-code" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-bad-code"}, "5.0");
  });

  it("expand-adhoc-bad-code" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-bad-code"}, "4.0");
  });

  it("expand-pcs-uri-form" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-uri-form"}, "5.0");
  });

  it("expand-pcs-uri-form" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-uri-form"}, "4.0");
  });

  it("expand-pcs-id-form" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-id-form"}, "5.0");
  });

  it("expand-pcs-id-form" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-id-form"}, "4.0");
  });

  it("expand-pcs-code-form" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-code-form"}, "5.0");
  });

  it("expand-pcs-code-form" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-code-form"}, "4.0");
  });

  it("vs-validate-in" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-in"}, "5.0");
  });

  it("vs-validate-in" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-in"}, "4.0");
  });

  it("vs-validate-out" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-out"}, "5.0");
  });

  it("vs-validate-out" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-out"}, "4.0");
  });

  it("vs-validate-adhoc" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc"}, "5.0");
  });

  it("vs-validate-adhoc" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc"}, "4.0");
  });

  it("vs-validate-adhoc-uri" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-uri"}, "5.0");
  });

  it("vs-validate-adhoc-uri" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-uri"}, "4.0");
  });

  it("vs-validate-adhoc-id" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-id"}, "5.0");
  });

  it("vs-validate-adhoc-id" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-id"}, "4.0");
  });

  it("vs-validate-adhoc-out" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-out"}, "5.0");
  });

  it("vs-validate-adhoc-out" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-out"}, "4.0");
  });

  it("vs-validate-coding-cc-good" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-good"}, "5.0");
  });

  it("vs-validate-coding-cc-good" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-good"}, "4.0");
  });

  it("vs-validate-coding-cc-pc" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-pc"}, "5.0");
  });

  it("vs-validate-coding-cc-pc" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-pc"}, "4.0");
  });

  it("vs-validate-coding-cc-wrong" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-wrong"}, "5.0");
  });

  it("vs-validate-coding-cc-wrong" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-wrong"}, "4.0");
  });

  it("vs-validate-coding-cc-no-short" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-no-short"}, "5.0");
  });

  it("vs-validate-coding-cc-no-short" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-no-short"}, "4.0");
  });

  it("vs-validate-coding-cc-short" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-short"}, "5.0");
  });

  it("vs-validate-coding-cc-short" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-short"}, "4.0");
  });

  it("vs-validate-coding-cc-icf" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-icf"}, "5.0");
  });

  it("vs-validate-coding-cc-icf" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-icf"}, "4.0");
  });

  it("vs-validate-coding-cc-foundation" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-foundation"}, "5.0");
  });

  it("vs-validate-coding-cc-foundation" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-foundation"}, "4.0");
  });

  it("expand-mms-total" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-total"}, "5.0");
  });

  it("expand-mms-total" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-total"}, "4.0");
  });

  it("expand-icf-total" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-icf-total"}, "5.0");
  });

  it("expand-icf-total" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-icf-total"}, "4.0");
  });

  it("expand-foundation-total" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-foundation-total"}, "5.0");
  });

  it("expand-foundation-total" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-foundation-total"}, "4.0");
  });

  it("expand-mms-extension-total" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-extension-total"}, "5.0");
  });

  it("expand-mms-extension-total" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-extension-total"}, "4.0");
  });

  it("expand-mms-medicaments-total" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-medicaments-total"}, "5.0");
  });

  it("expand-mms-medicaments-total" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-medicaments-total"}, "4.0");
  });

  it("lookup-mms-chapter-x" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-chapter-x"}, "5.0");
  });

  it("lookup-mms-chapter-x" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-chapter-x"}, "4.0");
  });

  it("lookup-mms-window" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-window"}, "5.0");
  });

  it("lookup-mms-window" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-window"}, "4.0");
  });

  it("lookup-mms-large-parent" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-large-parent"}, "5.0");
  });

  it("lookup-mms-large-parent" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-large-parent"}, "4.0");
  });

  it("lookup-mms-deepest" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-deepest"}, "5.0");
  });

  it("lookup-mms-deepest" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-deepest"}, "4.0");
  });

  it("lookup-mms-residual-unspecified" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-residual-unspecified"}, "5.0");
  });

  it("lookup-mms-residual-unspecified" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-residual-unspecified"}, "4.0");
  });

  it("lookup-mms-pc-scales" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales"}, "5.0");
  });

  it("lookup-mms-pc-scales" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales"}, "4.0");
  });

  it("lookup-mms-pc-scales-no-metadata" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales-no-metadata"}, "5.0");
  });

  it("lookup-mms-pc-scales-no-metadata" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales-no-metadata"}, "4.0");
  });

  it("lookup-mms-pc-scales-required" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales-required"}, "5.0");
  });

  it("lookup-mms-pc-scales-required" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales-required"}, "4.0");
  });

  it("lookup-mms-source" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-source"}, "5.0");
  });

  it("lookup-mms-source" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-source"}, "4.0");
  });

  it("lookup-mms-source-details" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-source-details"}, "5.0");
  });

  it("lookup-mms-source-details" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-source-details"}, "4.0");
  });

  it("lookup-icf-source" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-source"}, "5.0");
  });

  it("lookup-icf-source" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-source"}, "4.0");
  });

  it("lookup-mms-es" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-es"}, "5.0");
  });

  it("lookup-mms-es" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-es"}, "4.0");
  });

  it("lookup-mms-text" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-text"}, "5.0");
  });

  it("lookup-mms-text" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-text"}, "4.0");
  });

  it("lookup-foundation-multi-parent" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-multi-parent"}, "5.0");
  });

  it("lookup-foundation-multi-parent" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-multi-parent"}, "4.0");
  });

  it("lookup-mms-foundation-only" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-foundation-only"}, "5.0");
  });

  it("lookup-mms-foundation-only" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-foundation-only"}, "4.0");
  });

  it("subsumes-chapter" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-chapter"}, "5.0");
  });

  it("subsumes-chapter" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-chapter"}, "4.0");
  });

  it("subsumes-subsumed-by" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-subsumed-by"}, "5.0");
  });

  it("subsumes-subsumed-by" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-subsumed-by"}, "4.0");
  });

  it("subsumes-unrelated" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-unrelated"}, "5.0");
  });

  it("subsumes-unrelated" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-unrelated"}, "4.0");
  });

  it("translate-ciel1" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel1"}, "5.0");
  });

  it("translate-ciel1" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel1"}, "4.0");
  });

  it("translate-ciel1a" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel1a"}, "5.0");
  });

  it("translate-ciel1a" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel1a"}, "4.0");
  });

  it("translate-ciel2a" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel2a"}, "5.0");
  });

  it("translate-ciel2a" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel2a"}, "4.0");
  });

  it("translate-ciel2b" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel2b"}, "5.0");
  });

  it("translate-ciel2b" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel2b"}, "4.0");
  });

  it("translate-ciel3a" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel3a"}, "5.0");
  });

  it("translate-ciel3a" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel3a"}, "4.0");
  });

  it("translate-ciel3b" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel3b"}, "5.0");
  });

  it("translate-ciel3b" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel3b"}, "4.0");
  });

  it("translate-ciel4" + 'R5', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel4"}, "5.0");
  });

  it("translate-ciel4" + 'R4', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel4"}, "4.0");
  });

});

describe('regex-bad', () => {
  // Bad Regex - checking defences against denial of service attack. These are unusual because servers have the option to succeed, or to refuse the request

  it("expand-regex-bad" + 'R5', async () => {
    await runTest({"suite":"regex-bad","test":"expand-regex-bad"}, "5.0");
  });

  it("expand-regex-bad" + 'R4', async () => {
    await runTest({"suite":"regex-bad","test":"expand-regex-bad"}, "4.0");
  });

  it("validate-regex-bad" + 'R5', async () => {
    await runTest({"suite":"regex-bad","test":"validate-regex-bad"}, "5.0");
  });

  it("validate-regex-bad" + 'R4', async () => {
    await runTest({"suite":"regex-bad","test":"validate-regex-bad"}, "4.0");
  });

  it("expand-regex-bad-2" + 'R5', async () => {
    await runTest({"suite":"regex-bad","test":"expand-regex-bad-2"}, "5.0");
  });

  it("expand-regex-bad-2" + 'R4', async () => {
    await runTest({"suite":"regex-bad","test":"expand-regex-bad-2"}, "4.0");
  });

  it("validate-regex-bad-2" + 'R5', async () => {
    await runTest({"suite":"regex-bad","test":"validate-regex-bad-2"}, "5.0");
  });

  it("validate-regex-bad-2" + 'R4', async () => {
    await runTest({"suite":"regex-bad","test":"validate-regex-bad-2"}, "4.0");
  });

});

describe('related2', () => {
  // Tests for $compare operation - comparing two value sets to determine their relationship (equivalent, subset, superset, overlap, disjoint, unknown)

  it("related-eq-identical-def" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-eq-identical-def"}, "5.0");
  });

  it("related-eq-identical-def" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-eq-identical-def"}, "4.0");
  });

  it("related-eq-enum-reorder" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-eq-enum-reorder"}, "5.0");
  });

  it("related-eq-enum-reorder" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-eq-enum-reorder"}, "4.0");
  });

  it("related-eq-multi-include-reorder" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-eq-multi-include-reorder"}, "5.0");
  });

  it("related-eq-multi-include-reorder" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-eq-multi-include-reorder"}, "4.0");
  });

  it("related-eq-filter-vs-enum" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-eq-filter-vs-enum"}, "5.0");
  });

  it("related-eq-filter-vs-enum" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-eq-filter-vs-enum"}, "4.0");
  });

  it("related-eq-import-vs-inline" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-eq-import-vs-inline"}, "5.0");
  });

  it("related-eq-import-vs-inline" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-eq-import-vs-inline"}, "4.0");
  });

  it("related-eq-import-reorder" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-eq-import-reorder"}, "5.0");
  });

  it("related-eq-import-reorder" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-eq-import-reorder"}, "4.0");
  });

  it("related-expeq-exclude-vs-enum" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-expeq-exclude-vs-enum"}, "5.0");
  });

  it("related-expeq-exclude-vs-enum" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-expeq-exclude-vs-enum"}, "4.0");
  });

  it("related-expeq-exclude-partial" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-expeq-exclude-partial"}, "5.0");
  });

  it("related-expeq-exclude-partial" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-expeq-exclude-partial"}, "4.0");
  });

  it("related-sub-branch-vs-root" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-sub-branch-vs-root"}, "5.0");
  });

  it("related-sub-branch-vs-root" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-sub-branch-vs-root"}, "4.0");
  });

  it("related-sub-enum-vs-filter" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-sub-enum-vs-filter"}, "5.0");
  });

  it("related-sub-enum-vs-filter" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-sub-enum-vs-filter"}, "4.0");
  });

  it("related-sub-base-vs-import-plus" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-sub-base-vs-import-plus"}, "5.0");
  });

  it("related-sub-base-vs-import-plus" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-sub-base-vs-import-plus"}, "4.0");
  });

  it("related-sub-leaf-vs-subtree" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-sub-leaf-vs-subtree"}, "5.0");
  });

  it("related-sub-leaf-vs-subtree" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-sub-leaf-vs-subtree"}, "4.0");
  });

  it("related-super-root-vs-branch" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-super-root-vs-branch"}, "5.0");
  });

  it("related-super-root-vs-branch" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-super-root-vs-branch"}, "4.0");
  });

  it("related-expsub-exclude-narrower" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-expsub-exclude-narrower"}, "5.0");
  });

  it("related-expsub-exclude-narrower" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-expsub-exclude-narrower"}, "4.0");
  });

  it("related-disj-diff-systems" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-disj-diff-systems"}, "5.0");
  });

  it("related-disj-diff-systems" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-disj-diff-systems"}, "4.0");
  });

  it("related-disj-diff-branches" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-disj-diff-branches"}, "5.0");
  });

  it("related-disj-diff-branches" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-disj-diff-branches"}, "4.0");
  });

  it("related-disj-enum-no-intersection" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-disj-enum-no-intersection"}, "5.0");
  });

  it("related-disj-enum-no-intersection" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-disj-enum-no-intersection"}, "4.0");
  });

  it("related-disj-multi-system" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-disj-multi-system"}, "5.0");
  });

  it("related-disj-multi-system" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-disj-multi-system"}, "4.0");
  });

  it("related-ov-enum-partial" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ov-enum-partial"}, "5.0");
  });

  it("related-ov-enum-partial" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ov-enum-partial"}, "4.0");
  });

  it("related-ov-filter-vs-enum" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ov-filter-vs-enum"}, "5.0");
  });

  it("related-ov-filter-vs-enum" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ov-filter-vs-enum"}, "4.0");
  });

  it("related-ov-multi-include-partial" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ov-multi-include-partial"}, "5.0");
  });

  it("related-ov-multi-include-partial" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ov-multi-include-partial"}, "4.0");
  });

  it("related-ov-import-partial" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ov-import-partial"}, "5.0");
  });

  it("related-ov-import-partial" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ov-import-partial"}, "4.0");
  });

  it("related-ov-cross-system" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ov-cross-system"}, "5.0");
  });

  it("related-ov-cross-system" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ov-cross-system"}, "4.0");
  });

  it("related-ov-exclude-partial" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ov-exclude-partial"}, "5.0");
  });

  it("related-ov-exclude-partial" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ov-exclude-partial"}, "4.0");
  });

  it("related-unk-snomed-both-filter" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-unk-snomed-both-filter"}, "5.0");
  });

  it("related-unk-snomed-both-filter" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-unk-snomed-both-filter"}, "4.0");
  });

  it("related-unk-snomed-filter-vs-enum" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-unk-snomed-filter-vs-enum"}, "5.0");
  });

  it("related-unk-snomed-filter-vs-enum" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-unk-snomed-filter-vs-enum"}, "4.0");
  });

  it("related-unk-unknown-system" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-unk-unknown-system"}, "5.0");
  });

  it("related-unk-unknown-system" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-unk-unknown-system"}, "4.0");
  });

  it("related-ver-same-def-diff-cs-version" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ver-same-def-diff-cs-version"}, "5.0");
  });

  it("related-ver-same-def-diff-cs-version" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ver-same-def-diff-cs-version"}, "4.0");
  });

  it("related-ver-all-diff-cs-version" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ver-all-diff-cs-version"}, "5.0");
  });

  it("related-ver-all-diff-cs-version" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ver-all-diff-cs-version"}, "4.0");
  });

  it("related-ver-branch-diff-cs-version" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ver-branch-diff-cs-version"}, "5.0");
  });

  it("related-ver-branch-diff-cs-version" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ver-branch-diff-cs-version"}, "4.0");
  });

  it("related-ver-unversioned-vs-pinned" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ver-unversioned-vs-pinned"}, "5.0");
  });

  it("related-ver-unversioned-vs-pinned" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ver-unversioned-vs-pinned"}, "4.0");
  });

  it("related-ver-same-vs-diff-version" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ver-same-vs-diff-version"}, "5.0");
  });

  it("related-ver-same-vs-diff-version" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ver-same-vs-diff-version"}, "4.0");
  });

  it("related-ver-import-version-cascade" + 'R5', async () => {
    await runTest({"suite":"related2","test":"related-ver-import-version-cascade"}, "5.0");
  });

  it("related-ver-import-version-cascade" + 'R4', async () => {
    await runTest({"suite":"related2","test":"related-ver-import-version-cascade"}, "4.0");
  });

});

describe('langcodes', () => {
  // IETF language code (BCP-47) test cases

  it("validate-lang-base" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-base"}, "5.0");
  });

  it("validate-lang-base" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-base"}, "4.0");
  });

  it("validate-lang-region" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region"}, "5.0");
  });

  it("validate-lang-region" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region"}, "4.0");
  });

  it("validate-lang-script" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script"}, "5.0");
  });

  it("validate-lang-script" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script"}, "4.0");
  });

  it("validate-lang-script-region" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script-region"}, "5.0");
  });

  it("validate-lang-script-region" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script-region"}, "4.0");
  });

  it("validate-lang-region-private" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region-private"}, "5.0");
  });

  it("validate-lang-region-private" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region-private"}, "4.0");
  });

  it("validate-lang-grandfathered" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-grandfathered"}, "5.0");
  });

  it("validate-lang-grandfathered" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-grandfathered"}, "4.0");
  });

  it("validate-lang-base-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-base-bad"}, "5.0");
  });

  it("validate-lang-base-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-base-bad"}, "4.0");
  });

  it("validate-lang-region-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region-bad"}, "5.0");
  });

  it("validate-lang-region-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region-bad"}, "4.0");
  });

  it("validate-lang-script-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script-bad"}, "5.0");
  });

  it("validate-lang-script-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script-bad"}, "4.0");
  });

  it("validate-lang-extlang-prefix-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-extlang-prefix-bad"}, "5.0");
  });

  it("validate-lang-extlang-prefix-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-extlang-prefix-bad"}, "4.0");
  });

  it("validate-lang-variant-prefix-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-prefix-bad"}, "5.0");
  });

  it("validate-lang-variant-prefix-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-prefix-bad"}, "4.0");
  });

  it("validate-lang-case-language" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-language"}, "5.0");
  });

  it("validate-lang-case-language" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-language"}, "4.0");
  });

  it("validate-lang-case-region" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-region"}, "5.0");
  });

  it("validate-lang-case-region" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-region"}, "4.0");
  });

  it("validate-lang-case-all" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-all"}, "5.0");
  });

  it("validate-lang-case-all" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-all"}, "4.0");
  });

  it("validate-lang-ext" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext"}, "5.0");
  });

  it("validate-lang-ext" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext"}, "4.0");
  });

  it("validate-lang-ext-multi" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-multi"}, "5.0");
  });

  it("validate-lang-ext-multi" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-multi"}, "4.0");
  });

  it("validate-lang-ext-unicode" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-unicode"}, "5.0");
  });

  it("validate-lang-ext-unicode" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-unicode"}, "4.0");
  });

  it("validate-lang-ext-private" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-private"}, "5.0");
  });

  it("validate-lang-ext-private" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-private"}, "4.0");
  });

  it("validate-lang-private-short" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-short"}, "5.0");
  });

  it("validate-lang-private-short" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-short"}, "4.0");
  });

  it("validate-lang-private-only" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-only"}, "5.0");
  });

  it("validate-lang-private-only" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-only"}, "4.0");
  });

  it("validate-lang-variant-two" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-two"}, "5.0");
  });

  it("validate-lang-variant-two" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-two"}, "4.0");
  });

  it("validate-lang-variant-three" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-three"}, "5.0");
  });

  it("validate-lang-variant-three" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-three"}, "4.0");
  });

  it("validate-lang-ext-empty-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-empty-bad"}, "5.0");
  });

  it("validate-lang-ext-empty-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-empty-bad"}, "4.0");
  });

  it("validate-lang-ext-singleton-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-singleton-bad"}, "5.0");
  });

  it("validate-lang-ext-singleton-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-singleton-bad"}, "4.0");
  });

  it("validate-lang-ext-onechar-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-onechar-bad"}, "5.0");
  });

  it("validate-lang-ext-onechar-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-onechar-bad"}, "4.0");
  });

  it("validate-lang-ext-long-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-long-bad"}, "5.0");
  });

  it("validate-lang-ext-long-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-long-bad"}, "4.0");
  });

  it("validate-lang-ext-repeat-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-repeat-bad"}, "5.0");
  });

  it("validate-lang-ext-repeat-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-repeat-bad"}, "4.0");
  });

  it("validate-lang-private-empty-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-empty-bad"}, "5.0");
  });

  it("validate-lang-private-empty-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-empty-bad"}, "4.0");
  });

  it("validate-lang-private-long-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-long-bad"}, "5.0");
  });

  it("validate-lang-private-long-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-long-bad"}, "4.0");
  });

  it("validate-lang-wildcard-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-wildcard-bad"}, "5.0");
  });

  it("validate-lang-wildcard-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-wildcard-bad"}, "4.0");
  });

  it("validate-lang-variant-repeat-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-repeat-bad"}, "5.0");
  });

  it("validate-lang-variant-repeat-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-repeat-bad"}, "4.0");
  });

  it("validate-lang-variant-repeat-de-bad" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-repeat-de-bad"}, "5.0");
  });

  it("validate-lang-variant-repeat-de-bad" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-repeat-de-bad"}, "4.0");
  });

  it("subsumes-lang-base-region" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-base-region"}, "5.0");
  });

  it("subsumes-lang-base-region" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-base-region"}, "4.0");
  });

  it("subsumes-lang-reverse" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-reverse"}, "5.0");
  });

  it("subsumes-lang-reverse" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-reverse"}, "4.0");
  });

  it("subsumes-lang-equivalent" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-equivalent"}, "5.0");
  });

  it("subsumes-lang-equivalent" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-equivalent"}, "4.0");
  });

  it("subsumes-lang-script" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-script"}, "5.0");
  });

  it("subsumes-lang-script" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-script"}, "4.0");
  });

  it("subsumes-lang-skipped-script" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-skipped-script"}, "5.0");
  });

  it("subsumes-lang-skipped-script" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-skipped-script"}, "4.0");
  });

  it("subsumes-lang-variant" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-variant"}, "5.0");
  });

  it("subsumes-lang-variant" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-variant"}, "4.0");
  });

  it("subsumes-lang-siblings" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-siblings"}, "5.0");
  });

  it("subsumes-lang-siblings" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-siblings"}, "4.0");
  });

  it("subsumes-lang-scripts" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-scripts"}, "5.0");
  });

  it("subsumes-lang-scripts" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-scripts"}, "4.0");
  });

  it("subsumes-lang-crossed" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-crossed"}, "5.0");
  });

  it("subsumes-lang-crossed" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-crossed"}, "4.0");
  });

  it("subsumes-lang-unrelated" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-unrelated"}, "5.0");
  });

  it("subsumes-lang-unrelated" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-unrelated"}, "4.0");
  });

  it("subsumes-lang-case" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-case"}, "5.0");
  });

  it("subsumes-lang-case" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-case"}, "4.0");
  });

  it("subsumes-lang-grandfathered" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-grandfathered"}, "5.0");
  });

  it("subsumes-lang-grandfathered" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-grandfathered"}, "4.0");
  });

  it("validate-lang-filter-language-in" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-in"}, "5.0");
  });

  it("validate-lang-filter-language-in" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-in"}, "4.0");
  });

  it("validate-lang-filter-language-out" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-out"}, "5.0");
  });

  it("validate-lang-filter-language-out" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-out"}, "4.0");
  });

  it("validate-lang-filter-region-in" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-in"}, "5.0");
  });

  it("validate-lang-filter-region-in" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-in"}, "4.0");
  });

  it("validate-lang-filter-region-out" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-out"}, "5.0");
  });

  it("validate-lang-filter-region-out" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-out"}, "4.0");
  });

  it("validate-lang-filter-both-in" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-in"}, "5.0");
  });

  it("validate-lang-filter-both-in" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-in"}, "4.0");
  });

  it("validate-lang-filter-both-out" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-out"}, "5.0");
  });

  it("validate-lang-filter-both-out" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-out"}, "4.0");
  });

  it("validate-lang-filter-script-in" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-in"}, "5.0");
  });

  it("validate-lang-filter-script-in" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-in"}, "4.0");
  });

  it("validate-lang-filter-script-out" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-out"}, "5.0");
  });

  it("validate-lang-filter-script-out" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-out"}, "4.0");
  });

  it("validate-lang-filter-language-bare" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-bare"}, "5.0");
  });

  it("validate-lang-filter-language-bare" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-bare"}, "4.0");
  });

  it("validate-lang-filter-region-absent" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-absent"}, "5.0");
  });

  it("validate-lang-filter-region-absent" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-absent"}, "4.0");
  });

  it("validate-lang-filter-script-absent" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-absent"}, "5.0");
  });

  it("validate-lang-filter-script-absent" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-absent"}, "4.0");
  });

  it("validate-lang-filter-both-absent" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-absent"}, "5.0");
  });

  it("validate-lang-filter-both-absent" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-absent"}, "4.0");
  });

  it("validate-lang-list-case" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-list-case"}, "5.0");
  });

  it("validate-lang-list-case" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-list-case"}, "4.0");
  });

  it("validate-lang-list-case-2" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-list-case-2"}, "5.0");
  });

  it("validate-lang-list-case-2" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-list-case-2"}, "4.0");
  });

  it("expand-lang-language" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-language"}, "5.0");
  });

  it("expand-lang-language" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-language"}, "4.0");
  });

  it("expand-lang-both" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-both"}, "5.0");
  });

  it("expand-lang-both" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-both"}, "4.0");
  });

  it("expand-lang-region" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-region"}, "5.0");
  });

  it("expand-lang-region" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-region"}, "4.0");
  });

  it("expand-lang-script" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-script"}, "5.0");
  });

  it("expand-lang-script" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-script"}, "4.0");
  });

  it("expand-langcodes-all" + 'R5', async () => {
    await runTest({"suite":"langcodes","test":"expand-langcodes-all"}, "5.0");
  });

  it("expand-langcodes-all" + 'R4', async () => {
    await runTest({"suite":"langcodes","test":"expand-langcodes-all"}, "4.0");
  });

});

describe('ecosystem', () => {
  // Value sets whose code systems are spread across more than one server in the ecosystem, so that no single server holds them all: tx.fhir.org answers for them by asking the other servers

  it("ecosystem-ch-in" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-in"}, "5.0");
  });

  it("ecosystem-ch-in" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-in"}, "4.0");
  });

  it("ecosystem-ch-excluded-code" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-excluded-code"}, "5.0");
  });

  it("ecosystem-ch-excluded-code" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-excluded-code"}, "4.0");
  });

  it("ecosystem-ch-excluded-filter" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-excluded-filter"}, "5.0");
  });

  it("ecosystem-ch-excluded-filter" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-excluded-filter"}, "4.0");
  });

  it("ecosystem-ee-in" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-in"}, "5.0");
  });

  it("ecosystem-ee-in" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-in"}, "4.0");
  });

  it("ecosystem-ee-excluded-code" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-excluded-code"}, "5.0");
  });

  it("ecosystem-ee-excluded-code" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-excluded-code"}, "4.0");
  });

  it("ecosystem-ee-excluded-filter" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-excluded-filter"}, "5.0");
  });

  it("ecosystem-ee-excluded-filter" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-excluded-filter"}, "4.0");
  });

  it("ecosystem-cc-ch-in-ee-out" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cc-ch-in-ee-out"}, "5.0");
  });

  it("ecosystem-cc-ch-in-ee-out" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cc-ch-in-ee-out"}, "4.0");
  });

  it("ecosystem-cc-ch-out-ee-in" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cc-ch-out-ee-in"}, "5.0");
  });

  it("ecosystem-cc-ch-out-ee-in" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cc-ch-out-ee-in"}, "4.0");
  });

  it("ecosystem-cs-ch-good" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-good"}, "5.0");
  });

  it("ecosystem-cs-ch-good" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-good"}, "4.0");
  });

  it("ecosystem-cs-ee-good" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ee-good"}, "5.0");
  });

  it("ecosystem-cs-ee-good" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ee-good"}, "4.0");
  });

  it("ecosystem-cs-ch-bad-code" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-bad-code"}, "5.0");
  });

  it("ecosystem-cs-ch-bad-code" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-bad-code"}, "4.0");
  });

  it("ecosystem-cs-ch-bad-display" + 'R5', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-bad-display"}, "5.0");
  });

  it("ecosystem-cs-ch-bad-display" + 'R4', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-bad-display"}, "4.0");
  });

});

describe('closure', () => {
  // $closure: build a closure table one concept at a time. The tests depend on each other, so the suite runs in order, on one thread, after all the other suites. The table is reset by the first test, and the code system it uses is only sent in that request

  it("closure-init" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-init"}, "5.0");
  });

  it("closure-add-code2a" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2a"}, "5.0");
  });

  it("closure-add-code2aI" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aI"}, "5.0");
  });

  it("closure-add-code2" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2"}, "5.0");
  });

  it("closure-add-code1" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-add-code1"}, "5.0");
  });

  it("closure-add-code2aII" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aII"}, "5.0");
  });

  it("closure-add-code2aI-again" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aI-again"}, "5.0");
  });

  it("closure-add-code2b" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2b"}, "5.0");
  });

  it("closure-resync-2" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-resync-2"}, "5.0");
  });

  it("closure-resync-0" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-resync-0"}, "5.0");
  });

  it("closure-dispose" + 'R5', async () => {
    await runTest({"suite":"closure","test":"closure-dispose"}, "5.0");
  });

  it("closure-init" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-init"}, "4.0");
  });

  it("closure-add-code2a" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2a"}, "4.0");
  });

  it("closure-add-code2aI" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aI"}, "4.0");
  });

  it("closure-add-code2" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2"}, "4.0");
  });

  it("closure-add-code1" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-add-code1"}, "4.0");
  });

  it("closure-add-code2aII" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aII"}, "4.0");
  });

  it("closure-add-code2aI-again" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aI-again"}, "4.0");
  });

  it("closure-add-code2b" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2b"}, "4.0");
  });

  it("closure-resync-2" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-resync-2"}, "4.0");
  });

  it("closure-resync-0" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-resync-0"}, "4.0");
  });

  it("closure-dispose" + 'R4', async () => {
    await runTest({"suite":"closure","test":"closure-dispose"}, "4.0");
  });

});

describe('icf', () => {
  // Tests for ICF (2001a) qualifiers: the .XYZ grammar (extent, nature, localization; 8 = not specified), the displays it generates, enumerated value sets with qualified codes, and value set filters that require or forbid qualifiers

  it("icf-cs-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-plain"}, "5.0");
  });

  it("icf-cs-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-plain"}, "4.0");
  });

  it("icf-cs-extent" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent"}, "5.0");
  });

  it("icf-cs-extent" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent"}, "4.0");
  });

  it("icf-cs-extent-0" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-0"}, "5.0");
  });

  it("icf-cs-extent-0" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-0"}, "4.0");
  });

  it("icf-cs-extent-4" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-4"}, "5.0");
  });

  it("icf-cs-extent-4" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-4"}, "4.0");
  });

  it("icf-cs-extent-9" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-9"}, "5.0");
  });

  it("icf-cs-extent-9" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-9"}, "4.0");
  });

  it("icf-cs-long-code" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-long-code"}, "5.0");
  });

  it("icf-cs-long-code" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-long-code"}, "4.0");
  });

  it("icf-cs-three" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-three"}, "5.0");
  });

  it("icf-cs-three" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-three"}, "4.0");
  });

  it("icf-cs-two" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-two"}, "5.0");
  });

  it("icf-cs-two" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-two"}, "4.0");
  });

  it("icf-cs-eights" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-eights"}, "5.0");
  });

  it("icf-cs-eights" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-eights"}, "4.0");
  });

  it("icf-cs-eight-first" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-eight-first"}, "5.0");
  });

  it("icf-cs-eight-first" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-eight-first"}, "4.0");
  });

  it("icf-cs-display-good" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-good"}, "5.0");
  });

  it("icf-cs-display-good" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-good"}, "4.0");
  });

  it("icf-cs-display-category" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-category"}, "5.0");
  });

  it("icf-cs-display-category" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-category"}, "4.0");
  });

  it("icf-cs-display-bad" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-bad"}, "5.0");
  });

  it("icf-cs-display-bad" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-bad"}, "4.0");
  });

  it("icf-cs-display-eights" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-eights"}, "5.0");
  });

  it("icf-cs-display-eights" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-eights"}, "4.0");
  });

  it("icf-cs-bad-value" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-bad-value"}, "5.0");
  });

  it("icf-cs-bad-value" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-bad-value"}, "4.0");
  });

  it("icf-cs-too-many" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-too-many"}, "5.0");
  });

  it("icf-cs-too-many" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-too-many"}, "4.0");
  });

  it("icf-cs-not-digits" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-not-digits"}, "5.0");
  });

  it("icf-cs-not-digits" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-not-digits"}, "4.0");
  });

  it("icf-cs-empty" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-empty"}, "5.0");
  });

  it("icf-cs-empty" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-empty"}, "4.0");
  });

  it("icf-cs-heading-chapter" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-heading-chapter"}, "5.0");
  });

  it("icf-cs-heading-chapter" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-heading-chapter"}, "4.0");
  });

  it("icf-cs-heading-block" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-heading-block"}, "5.0");
  });

  it("icf-cs-heading-block" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-heading-block"}, "4.0");
  });

  it("icf-cs-unknown-category" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-unknown-category"}, "5.0");
  });

  it("icf-cs-unknown-category" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-unknown-category"}, "4.0");
  });

  it("icf-cs-b-too-many" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-b-too-many"}, "5.0");
  });

  it("icf-cs-b-too-many" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-b-too-many"}, "4.0");
  });

  it("icf-cs-d-performance" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-performance"}, "5.0");
  });

  it("icf-cs-d-performance" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-performance"}, "4.0");
  });

  it("icf-cs-d-two" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-two"}, "5.0");
  });

  it("icf-cs-d-two" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-two"}, "4.0");
  });

  it("icf-cs-d-four" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-four"}, "5.0");
  });

  it("icf-cs-d-four" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-four"}, "4.0");
  });

  it("icf-cs-d-eights" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-eights"}, "5.0");
  });

  it("icf-cs-d-eights" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-eights"}, "4.0");
  });

  it("icf-cs-d-too-many" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-too-many"}, "5.0");
  });

  it("icf-cs-d-too-many" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-too-many"}, "4.0");
  });

  it("icf-cs-d-bad-capacity" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-bad-capacity"}, "5.0");
  });

  it("icf-cs-d-bad-capacity" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-bad-capacity"}, "4.0");
  });

  it("icf-cs-e-barrier" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-barrier"}, "5.0");
  });

  it("icf-cs-e-barrier" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-barrier"}, "4.0");
  });

  it("icf-cs-facilitator" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-facilitator"}, "5.0");
  });

  it("icf-cs-facilitator" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-facilitator"}, "4.0");
  });

  it("icf-cs-e-no-facilitator" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-no-facilitator"}, "5.0");
  });

  it("icf-cs-e-no-facilitator" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-no-facilitator"}, "4.0");
  });

  it("icf-cs-e-barrier-nine" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-barrier-nine"}, "5.0");
  });

  it("icf-cs-e-barrier-nine" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-barrier-nine"}, "4.0");
  });

  it("icf-cs-e-facilitator-eight" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-facilitator-eight"}, "5.0");
  });

  it("icf-cs-e-facilitator-eight" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-facilitator-eight"}, "4.0");
  });

  it("icf-cs-e-facilitator-nine" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-facilitator-nine"}, "5.0");
  });

  it("icf-cs-e-facilitator-nine" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-facilitator-nine"}, "4.0");
  });

  it("icf-cs-e-two" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-two"}, "5.0");
  });

  it("icf-cs-e-two" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-two"}, "4.0");
  });

  it("icf-cs-b-facilitator" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-cs-b-facilitator"}, "5.0");
  });

  it("icf-cs-b-facilitator" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-cs-b-facilitator"}, "4.0");
  });

  it("icf-vs-enum-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-plain"}, "5.0");
  });

  it("icf-vs-enum-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-plain"}, "4.0");
  });

  it("icf-vs-enum-qualified" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-qualified"}, "5.0");
  });

  it("icf-vs-enum-qualified" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-qualified"}, "4.0");
  });

  it("icf-vs-enum-eights" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-eights"}, "5.0");
  });

  it("icf-vs-enum-eights" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-eights"}, "4.0");
  });

  it("icf-vs-enum-other-qualifier" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-other-qualifier"}, "5.0");
  });

  it("icf-vs-enum-other-qualifier" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-other-qualifier"}, "4.0");
  });

  it("icf-vs-enum-unlisted-eights" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-unlisted-eights"}, "5.0");
  });

  it("icf-vs-enum-unlisted-eights" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-unlisted-eights"}, "4.0");
  });

  it("icf-vs-all-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-plain"}, "5.0");
  });

  it("icf-vs-all-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-plain"}, "4.0");
  });

  it("icf-vs-all-qualified" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-qualified"}, "5.0");
  });

  it("icf-vs-all-qualified" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-qualified"}, "4.0");
  });

  it("icf-vs-all-other-component" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-other-component"}, "5.0");
  });

  it("icf-vs-all-other-component" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-other-component"}, "4.0");
  });

  it("icf-vs-extent-req-good" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-good"}, "5.0");
  });

  it("icf-vs-extent-req-good" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-good"}, "4.0");
  });

  it("icf-vs-extent-req-nine" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-nine"}, "5.0");
  });

  it("icf-vs-extent-req-nine" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-nine"}, "4.0");
  });

  it("icf-vs-extent-req-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-plain"}, "5.0");
  });

  it("icf-vs-extent-req-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-plain"}, "4.0");
  });

  it("icf-vs-extent-req-eight" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-eight"}, "5.0");
  });

  it("icf-vs-extent-req-eight" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-eight"}, "4.0");
  });

  it("icf-vs-extent-req-heading" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-heading"}, "5.0");
  });

  it("icf-vs-extent-req-heading" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-heading"}, "4.0");
  });

  it("icf-vs-full-good" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-good"}, "5.0");
  });

  it("icf-vs-full-good" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-good"}, "4.0");
  });

  it("icf-vs-full-missing" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-missing"}, "5.0");
  });

  it("icf-vs-full-missing" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-missing"}, "4.0");
  });

  it("icf-vs-full-eight" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-eight"}, "5.0");
  });

  it("icf-vs-full-eight" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-eight"}, "4.0");
  });

  it("icf-vs-full-nature-eight" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-nature-eight"}, "5.0");
  });

  it("icf-vs-full-nature-eight" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-nature-eight"}, "4.0");
  });

  it("icf-vs-full-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-plain"}, "5.0");
  });

  it("icf-vs-full-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-plain"}, "4.0");
  });

  it("icf-vs-noloc-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-plain"}, "5.0");
  });

  it("icf-vs-noloc-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-plain"}, "4.0");
  });

  it("icf-vs-noloc-two" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-two"}, "5.0");
  });

  it("icf-vs-noloc-two" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-two"}, "4.0");
  });

  it("icf-vs-noloc-eight" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-eight"}, "5.0");
  });

  it("icf-vs-noloc-eight" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-eight"}, "4.0");
  });

  it("icf-vs-noloc-present" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-present"}, "5.0");
  });

  it("icf-vs-noloc-present" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-present"}, "4.0");
  });

  it("icf-vs-capacity-good" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-good"}, "5.0");
  });

  it("icf-vs-capacity-good" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-good"}, "4.0");
  });

  it("icf-vs-capacity-performance-only" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-performance-only"}, "5.0");
  });

  it("icf-vs-capacity-performance-only" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-performance-only"}, "4.0");
  });

  it("icf-vs-capacity-eight" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-eight"}, "5.0");
  });

  it("icf-vs-capacity-eight" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-eight"}, "4.0");
  });

  it("icf-vs-capacity-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-plain"}, "5.0");
  });

  it("icf-vs-capacity-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-plain"}, "4.0");
  });

  it("icf-vs-facilitator-good" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-good"}, "5.0");
  });

  it("icf-vs-facilitator-good" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-good"}, "4.0");
  });

  it("icf-vs-facilitator-barrier" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-barrier"}, "5.0");
  });

  it("icf-vs-facilitator-barrier" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-barrier"}, "4.0");
  });

  it("icf-vs-facilitator-eight" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-eight"}, "5.0");
  });

  it("icf-vs-facilitator-eight" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-eight"}, "4.0");
  });

  it("icf-vs-facilitator-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-plain"}, "5.0");
  });

  it("icf-vs-facilitator-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-plain"}, "4.0");
  });

  it("icf-vs-noqual-plain" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-plain"}, "5.0");
  });

  it("icf-vs-noqual-plain" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-plain"}, "4.0");
  });

  it("icf-vs-noqual-qualified" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-qualified"}, "5.0");
  });

  it("icf-vs-noqual-qualified" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-qualified"}, "4.0");
  });

  it("icf-vs-noqual-eights" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-eights"}, "5.0");
  });

  it("icf-vs-noqual-eights" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-eights"}, "4.0");
  });

  it("icf-expand-enumerated" + 'R5', async () => {
    await runTest({"suite":"icf","test":"icf-expand-enumerated"}, "5.0");
  });

  it("icf-expand-enumerated" + 'R4', async () => {
    await runTest({"suite":"icf","test":"icf-expand-enumerated"}, "4.0");
  });

});

describe('icf-ec', () => {
  // Extension-codes supplements for ICF (2001a), whose qualified (post-coordinated) codes are a grammar: a supplement gives some of them human displays. In the icf mode, and a suite of its own, since its global supplement would change the icf suite's other tests

  it("ec-icf-lookup-global" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-global"}, "5.0");
  });

  it("ec-icf-lookup-global" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-global"}, "4.0");
  });

  it("ec-icf-lookup-local-referenced" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-local-referenced"}, "5.0");
  });

  it("ec-icf-lookup-local-referenced" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-local-referenced"}, "4.0");
  });

  it("ec-icf-lookup-local-unreferenced" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-local-unreferenced"}, "5.0");
  });

  it("ec-icf-lookup-local-unreferenced" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-local-unreferenced"}, "4.0");
  });

  it("ec-icf-validate-global" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global"}, "5.0");
  });

  it("ec-icf-validate-global" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global"}, "4.0");
  });

  it("ec-icf-validate-global-display" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-display"}, "5.0");
  });

  it("ec-icf-validate-global-display" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-display"}, "4.0");
  });

  it("ec-icf-validate-global-generated-display" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-generated-display"}, "5.0");
  });

  it("ec-icf-validate-global-generated-display" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-generated-display"}, "4.0");
  });

  it("ec-icf-validate-global-wrong-display" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-wrong-display"}, "5.0");
  });

  it("ec-icf-validate-global-wrong-display" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-wrong-display"}, "4.0");
  });

  it("ec-icf-validate-global-wrong-display-lenient" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-wrong-display-lenient"}, "5.0");
  });

  it("ec-icf-validate-global-wrong-display-lenient" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-wrong-display-lenient"}, "4.0");
  });

  it("ec-icf-validate-local-referenced" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-referenced"}, "5.0");
  });

  it("ec-icf-validate-local-referenced" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-referenced"}, "4.0");
  });

  it("ec-icf-validate-local-referenced-wrong-display" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-referenced-wrong-display"}, "5.0");
  });

  it("ec-icf-validate-local-referenced-wrong-display" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-referenced-wrong-display"}, "4.0");
  });

  it("ec-icf-validate-local-unreferenced" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-unreferenced"}, "5.0");
  });

  it("ec-icf-validate-local-unreferenced" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-unreferenced"}, "4.0");
  });

  it("ec-icf-expand" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-expand"}, "5.0");
  });

  it("ec-icf-expand" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-expand"}, "4.0");
  });

  it("ec-icf-expand-referenced" + 'R5', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-expand-referenced"}, "5.0");
  });

  it("ec-icf-expand-referenced" + 'R4', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-expand-referenced"}, "4.0");
  });

});

describe('ndc', () => {
  // NDC tests. These depend on the NDC database tx.fhir.org has loaded (version 20261117, built from the FDA downloads back to 2009, including codes no longer listed), and every request names that version

  it("ndc-lookup-10-digit-442" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-442"}, "5.0");
  });

  it("ndc-lookup-10-digit-442" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-442"}, "4.0");
  });

  it("ndc-lookup-11-digit-442" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-442"}, "5.0");
  });

  it("ndc-lookup-11-digit-442" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-442"}, "4.0");
  });

  it("ndc-lookup-10-digit-541" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-541"}, "5.0");
  });

  it("ndc-lookup-10-digit-541" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-541"}, "4.0");
  });

  it("ndc-lookup-11-digit-541" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-541"}, "5.0");
  });

  it("ndc-lookup-11-digit-541" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-541"}, "4.0");
  });

  it("ndc-lookup-10-digit-retired" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-retired"}, "5.0");
  });

  it("ndc-lookup-10-digit-retired" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-retired"}, "4.0");
  });

  it("ndc-lookup-11-digit-retired" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-retired"}, "5.0");
  });

  it("ndc-lookup-11-digit-retired" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-retired"}, "4.0");
  });

  it("ndc-lookup-10-digit-archived" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-archived"}, "5.0");
  });

  it("ndc-lookup-10-digit-archived" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-archived"}, "4.0");
  });

  it("ndc-lookup-11-digit-archived" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-archived"}, "5.0");
  });

  it("ndc-lookup-11-digit-archived" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-archived"}, "4.0");
  });

  it("ndc-lookup-dup-11-digit-active" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-11-digit-active"}, "5.0");
  });

  it("ndc-lookup-dup-11-digit-active" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-11-digit-active"}, "4.0");
  });

  it("ndc-lookup-dup-10-digit-winner" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-10-digit-winner"}, "5.0");
  });

  it("ndc-lookup-dup-10-digit-winner" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-10-digit-winner"}, "4.0");
  });

  it("ndc-lookup-dup-10-digit-loser" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-10-digit-loser"}, "5.0");
  });

  it("ndc-lookup-dup-10-digit-loser" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-10-digit-loser"}, "4.0");
  });

  it("ndc-lookup-dup-11-digit-recent" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-11-digit-recent"}, "5.0");
  });

  it("ndc-lookup-dup-11-digit-recent" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-11-digit-recent"}, "4.0");
  });

  it("ndc-validate-10-digit-442" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-442"}, "5.0");
  });

  it("ndc-validate-10-digit-442" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-442"}, "4.0");
  });

  it("ndc-validate-11-digit-442" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-442"}, "5.0");
  });

  it("ndc-validate-11-digit-442" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-442"}, "4.0");
  });

  it("ndc-validate-10-digit-541" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-541"}, "5.0");
  });

  it("ndc-validate-10-digit-541" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-541"}, "4.0");
  });

  it("ndc-validate-11-digit-541" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-541"}, "5.0");
  });

  it("ndc-validate-11-digit-541" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-541"}, "4.0");
  });

  it("ndc-validate-10-digit-retired" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-retired"}, "5.0");
  });

  it("ndc-validate-10-digit-retired" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-retired"}, "4.0");
  });

  it("ndc-validate-11-digit-retired" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-retired"}, "5.0");
  });

  it("ndc-validate-11-digit-retired" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-retired"}, "4.0");
  });

  it("ndc-validate-10-digit-archived" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-archived"}, "5.0");
  });

  it("ndc-validate-10-digit-archived" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-archived"}, "4.0");
  });

  it("ndc-validate-11-digit-archived" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-archived"}, "5.0");
  });

  it("ndc-validate-11-digit-archived" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-archived"}, "4.0");
  });

  it("ndc-validate-dup-11-digit-active" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-11-digit-active"}, "5.0");
  });

  it("ndc-validate-dup-11-digit-active" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-11-digit-active"}, "4.0");
  });

  it("ndc-validate-dup-10-digit-winner" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-10-digit-winner"}, "5.0");
  });

  it("ndc-validate-dup-10-digit-winner" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-10-digit-winner"}, "4.0");
  });

  it("ndc-validate-dup-10-digit-loser" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-10-digit-loser"}, "5.0");
  });

  it("ndc-validate-dup-10-digit-loser" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-10-digit-loser"}, "4.0");
  });

  it("ndc-validate-dup-11-digit-recent" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-11-digit-recent"}, "5.0");
  });

  it("ndc-validate-dup-11-digit-recent" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-11-digit-recent"}, "4.0");
  });

  it("ndc-validate-10-digit-unknown" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-unknown"}, "5.0");
  });

  it("ndc-validate-10-digit-unknown" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-unknown"}, "4.0");
  });

  it("ndc-validate-11-digit-unknown" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-unknown"}, "5.0");
  });

  it("ndc-validate-11-digit-unknown" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-unknown"}, "4.0");
  });

  it("ndc-validate-bad-format" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-bad-format"}, "5.0");
  });

  it("ndc-validate-bad-format" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-bad-format"}, "4.0");
  });

  it("ndc-expand-filter-inactive-true" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-inactive-true"}, "5.0");
  });

  it("ndc-expand-filter-inactive-true" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-inactive-true"}, "4.0");
  });

  it("ndc-expand-filter-inactive-false" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-inactive-false"}, "5.0");
  });

  it("ndc-expand-filter-inactive-false" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-inactive-false"}, "4.0");
  });

  it("ndc-expand-filter-kind-product" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-kind-product"}, "5.0");
  });

  it("ndc-expand-filter-kind-product" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-kind-product"}, "4.0");
  });

  it("ndc-expand-filter-kind-package" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-kind-package"}, "5.0");
  });

  it("ndc-expand-filter-kind-package" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-kind-package"}, "4.0");
  });

  it("ndc-expand-filter-category" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-category"}, "5.0");
  });

  it("ndc-expand-filter-category" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-category"}, "4.0");
  });

  it("ndc-expand-filter-category-in" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-category-in"}, "5.0");
  });

  it("ndc-expand-filter-category-in" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-category-in"}, "4.0");
  });

  it("ndc-expand-filter-combined" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-combined"}, "5.0");
  });

  it("ndc-expand-filter-combined" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-combined"}, "4.0");
  });

  it("ndc-validate-filter-inactive-true-in" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-in"}, "5.0");
  });

  it("ndc-validate-filter-inactive-true-in" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-in"}, "4.0");
  });

  it("ndc-validate-filter-inactive-true-in-11" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-in-11"}, "5.0");
  });

  it("ndc-validate-filter-inactive-true-in-11" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-in-11"}, "4.0");
  });

  it("ndc-validate-filter-inactive-true-out" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-out"}, "5.0");
  });

  it("ndc-validate-filter-inactive-true-out" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-out"}, "4.0");
  });

  it("ndc-validate-filter-inactive-false-in" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-in"}, "5.0");
  });

  it("ndc-validate-filter-inactive-false-in" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-in"}, "4.0");
  });

  it("ndc-validate-filter-inactive-false-in-11" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-in-11"}, "5.0");
  });

  it("ndc-validate-filter-inactive-false-in-11" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-in-11"}, "4.0");
  });

  it("ndc-validate-filter-inactive-false-out" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-out"}, "5.0");
  });

  it("ndc-validate-filter-inactive-false-out" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-out"}, "4.0");
  });

  it("ndc-validate-filter-kind-product-in" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-in"}, "5.0");
  });

  it("ndc-validate-filter-kind-product-in" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-in"}, "4.0");
  });

  it("ndc-validate-filter-kind-product-out" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-out"}, "5.0");
  });

  it("ndc-validate-filter-kind-product-out" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-out"}, "4.0");
  });

  it("ndc-validate-filter-kind-product-out-11" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-out-11"}, "5.0");
  });

  it("ndc-validate-filter-kind-product-out-11" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-out-11"}, "4.0");
  });

  it("ndc-validate-filter-kind-package-in" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-in"}, "5.0");
  });

  it("ndc-validate-filter-kind-package-in" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-in"}, "4.0");
  });

  it("ndc-validate-filter-kind-package-in-11" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-in-11"}, "5.0");
  });

  it("ndc-validate-filter-kind-package-in-11" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-in-11"}, "4.0");
  });

  it("ndc-validate-filter-kind-package-out" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-out"}, "5.0");
  });

  it("ndc-validate-filter-kind-package-out" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-out"}, "4.0");
  });

  it("ndc-validate-filter-category-in" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in"}, "5.0");
  });

  it("ndc-validate-filter-category-in" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in"}, "4.0");
  });

  it("ndc-validate-filter-category-in-11" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-11"}, "5.0");
  });

  it("ndc-validate-filter-category-in-11" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-11"}, "4.0");
  });

  it("ndc-validate-filter-category-out" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-out"}, "5.0");
  });

  it("ndc-validate-filter-category-out" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-out"}, "4.0");
  });

  it("ndc-validate-filter-category-in-list-bla" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-bla"}, "5.0");
  });

  it("ndc-validate-filter-category-in-list-bla" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-bla"}, "4.0");
  });

  it("ndc-validate-filter-category-in-list-nda" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-nda"}, "5.0");
  });

  it("ndc-validate-filter-category-in-list-nda" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-nda"}, "4.0");
  });

  it("ndc-validate-filter-category-in-list-out" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-out"}, "5.0");
  });

  it("ndc-validate-filter-category-in-list-out" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-out"}, "4.0");
  });

  it("ndc-validate-filter-combined-in" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-in"}, "5.0");
  });

  it("ndc-validate-filter-combined-in" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-in"}, "4.0");
  });

  it("ndc-validate-filter-combined-out-inactive" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-out-inactive"}, "5.0");
  });

  it("ndc-validate-filter-combined-out-inactive" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-out-inactive"}, "4.0");
  });

  it("ndc-validate-filter-combined-out-product" + 'R5', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-out-product"}, "5.0");
  });

  it("ndc-validate-filter-combined-out-product" + 'R4', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-out-product"}, "4.0");
  });

});

describe('cached (forced caching, errorsForInvalidCodes switched)', () => {
  beforeAll(() => { setForcedCaching(true); });
  afterAll(() => { setForcedCaching(false); });

describe('metadata', () => {
  // tests for minimal requirements for metadata statements

  it("metadata" + 'R5-cached', async () => {
    await runTest({"suite":"metadata","test":"metadata"}, "5.0");
  });

  it("term-caps" + 'R5-cached', async () => {
    await runTest({"suite":"metadata","test":"term-caps"}, "5.0");
  });

});

describe('properties', () => {
  // Testing the ValueSet.compose.property element

  it("expand-with-valueset.compose.property-all-properties-wildcard" + 'R5-cached', async () => {
    await runTest({"suite":"properties","test":"expand-with-valueset.compose.property-all-properties-wildcard"}, "5.0");
  });

  it("expand-with-valueset.compose.property-all-properties-enums" + 'R5-cached', async () => {
    await runTest({"suite":"properties","test":"expand-with-valueset.compose.property-all-properties-enums"}, "5.0");
  });

});

describe('simple-cases', () => {
  // basic tests, setting up for the API tests to come

  it("simple-expand-all" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-all"}, "5.0");
  });

  it("simple-expand-active" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-active"}, "5.0");
  });

  it("simple-expand-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-inactive"}, "5.0");
  });

  it("simple-expand-enum" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum"}, "5.0");
  });

  it("simple-expand-enum-bad" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum-bad"}, "5.0");
  });

  it("simple-expand-enum-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-enum-invalid"}, "5.0");
  });

  it("simple-expand-isa-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-invalid"}, "5.0");
  });

  it("simple-validate-enum-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-enum-invalid"}, "5.0");
  });

  it("simple-validate-isa-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-isa-invalid"}, "5.0");
  });

  it("simple-expand-isa" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa"}, "5.0");
  });

  it("simple-expand-child-of" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-child-of"}, "5.0");
  });

  it("simple-expand-concept-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-concept-not-in"}, "5.0");
  });

  it("simple-expand-code-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-code-not-in"}, "5.0");
  });

  it("simple-expand-isa-o2" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-o2"}, "5.0");
  });

  it("simple-expand-isa-c2" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-c2"}, "5.0");
  });

  it("simple-expand-isa-o2c2" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-isa-o2c2"}, "5.0");
  });

  it("simple-expand-prop" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop"}, "5.0");
  });

  it("simple-expand-repeating-prop" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-repeating-prop"}, "5.0");
  });

  it("simple-expand-repeating-prop-values" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-repeating-prop-values"}, "5.0");
  });

  it("simple-expand-regex" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex"}, "5.0");
  });

  it("simple-expand-regex-alt" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex-alt"}, "5.0");
  });

  it("simple-expand-regex2" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex2"}, "5.0");
  });

  it("simple-expand-regexp-prop" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regexp-prop"}, "5.0");
  });

  it("simple-expand-regex-none" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-regex-none"}, "5.0");
  });

  it("simple-expand-prop-exists-true" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-exists-true"}, "5.0");
  });

  it("simple-expand-prop-exists-false" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-exists-false"}, "5.0");
  });

  it("simple-expand-prop-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-prop-not-in"}, "5.0");
  });

  it("simple-validate-prop-exists-true-good" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-true-good"}, "5.0");
  });

  it("simple-validate-prop-exists-true-bad" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-true-bad"}, "5.0");
  });

  it("simple-validate-prop-exists-false-good" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-false-good"}, "5.0");
  });

  it("simple-validate-prop-exists-false-bad" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-exists-false-bad"}, "5.0");
  });

  it("simple-validate-prop-not-in-good" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-not-in-good"}, "5.0");
  });

  it("simple-validate-prop-not-in-bad" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-validate-prop-not-in-bad"}, "5.0");
  });

  it("simple-lookup-1" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-1"}, "5.0");
  });

  it("simple-lookup-2" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-2"}, "5.0");
  });

  it("simple-lookup-zxx" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-zxx"}, "5.0");
  });

  it("simple-lookup-unknown-property" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-unknown-property"}, "5.0");
  });

  it("simple-lookup-only-unknown-property" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-lookup-only-unknown-property"}, "5.0");
  });

  it("simple-expand-unknown-property" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-unknown-property"}, "5.0");
  });

  it("simple-expand-all-count" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-all-count"}, "5.0");
  });

  it("simple-expand-contained" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained"}, "5.0");
  });

  it("simple-expand-contained-nested" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained-nested"}, "5.0");
  });

  it("simple-expand-contained-circular" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-expand-contained-circular"}, "5.0");
  });

  it("simple-subsumes-parent" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-parent"}, "5.0");
  });

  it("simple-subsumes-child" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-child"}, "5.0");
  });

  it("simple-subsumes-equivalent" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-equivalent"}, "5.0");
  });

  it("simple-subsumes-transitive" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-transitive"}, "5.0");
  });

  it("simple-subsumes-siblings" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-siblings"}, "5.0");
  });

  it("simple-subsumes-unrelated" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unrelated"}, "5.0");
  });

  it("simple-subsumes-root" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-root"}, "5.0");
  });

  it("simple-subsumes-unknown-code" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unknown-code"}, "5.0");
  });

  it("simple-subsumes-parent-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-parent-coding"}, "5.0");
  });

  it("simple-subsumes-child-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-child-coding"}, "5.0");
  });

  it("simple-subsumes-equivalent-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-equivalent-coding"}, "5.0");
  });

  it("simple-subsumes-transitive-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-transitive-coding"}, "5.0");
  });

  it("simple-subsumes-siblings-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-siblings-coding"}, "5.0");
  });

  it("simple-subsumes-unrelated-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unrelated-coding"}, "5.0");
  });

  it("simple-subsumes-root-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-root-coding"}, "5.0");
  });

  it("simple-subsumes-unknown-code-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-unknown-code-coding"}, "5.0");
  });

  it("simple-subsumes-no-system" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-no-system"}, "5.0");
  });

  it("simple-subsumes-no-system-coding" + 'R5-cached', async () => {
    await runTest({"suite":"simple-cases","test":"simple-subsumes-no-system-coding"}, "5.0");
  });

});

describe('parameters', () => {
  // Testing out the various expansion parameters that the IG publisher makes use of

  it("parameters-expand-all-hierarchy" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-hierarchy"}, "5.0");
  });

  it("parameters-expand-enum-hierarchy" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-hierarchy"}, "5.0");
  });

  it("parameters-expand-isa-hierarchy" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-hierarchy"}, "5.0");
  });

  it("parameters-expand-all-active" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-active"}, "5.0");
  });

  it("parameters-expand-active-active" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-active-active"}, "5.0");
  });

  it("parameters-expand-inactive-active" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-inactive-active"}, "5.0");
  });

  it("parameters-expand-enum-active" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-active"}, "5.0");
  });

  it("parameters-expand-isa-active" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-active"}, "5.0");
  });

  it("parameters-expand-all-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-inactive"}, "5.0");
  });

  it("parameters-expand-active-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-active-inactive"}, "5.0");
  });

  it("parameters-expand-inactive-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-inactive-inactive"}, "5.0");
  });

  it("parameters-expand-enum-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-inactive"}, "5.0");
  });

  it("parameters-expand-isa-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-inactive"}, "5.0");
  });

  it("parameters-expand-all-designations" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-designations"}, "5.0");
  });

  it("parameters-expand-enum-designations" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-designations"}, "5.0");
  });

  it("parameters-expand-isa-designations" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-designations"}, "5.0");
  });

  it("parameters-expand-all-definitions" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-definitions"}, "5.0");
  });

  it("parameters-expand-enum-definitions" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions"}, "5.0");
  });

  it("parameters-expand-isa-definitions" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-definitions"}, "5.0");
  });

  it("parameters-expand-all-definitions2" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-definitions2"}, "5.0");
  });

  it("parameters-expand-enum-definitions2" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions2"}, "5.0");
  });

  it("parameters-expand-enum-definitions3" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-definitions3"}, "5.0");
  });

  it("parameters-expand-isa-definitions2" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-definitions2"}, "5.0");
  });

  it("parameters-expand-all-property" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-all-property"}, "5.0");
  });

  it("parameters-expand-enum-property" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-enum-property"}, "5.0");
  });

  it("parameters-expand-isa-property" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-isa-property"}, "5.0");
  });

  it("parameters-expand-supplement-none" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-none"}, "5.0");
  });

  it("parameters-expand-supplement-good" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-good"}, "5.0");
  });

  it("parameters-expand-supplement-bad" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-expand-supplement-bad"}, "5.0");
  });

  it("parameters-validate-supplement-none" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-none"}, "5.0");
  });

  it("parameters-validate-supplement-good" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-good"}, "5.0");
  });

  it("parameters-validate-supplement-bad" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-validate-supplement-bad"}, "5.0");
  });

  it("parameters-lookup-supplement-none" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-none"}, "5.0");
  });

  it("parameters-lookup-supplement-good" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-good"}, "5.0");
  });

  it("parameters-lookup-supplement-bad" + 'R5-cached', async () => {
    await runTest({"suite":"parameters","test":"parameters-lookup-supplement-bad"}, "5.0");
  });

});

describe('language', () => {
  // Testing returning language by request, getting the right designation

  it("language-echo-en-none" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-none"}, "5.0");
  });

  it("language-echo-de-none" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-none"}, "5.0");
  });

  it("language-echo-en-multi-none" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-none"}, "5.0");
  });

  it("language-echo-de-multi-none" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-none"}, "5.0");
  });

  it("language-echo-en-en-param" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-param"}, "5.0");
  });

  it("language-echo-en-en-vs" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-vs"}, "5.0");
  });

  it("language-echo-en-en-header" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-header"}, "5.0");
  });

  it("language-echo-en-en-vslang" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-vslang"}, "5.0");
  });

  it("language-echo-en-en-mixed" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-en-mixed"}, "5.0");
  });

  it("language-echo-de-de-param" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-param"}, "5.0");
  });

  it("language-echo-de-de-vs" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-vs"}, "5.0");
  });

  it("language-echo-de-de-header" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-de-header"}, "5.0");
  });

  it("language-echo-en-multi-en-param" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-param"}, "5.0");
  });

  it("language-echo-en-multi-en-vs" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-vs"}, "5.0");
  });

  it("language-echo-en-multi-en-header" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-multi-en-header"}, "5.0");
  });

  it("language-echo-de-multi-de-param" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-param"}, "5.0");
  });

  it("language-echo-de-multi-de-vs" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-vs"}, "5.0");
  });

  it("language-echo-de-multi-de-header" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-header"}, "5.0");
  });

  it("language-echo-de-multi-de-header-unreadable" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-de-multi-de-header-unreadable"}, "5.0");
  });

  it("language-xform-en-multi-de-soft" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-soft"}, "5.0");
  });

  it("language-xform-en-multi-de-hard" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-hard"}, "5.0");
  });

  it("language-lookup-en-multi-none" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-none"}, "5.0");
  });

  it("language-lookup-en-multi-de-header" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-de-header"}, "5.0");
  });

  it("language-lookup-en-multi-de-param" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-lookup-en-multi-de-param"}, "5.0");
  });

  it("language-xform-en-multi-de-default" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-xform-en-multi-de-default"}, "5.0");
  });

  it("language-xform-de-multi-en-soft" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-soft"}, "5.0");
  });

  it("language-xform-de-multi-en-hard" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-hard"}, "5.0");
  });

  it("language-xform-de-multi-en-default" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-xform-de-multi-en-default"}, "5.0");
  });

  it("language-echo-en-designation" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designation"}, "5.0");
  });

  it("language-echo-en-designation-bare" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designation-bare"}, "5.0");
  });

  it("language-echo-en-designations" + 'R5-cached', async () => {
    await runTest({"suite":"language","test":"language-echo-en-designations"}, "5.0");
  });

});

describe('language2', () => {
  // A series of tests that test display name validation for various permutations of languages

  it("validation-right-de-en" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-en"}, "5.0");
  });

  it("validation-right-de-ende-N" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-ende-N"}, "5.0");
  });

  it("validation-right-de-ende" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-ende"}, "5.0");
  });

  it("validation-right-de-none" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-de-none"}, "5.0");
  });

  it("validation-right-en-en" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-en"}, "5.0");
  });

  it("validation-right-en-ende-N" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-ende-N"}, "5.0");
  });

  it("validation-right-en-ende" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-ende"}, "5.0");
  });

  it("validation-right-en-none" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-en-none"}, "5.0");
  });

  it("validation-right-none-en" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-en"}, "5.0");
  });

  it("validation-right-none-ende-N" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-ende-N"}, "5.0");
  });

  it("validation-right-none-ende" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-ende"}, "5.0");
  });

  it("validation-right-none-none" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-right-none-none"}, "5.0");
  });

  it("validation-wrong-de-en" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-en"}, "5.0");
  });

  it("validation-wrong-de-en-bad" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-en-bad"}, "5.0");
  });

  it("validation-wrong-de-ende-N" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-ende-N"}, "5.0");
  });

  it("validation-wrong-de-ende" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-ende"}, "5.0");
  });

  it("validation-wrong-de-none" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-de-none"}, "5.0");
  });

  it("validation-wrong-en-en" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-en"}, "5.0");
  });

  it("validation-wrong-en-ende-N" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-ende-N"}, "5.0");
  });

  it("validation-wrong-en-ende" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-ende"}, "5.0");
  });

  it("validation-wrong-en-none" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-en-none"}, "5.0");
  });

  it("validation-wrong-none-en" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-en"}, "5.0");
  });

  it("validation-wrong-none-ende-N" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-ende-N"}, "5.0");
  });

  it("validation-wrong-none-ende" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-ende"}, "5.0");
  });

  it("validation-wrong-none-none" + 'R5-cached', async () => {
    await runTest({"suite":"language2","test":"validation-wrong-none-none"}, "5.0");
  });

});

describe('global-lang-pack', () => {
  // Global language packs: a language pack (codesystem-supplement-type = lang-pack) marked with codesystem-supplement-global = true is used for the code system it supplements whether or not it is referenced; any other supplement is only used when it is referenced

  it("glp-cs-validate-de" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-de"}, "5.0");
  });

  it("glp-validate-de" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-de"}, "5.0");
  });

  it("glp-validate-nl-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-nl-unreferenced"}, "5.0");
  });

  it("glp-validate-nl-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-validate-nl-referenced"}, "5.0");
  });

  it("glp-cs-validate-nl-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-nl-unreferenced"}, "5.0");
  });

  it("glp-cs-validate-nl-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-nl-referenced"}, "5.0");
  });

  it("glp-lookup-de" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-de"}, "5.0");
  });

  it("glp-lookup-nl-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-nl-unreferenced"}, "5.0");
  });

  it("glp-lookup-other" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-lookup-other"}, "5.0");
  });

  it("glp-expand-de" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-de"}, "5.0");
  });

  it("glp-expand-en" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-en"}, "5.0");
  });

  it("glp-expand-nl-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-nl-unreferenced"}, "5.0");
  });

  it("glp-own-expand-de" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-expand-de"}, "5.0");
  });

  it("glp-own-lookup-de" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-lookup-de"}, "5.0");
  });

  it("glp-own-validate-pack-display-de" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-own-validate-pack-display-de"}, "5.0");
  });

  it("glp-expand-pinned-other-version" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-pinned-other-version"}, "5.0");
  });

  it("glp-expand-pinned-other-version-required" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-expand-pinned-other-version-required"}, "5.0");
  });

  it("glp-cs-validate-pinned-other-version-required" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-pinned-other-version-required"}, "5.0");
  });

  it("glp-cs-validate-server-supplement" + 'R5-cached', async () => {
    await runTest({"suite":"global-lang-pack","test":"glp-cs-validate-server-supplement"}, "5.0");
  });

});

describe('extension-codes', () => {
  // Extension-codes supplements: a code system reserves a code space (codesystem-reservedCodeSpace) for users to define their own codes, and a CodeSystem supplement of type extension-codes defines codes in it, with displays. A global one (codesystem-supplement-global) is used whether or not it is referenced, as if the code system defined the codes; one that is not global is only used when it is referenced. A code in the reserved code space that nothing in scope defines is valid, with the code space's default display (default-display, or User-assigned). In a value set, a reserved code is a member of an include of all of the code system (so its expansion is unclosed) and of an include that lists it; a filter never selects one

  it("ec-lookup-global" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-global"}, "5.0");
  });

  it("ec-lookup-local-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-local-referenced"}, "5.0");
  });

  it("ec-lookup-local-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-local-unreferenced"}, "5.0");
  });

  it("ec-lookup-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-undefined"}, "5.0");
  });

  it("ec-lookup-default-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-default-display"}, "5.0");
  });

  it("ec-validate-global" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global"}, "5.0");
  });

  it("ec-validate-global-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-display"}, "5.0");
  });

  it("ec-validate-global-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-wrong-display"}, "5.0");
  });

  it("ec-validate-global-wrong-display-lenient" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-wrong-display-lenient"}, "5.0");
  });

  it("ec-validate-local-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced"}, "5.0");
  });

  it("ec-validate-local-referenced-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced-display"}, "5.0");
  });

  it("ec-validate-local-referenced-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-referenced-wrong-display"}, "5.0");
  });

  it("ec-validate-local-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-local-unreferenced"}, "5.0");
  });

  it("ec-validate-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-undefined"}, "5.0");
  });

  it("ec-validate-default-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-default-display"}, "5.0");
  });

  it("ec-validate-outside" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-outside"}, "5.0");
  });

  it("ec-validate-supplement-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-supplement-display"}, "5.0");
  });

  it("ec-expand-enumerated" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-enumerated"}, "5.0");
  });

  it("ec-expand-enumerated-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-enumerated-referenced"}, "5.0");
  });

  it("ec-expand-all" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-expand-all"}, "5.0");
  });

  it("ec-validate-global-referenced-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-referenced-wrong-display"}, "5.0");
  });

  it("ec-validate-global-referenced-wrong-display-lenient" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-validate-global-referenced-wrong-display-lenient"}, "5.0");
  });

  it("ec-lookup-global-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-lookup-global-referenced"}, "5.0");
  });

  it("ec-vs-validate-all-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-all-undefined"}, "5.0");
  });

  it("ec-vs-validate-listed-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-listed-undefined"}, "5.0");
  });

  it("ec-vs-validate-listed-a2" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-listed-a2"}, "5.0");
  });

  it("ec-vs-expand-concept-in" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-concept-in"}, "5.0");
  });

  it("ec-vs-validate-concept-in-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-concept-in-undefined"}, "5.0");
  });

  it("ec-vs-expand-concept-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-concept-not-in"}, "5.0");
  });

  it("ec-vs-validate-concept-not-in-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-concept-not-in-undefined"}, "5.0");
  });

  it("ec-vs-expand-code-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-code-not-in"}, "5.0");
  });

  it("ec-vs-validate-code-not-in-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-code-not-in-undefined"}, "5.0");
  });

  it("ec-vs-expand-is-not-a" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-is-not-a"}, "5.0");
  });

  it("ec-vs-validate-is-not-a-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-is-not-a-undefined"}, "5.0");
  });

  it("ec-vs-expand-regex" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-expand-regex"}, "5.0");
  });

  it("ec-vs-validate-regex-undefined" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes","test":"ec-vs-validate-regex-undefined"}, "5.0");
  });

});

describe('extension-codes-3166', () => {
  // Extension-codes supplements for ISO 3166, whose user-assigned codes are its reserved code space. In the tx.fhir.org mode, since no general suite tests ISO 3166

  it("ec-3166-validate-global" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-global"}, "5.0");
  });

  it("ec-3166-validate-global-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-global-wrong-display"}, "5.0");
  });

  it("ec-3166-validate-local-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-local-referenced"}, "5.0");
  });

  it("ec-3166-validate-local-referenced-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-validate-local-referenced-wrong-display"}, "5.0");
  });

  it("ec-3166-expand" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-expand"}, "5.0");
  });

  it("ec-3166-expand-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"extension-codes-3166","test":"ec-3166-expand-referenced"}, "5.0");
  });

});

describe('extensions', () => {
  // Testing proper handling of extensions, which depends on the extension

  it("extensions-echo-all" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-all"}, "5.0");
  });

  it("extensions-echo-enumerated" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-enumerated"}, "5.0");
  });

  it("extensions-echo-bad-supplement" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"extensions-echo-bad-supplement"}, "5.0");
  });

  it("validate-code-bad-supplement" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-code-bad-supplement"}, "5.0");
  });

  it("validate-coding-bad-supplement" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-bad-supplement"}, "5.0");
  });

  it("validate-coding-bad-supplement-url" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-bad-supplement-url"}, "5.0");
  });

  it("validate-codeableconcept-bad-supplement" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-codeableconcept-bad-supplement"}, "5.0");
  });

  it("validate-coding-good-supplement" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-good-supplement"}, "5.0");
  });

  it("validate-coding-good2-supplement" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-coding-good2-supplement"}, "5.0");
  });

  it("validate-code-inactive-display-lenient" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive-display-lenient"}, "5.0");
  });

  it("validate-code-inactive-display-notlenient" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive-display-notlenient"}, "5.0");
  });

  it("validate-code-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-code-inactive"}, "5.0");
  });

  it("lookup-supplements-hierarchy-child" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"lookup-supplements-hierarchy-child"}, "5.0");
  });

  it("lookup-supplements-hierarchy-grandchild" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"lookup-supplements-hierarchy-grandchild"}, "5.0");
  });

  it("validate-supplements-grandchild-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-supplements-grandchild-wrong-display"}, "5.0");
  });

  it("validate-supplement-nolang-display" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-display"}, "5.0");
  });

  it("validate-supplement-nolang-designation" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-designation"}, "5.0");
  });

  it("validate-supplement-nolang-other-lang" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-nolang-other-lang"}, "5.0");
  });

  it("expand-supplement-prop" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-prop"}, "5.0");
  });

  it("expand-supplement-prop-base" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-prop-base"}, "5.0");
  });

  it("validate-supplement-prop-base-code5" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-prop-base-code5"}, "5.0");
  });

  it("validate-supplement-prop-base-code4" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"validate-supplement-prop-base-code4"}, "5.0");
  });

  it("expand-supplement-version" + 'R5-cached', async () => {
    await runTest({"suite":"extensions","test":"expand-supplement-version"}, "5.0");
  });

});

describe('validation', () => {
  // Testing various validation parameter combinations

  it("validation-simple-code-good" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good"}, "5.0");
  });

  it("validation-simple-child-of-child" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-child-of-child"}, "5.0");
  });

  it("validation-simple-child-of-grandchild" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-child-of-grandchild"}, "5.0");
  });

  it("validation-simple-concept-not-in-listed" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-concept-not-in-listed"}, "5.0");
  });

  it("validation-simple-concept-not-in-child-of-listed" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-concept-not-in-child-of-listed"}, "5.0");
  });

  it("validation-simple-code-not-in-listed" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-not-in-listed"}, "5.0");
  });

  it("validation-simple-code-not-in-other" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-not-in-other"}, "5.0");
  });

  it("validation-simple-code-implied-good" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-implied-good"}, "5.0");
  });

  it("validation-simple-coding-good" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good"}, "5.0");
  });

  it("validation-simple-codeableconcept-good" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good"}, "5.0");
  });

  it("validation-simple-code-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-code"}, "5.0");
  });

  it("validation-simple-code-implied-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-implied-bad-code"}, "5.0");
  });

  it("validation-simple-coding-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-code"}, "5.0");
  });

  it("validation-simple-coding-bad-code-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-code-inactive"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-code"}, "5.0");
  });

  it("validation-simple-code-bad-valueSet" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-valueSet"}, "5.0");
  });

  it("validation-simple-coding-bad-valueSet" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-valueSet"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-valueSet" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-valueSet"}, "5.0");
  });

  it("validation-simple-code-bad-import" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-import"}, "5.0");
  });

  it("validation-simple-coding-bad-import" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-import"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-import" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-import"}, "5.0");
  });

  it("validation-simple-code-bad-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-system"}, "5.0");
  });

  it("validation-simple-coding-bad-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system"}, "5.0");
  });

  it("validation-simple-codeableconcept-unknown-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-unknown-system"}, "5.0");
  });

  it("validation-simple-coding-bad-system2" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system2"}, "5.0");
  });

  it("validation-simple-coding-bad-system-local" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-system-local"}, "5.0");
  });

  it("validation-simple-coding-no-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-no-system"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-system"}, "5.0");
  });

  it("validation-simple-code-good-display" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-display"}, "5.0");
  });

  it("validation-simple-coding-good-display" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-display"}, "5.0");
  });

  it("validation-simple-codeableconcept-good-display" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-display"}, "5.0");
  });

  it("validation-simple-code-bad-display-lenient" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-lenient"}, "5.0");
  });

  it("validation-simple-code-bad-display-notlenient" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-notlenient"}, "5.0");
  });

  it("validation-simple-code-bad-display-ws" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-ws"}, "5.0");
  });

  it("validation-simple-coding-bad-display" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-display"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-display" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-display"}, "5.0");
  });

  it("validation-simple-code-bad-display-warning" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-display-warning"}, "5.0");
  });

  it("validation-simple-coding-bad-display-warning" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-display-warning"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-display-warning" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-display-warning"}, "5.0");
  });

  it("validation-simple-code-good-language" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-language"}, "5.0");
  });

  it("validation-simple-coding-good-language" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-language"}, "5.0");
  });

  it("validation-simple-codeableconcept-good-language" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-language"}, "5.0");
  });

  it("validation-simple-code-bad-language" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-language"}, "5.0");
  });

  it("validation-simple-code-good-regex" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-regex"}, "5.0");
  });

  it("validation-simple-code-bad-regex" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-regex"}, "5.0");
  });

  it("validation-simple-code-regex-none" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-regex-none"}, "5.0");
  });

  it("validation-simple-coding-bad-language" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language"}, "5.0");
  });

  it("validation-simple-coding-bad-language-header" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-header"}, "5.0");
  });

  it("validation-simple-coding-bad-language-vs" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-vs"}, "5.0");
  });

  it("validation-simple-coding-bad-language-vslang" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-vslang"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-language" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-language"}, "5.0");
  });

  it("validation-simple-code-good-language-none" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-good-language-none"}, "5.0");
  });

  it("validation-simple-code-bad-language-none" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-code-bad-language-none"}, "5.0");
  });

  it("validation-simple-coding-good-language-none" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-good-language-none"}, "5.0");
  });

  it("validation-simple-coding-bad-language-none" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-coding-bad-language-none"}, "5.0");
  });

  it("validation-simple-codeableconcept-good-language-none" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-good-language-none"}, "5.0");
  });

  it("validation-simple-codeableconcept-bad-language-none" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-simple-codeableconcept-bad-language-none"}, "5.0");
  });

  it("validation-complex-codeableconcept-full" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-complex-codeableconcept-full"}, "5.0");
  });

  it("validation-complex-codeableconcept-vsonly" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-complex-codeableconcept-vsonly"}, "5.0");
  });

  it("validation-cs-code-good" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-cs-code-good"}, "5.0");
  });

  it("validation-cs-code-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-cs-code-bad-code"}, "5.0");
  });

  it("validation-contained-good" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-contained-good"}, "5.0");
  });

  it("validation-contained-bad" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-contained-bad"}, "5.0");
  });

  it("validation-contained-nested" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-contained-nested"}, "5.0");
  });

  it("validation-missing-vs-code-no-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-code-no-system"}, "5.0");
  });

  it("validation-missing-vs-system-no-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-system-no-code"}, "5.0");
  });

  it("validation-missing-vs-nothing" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-nothing"}, "5.0");
  });

  it("validation-missing-vs-coding-no-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-no-code"}, "5.0");
  });

  it("validation-missing-vs-coding-display-only" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-display-only"}, "5.0");
  });

  it("validation-missing-vs-cc-no-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-system"}, "5.0");
  });

  it("validation-missing-vs-cc-no-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-code"}, "5.0");
  });

  it("validation-missing-vs-cc-text-only" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-text-only"}, "5.0");
  });

  it("validation-missing-vs-cc-mixed" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-mixed"}, "5.0");
  });

  it("validation-missing-cs-code-no-url" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-code-no-url"}, "5.0");
  });

  it("validation-missing-cs-url-no-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-url-no-code"}, "5.0");
  });

  it("validation-missing-cs-nothing" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-nothing"}, "5.0");
  });

  it("validation-missing-cs-coding-no-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-coding-no-code"}, "5.0");
  });

  it("validation-missing-cs-coding-no-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-coding-no-system"}, "5.0");
  });

  it("validation-missing-cs-cc-no-system" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-cc-no-system"}, "5.0");
  });

  it("validation-missing-cs-cc-no-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-cs-cc-no-code"}, "5.0");
  });

  it("validation-missing-vs-coding-no-system-infer" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-coding-no-system-infer"}, "5.0");
  });

  it("validation-missing-vs-cc-no-system-infer" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-missing-vs-cc-no-system-infer"}, "5.0");
  });

  it("validation-vn-cs-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-code"}, "5.0");
  });

  it("validation-vn-cs-coding" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding"}, "5.0");
  });

  it("validation-vn-cs-cc" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-cc"}, "5.0");
  });

  it("validation-vn-cs-coding-version-param" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding-version-param"}, "5.0");
  });

  it("validation-vn-cs-coding-versioned" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-cs-coding-versioned"}, "5.0");
  });

  it("validation-vn-vs-code" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-code"}, "5.0");
  });

  it("validation-vn-vs-coding" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding"}, "5.0");
  });

  it("validation-vn-vs-cc" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-cc"}, "5.0");
  });

  it("validation-vn-vs-coding-versioned" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-versioned"}, "5.0");
  });

  it("validation-vn-vs-coding-pinned" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-pinned"}, "5.0");
  });

  it("validation-vn-vs-coding-force" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-force"}, "5.0");
  });

  it("validation-vn-vs-coding-default" + 'R5-cached', async () => {
    await runTest({"suite":"validation","test":"validation-vn-vs-coding-default"}, "5.0");
  });

});

describe('version', () => {
  // Testing various version issues. There's two versions of a code system, and three value sets that select different versions

  it("version-simple-code-bad-version1" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-simple-code-bad-version1"}, "5.0");
  });

  it("version-simple-coding-bad-version1" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-simple-coding-bad-version1"}, "5.0");
  });

  it("version-simple-codeableconcept-bad-version1" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-bad-version1"}, "5.0");
  });

  it("version-simple-codeableconcept-bad-version2" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-bad-version2"}, "5.0");
  });

  it("version-simple-code-good-version" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-simple-code-good-version"}, "5.0");
  });

  it("version-simple-coding-good-version" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-simple-coding-good-version"}, "5.0");
  });

  it("version-simple-codeableconcept-good-version" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-simple-codeableconcept-good-version"}, "5.0");
  });

  it("version-version-profile-none" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-version-profile-none"}, "5.0");
  });

  it("version-version-profile-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"version-version-profile-default"}, "5.0");
  });

  it("validation-version-profile-coding" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"validation-version-profile-coding"}, "5.0");
  });

  it("coding-vnn-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn"}, "5.0");
  });

  it("coding-v10-vs1w" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w"}, "5.0");
  });

  it("coding-v10-vs1wb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb"}, "5.0");
  });

  it("coding-v10-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10"}, "5.0");
  });

  it("coding-v10-vs20" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20"}, "5.0");
  });

  it("coding-v10-vsbb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb"}, "5.0");
  });

  it("coding-v10-vsbb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb"}, "5.0");
  });

  it("coding-v10-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn"}, "5.0");
  });

  it("coding-vbb-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10"}, "5.0");
  });

  it("coding-vbb-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn"}, "5.0");
  });

  it("coding-vnn-vs1w" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w"}, "5.0");
  });

  it("coding-vnn-vs1wb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb"}, "5.0");
  });

  it("coding-vnn-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10"}, "5.0");
  });

  it("coding-vnn-vsbb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb"}, "5.0");
  });

  it("coding-vnn-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default"}, "5.0");
  });

  it("coding-v10-vs1w-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-default"}, "5.0");
  });

  it("coding-v10-vs1wb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-default"}, "5.0");
  });

  it("coding-v10-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-default"}, "5.0");
  });

  it("coding-v10-vs20-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-default"}, "5.0");
  });

  it("coding-v10-vsbb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-default"}, "5.0");
  });

  it("coding-v10-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-default"}, "5.0");
  });

  it("coding-vbb-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-default"}, "5.0");
  });

  it("coding-vbb-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-default"}, "5.0");
  });

  it("coding-vnn-vs1w-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-default"}, "5.0");
  });

  it("coding-vnn-vs1wb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-default"}, "5.0");
  });

  it("coding-vnn-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-default"}, "5.0");
  });

  it("coding-vnn-vsbb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-default"}, "5.0");
  });

  it("coding-vnn-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-check"}, "5.0");
  });

  it("coding-v10-vs1w-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-check"}, "5.0");
  });

  it("coding-v10-vs1wb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-check"}, "5.0");
  });

  it("coding-v10-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-check"}, "5.0");
  });

  it("coding-v10-vs20-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-check"}, "5.0");
  });

  it("coding-v10-vsbb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-check"}, "5.0");
  });

  it("coding-v10-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-check"}, "5.0");
  });

  it("coding-vbb-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-check"}, "5.0");
  });

  it("coding-vbb-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-check"}, "5.0");
  });

  it("coding-vnn-vs1w-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-check"}, "5.0");
  });

  it("coding-vnn-vs1wb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-check"}, "5.0");
  });

  it("coding-vnn-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-check"}, "5.0");
  });

  it("coding-vnn-vsbb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-check"}, "5.0");
  });

  it("coding-vnn-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force"}, "5.0");
  });

  it("coding-v10-vs1w-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1w-force"}, "5.0");
  });

  it("coding-v10-vs1wb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs1wb-force"}, "5.0");
  });

  it("coding-v10-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs10-force"}, "5.0");
  });

  it("coding-v10-vs20-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vs20-force"}, "5.0");
  });

  it("coding-v10-vsbb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsbb-force"}, "5.0");
  });

  it("coding-v10-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-v10-vsnn-force"}, "5.0");
  });

  it("coding-vbb-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vs10-force"}, "5.0");
  });

  it("coding-vbb-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vbb-vsnn-force"}, "5.0");
  });

  it("coding-vnn-vs1w-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1w-force"}, "5.0");
  });

  it("coding-vnn-vs1wb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs1wb-force"}, "5.0");
  });

  it("coding-vnn-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vs10-force"}, "5.0");
  });

  it("coding-vnn-vsbb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsbb-force"}, "5.0");
  });

  it("codeableconcept-vnn-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn"}, "5.0");
  });

  it("codeableconcept-v10-vs1w" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w"}, "5.0");
  });

  it("codeableconcept-v10-vs1wb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb"}, "5.0");
  });

  it("codeableconcept-v10-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10"}, "5.0");
  });

  it("codeableconcept-v10-vs20" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20"}, "5.0");
  });

  it("codeableconcept-v10-vsbb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb"}, "5.0");
  });

  it("codeableconcept-v10-vsbb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb"}, "5.0");
  });

  it("codeableconcept-v10-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn"}, "5.0");
  });

  it("codeableconcept-vbb-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10"}, "5.0");
  });

  it("codeableconcept-vbb-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn"}, "5.0");
  });

  it("codeableconcept-vnn-vs1w" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w"}, "5.0");
  });

  it("codeableconcept-vnn-vs1wb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb"}, "5.0");
  });

  it("codeableconcept-vnn-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10"}, "5.0");
  });

  it("codeableconcept-vnn-vsbb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb"}, "5.0");
  });

  it("codeableconcept-vnn-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-default"}, "5.0");
  });

  it("codeableconcept-v10-vs1w-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-default"}, "5.0");
  });

  it("codeableconcept-v10-vs1wb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-default"}, "5.0");
  });

  it("codeableconcept-v10-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-default"}, "5.0");
  });

  it("codeableconcept-v10-vs20-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-default"}, "5.0");
  });

  it("codeableconcept-v10-vsbb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-default"}, "5.0");
  });

  it("codeableconcept-v10-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-default"}, "5.0");
  });

  it("codeableconcept-vbb-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-default"}, "5.0");
  });

  it("codeableconcept-vbb-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-default"}, "5.0");
  });

  it("codeableconcept-vnn-vs1w-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-default"}, "5.0");
  });

  it("codeableconcept-vnn-vs1wb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-default"}, "5.0");
  });

  it("codeableconcept-vnn-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-default"}, "5.0");
  });

  it("codeableconcept-vnn-vsbb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-default"}, "5.0");
  });

  it("codeableconcept-vnn-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-check"}, "5.0");
  });

  it("codeableconcept-v10-vs1w-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-check"}, "5.0");
  });

  it("codeableconcept-v10-vs1wb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-check"}, "5.0");
  });

  it("codeableconcept-v10-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-check"}, "5.0");
  });

  it("codeableconcept-v10-vs20-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-check"}, "5.0");
  });

  it("codeableconcept-v10-vsbb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-check"}, "5.0");
  });

  it("codeableconcept-v10-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-check"}, "5.0");
  });

  it("codeableconcept-vbb-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-check"}, "5.0");
  });

  it("codeableconcept-vbb-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-check"}, "5.0");
  });

  it("codeableconcept-vnn-vs1w-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-check"}, "5.0");
  });

  it("codeableconcept-vnn-vs1wb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-check"}, "5.0");
  });

  it("codeableconcept-vnn-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-check"}, "5.0");
  });

  it("codeableconcept-vnn-vsbb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-check"}, "5.0");
  });

  it("codeableconcept-vnn-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsnn-force"}, "5.0");
  });

  it("codeableconcept-v10-vs1w-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1w-force"}, "5.0");
  });

  it("codeableconcept-v10-vs1wb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs1wb-force"}, "5.0");
  });

  it("codeableconcept-v10-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs10-force"}, "5.0");
  });

  it("codeableconcept-v10-vs20-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vs20-force"}, "5.0");
  });

  it("codeableconcept-v10-vsbb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsbb-force"}, "5.0");
  });

  it("codeableconcept-v10-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-v10-vsnn-force"}, "5.0");
  });

  it("codeableconcept-vbb-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vs10-force"}, "5.0");
  });

  it("codeableconcept-vbb-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vbb-vsnn-force"}, "5.0");
  });

  it("codeableconcept-vnn-vs1w-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1w-force"}, "5.0");
  });

  it("codeableconcept-vnn-vs1wb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs1wb-force"}, "5.0");
  });

  it("codeableconcept-vnn-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vs10-force"}, "5.0");
  });

  it("codeableconcept-vnn-vsbb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"codeableconcept-vnn-vsbb-force"}, "5.0");
  });

  it("code-vnn-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn"}, "5.0");
  });

  it("code-v10-vs1w" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w"}, "5.0");
  });

  it("code-v10-vs1wb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb"}, "5.0");
  });

  it("code-v10-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10"}, "5.0");
  });

  it("code-v10-vs20" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20"}, "5.0");
  });

  it("code-v10-vsbb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb"}, "5.0");
  });

  it("code-v10-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn"}, "5.0");
  });

  it("code-vbb-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10"}, "5.0");
  });

  it("code-vbb-vsnn" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn"}, "5.0");
  });

  it("code-vnn-vs1w" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w"}, "5.0");
  });

  it("code-vnn-vs1wb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb"}, "5.0");
  });

  it("code-vnn-vs10" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10"}, "5.0");
  });

  it("code-vnn-vsbb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb"}, "5.0");
  });

  it("code-vnn-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-default"}, "5.0");
  });

  it("code-v10-vs1w-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-default"}, "5.0");
  });

  it("code-v10-vs1wb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-default"}, "5.0");
  });

  it("code-v10-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-default"}, "5.0");
  });

  it("code-v10-vs20-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-default"}, "5.0");
  });

  it("code-v10-vsbb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-default"}, "5.0");
  });

  it("code-v10-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-default"}, "5.0");
  });

  it("code-vbb-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-default"}, "5.0");
  });

  it("code-vbb-vsnn-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-default"}, "5.0");
  });

  it("code-vnn-vs1wb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-default"}, "5.0");
  });

  it("code-vnn-vs10-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-default"}, "5.0");
  });

  it("code-vnn-vsbb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-default"}, "5.0");
  });

  it("code-vnn-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-check"}, "5.0");
  });

  it("code-v10-vs1w-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-check"}, "5.0");
  });

  it("code-v10-vs1wb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-check"}, "5.0");
  });

  it("code-v10-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-check"}, "5.0");
  });

  it("code-v10-vs20-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-check"}, "5.0");
  });

  it("code-v10-vsbb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-check"}, "5.0");
  });

  it("code-v10-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-check"}, "5.0");
  });

  it("code-vbb-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-check"}, "5.0");
  });

  it("code-vbb-vsnn-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-check"}, "5.0");
  });

  it("code-vnn-vs1w-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w-check"}, "5.0");
  });

  it("code-vnn-vs1wb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-check"}, "5.0");
  });

  it("code-vnn-vs10-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-check"}, "5.0");
  });

  it("code-vnn-vsbb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-check"}, "5.0");
  });

  it("code-vnn-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsnn-force"}, "5.0");
  });

  it("code-v10-vs1w-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1w-force"}, "5.0");
  });

  it("code-v10-vs1wb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs1wb-force"}, "5.0");
  });

  it("code-v10-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs10-force"}, "5.0");
  });

  it("code-v10-vs20-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vs20-force"}, "5.0");
  });

  it("code-v10-vsbb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vsbb-force"}, "5.0");
  });

  it("code-v10-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-v10-vsnn-force"}, "5.0");
  });

  it("code-vbb-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vbb-vs10-force"}, "5.0");
  });

  it("code-vbb-vsnn-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vbb-vsnn-force"}, "5.0");
  });

  it("code-vnn-vs1w-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1w-force"}, "5.0");
  });

  it("code-vnn-vs1wb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs1wb-force"}, "5.0");
  });

  it("code-vnn-vs10-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vs10-force"}, "5.0");
  });

  it("code-vnn-vsbb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsbb-force"}, "5.0");
  });

  it("code-vnn-vsmix-1" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsmix-1"}, "5.0");
  });

  it("code-vnn-vsmix-2" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"code-vnn-vsmix-2"}, "5.0");
  });

  it("vs-expand-all-v" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v"}, "5.0");
  });

  it("vs-expand-all-v1" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1"}, "5.0");
  });

  it("vs-expand-all-v2" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2"}, "5.0");
  });

  it("vs-expand-v-mixed" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed"}, "5.0");
  });

  it("vs-expand-v-n-request" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-request"}, "5.0");
  });

  it("vs-expand-v-w" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w"}, "5.0");
  });

  it("vs-expand-v-wb" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb"}, "5.0");
  });

  it("vs-expand-v1" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1"}, "5.0");
  });

  it("vs-expand-v2" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2"}, "5.0");
  });

  it("vs-expand-all-v-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-force"}, "5.0");
  });

  it("vs-expand-all-v1-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-force"}, "5.0");
  });

  it("vs-expand-all-v2-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-force"}, "5.0");
  });

  it("vs-expand-v-mixed-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-force"}, "5.0");
  });

  it("vs-expand-v-n-force-request" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-request"}, "5.0");
  });

  it("vs-expand-v-w-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-force"}, "5.0");
  });

  it("vs-expand-v-wb-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-force"}, "5.0");
  });

  it("vs-expand-v1-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-force"}, "5.0");
  });

  it("vs-expand-v2-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-force"}, "5.0");
  });

  it("vs-expand-stale-import" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-stale-import"}, "5.0");
  });

  it("vs-expand-stale-import-force" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-stale-import-force"}, "5.0");
  });

  it("vs-expand-all-v-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-default"}, "5.0");
  });

  it("vs-expand-all-v1-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-default"}, "5.0");
  });

  it("vs-expand-all-v2-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-default"}, "5.0");
  });

  it("vs-expand-v-mixed-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-default"}, "5.0");
  });

  it("vs-expand-v-n-default-request" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-request"}, "5.0");
  });

  it("vs-expand-v-w-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-default"}, "5.0");
  });

  it("vs-expand-v-wb-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-default"}, "5.0");
  });

  it("vs-expand-v1-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-default"}, "5.0");
  });

  it("vs-expand-v2-default" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-default"}, "5.0");
  });

  it("vs-expand-all-v-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v-check"}, "5.0");
  });

  it("vs-expand-all-v1-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v1-check"}, "5.0");
  });

  it("vs-expand-all-v2-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-all-v2-check"}, "5.0");
  });

  it("vs-expand-v-mixed-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-mixed-check"}, "5.0");
  });

  it("vs-expand-v-n-check-request" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-check-request"}, "5.0");
  });

  it("vs-expand-v-w-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-w-check"}, "5.0");
  });

  it("vs-expand-v-wb-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-wb-check"}, "5.0");
  });

  it("vs-expand-v1-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v1-check"}, "5.0");
  });

  it("vs-expand-v2-check" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v2-check"}, "5.0");
  });

  it("vs-expand-versionless" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-versionless"}, "5.0");
  });

  it("vs-expand-v-n-default-repeated" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-repeated"}, "5.0");
  });

  it("coding-vnn-vsnn-default-repeated" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default-repeated"}, "5.0");
  });

  it("vs-expand-v-n-default-multiple" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-default-multiple"}, "5.0");
  });

  it("coding-vnn-vsnn-default-multiple" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-default-multiple"}, "5.0");
  });

  it("vs-expand-v-n-force-repeated" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-repeated"}, "5.0");
  });

  it("coding-vnn-vsnn-force-repeated" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force-repeated"}, "5.0");
  });

  it("vs-expand-v-n-force-multiple" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"vs-expand-v-n-force-multiple"}, "5.0");
  });

  it("coding-vnn-vsnn-force-multiple" + 'R5-cached', async () => {
    await runTest({"suite":"version","test":"coding-vnn-vsnn-force-multiple"}, "5.0");
  });

});

describe('overload', () => {
  // A set of tests that test out handling of value sets that cross versions of the same code system

  it("expand-all" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-all"}, "5.0");
  });

  it("expand-all-versioned" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-all-versioned"}, "5.0");
  });

  it("expand-all-merged" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-all-merged"}, "5.0");
  });

  it("expand-enum-good" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-enum-good"}, "5.0");
  });

  it("expand-enum-bad" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-enum-bad"}, "5.0");
  });

  it("expand-exclude" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-exclude"}, "5.0");
  });

  it("expand-exclude-versioned" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-versioned"}, "5.0");
  });

  it("expand-exclude-merged" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-merged"}, "5.0");
  });

  it("validate-all-good" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-all-good"}, "5.0");
  });

  it("validate-all-good2" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-all-good2"}, "5.0");
  });

  it("validate-all-good3" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-all-good3"}, "5.0");
  });

  it("validate-all-good4" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-all-good4"}, "5.0");
  });

  it("validate-all-bad2" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-all-bad2"}, "5.0");
  });

  it("validate-all-bad2v" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-all-bad2v"}, "5.0");
  });

  it("expand-all-sysver" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-all-sysver"}, "5.0");
  });

  it("expand-exclude-enum" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-exclude-enum"}, "5.0");
  });

  it("expand-mixed" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"expand-mixed"}, "5.0");
  });

  it("validate-bad-enum-code1" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-bad-enum-code1"}, "5.0");
  });

  it("validate-bad-exclude-code1" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-bad-exclude-code1"}, "5.0");
  });

  it("validate-bad-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-bad-unknown"}, "5.0");
  });

  it("validate-v1code2-wrongdisplay" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-v1code2-wrongdisplay"}, "5.0");
  });

  it("validate-bad-v1code4" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-bad-v1code4"}, "5.0");
  });

  it("validate-bad-v2code3" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-bad-v2code3"}, "5.0");
  });

  it("validate-good-code2-v1display" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-good-code2-v1display"}, "5.0");
  });

  it("validate-good-enum-code3" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-good-enum-code3"}, "5.0");
  });

  it("validate-good-exclude-code4" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-good-exclude-code4"}, "5.0");
  });

  it("validate-good-v1code1" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-good-v1code1"}, "5.0");
  });

  it("validate-good-v1code2-display" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-good-v1code2-display"}, "5.0");
  });

  it("validate-good2a" + 'R5-cached', async () => {
    await runTest({"suite":"overload","test":"validate-good2a"}, "5.0");
  });

});

describe('fragment', () => {
  // Testing handling a code system fragment

  it("fragment-expansion" + 'R5-cached', async () => {
    await runTest({"suite":"fragment","test":"fragment-expansion"}, "5.0");
  });

  it("validation-fragment-code-good" + 'R5-cached', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-code-good"}, "5.0");
  });

  it("validation-fragment-coding-good" + 'R5-cached', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-coding-good"}, "5.0");
  });

  it("validation-fragment-codeableconcept-good" + 'R5-cached', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-codeableconcept-good"}, "5.0");
  });

  it("validation-fragment-code-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-code-bad-code"}, "5.0");
  });

  it("validation-fragment-coding-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-coding-bad-code"}, "5.0");
  });

  it("validation-fragment-codeableconcept-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"fragment","test":"validation-fragment-codeableconcept-bad-code"}, "5.0");
  });

});

describe('big', () => {
  // Testing handling a big code system

  it("big-echo-no-limit" + 'R5-cached', async () => {
    await runTest({"suite":"big","test":"big-echo-no-limit"}, "5.0");
  });

  it("big-echo-zero-fifty-limit" + 'R5-cached', async () => {
    await runTest({"suite":"big","test":"big-echo-zero-fifty-limit"}, "5.0");
  });

  it("big-echo-fifty-fifty-limit" + 'R5-cached', async () => {
    await runTest({"suite":"big","test":"big-echo-fifty-fifty-limit"}, "5.0");
  });

  it("big-circle-bang" + 'R5-cached', async () => {
    await runTest({"suite":"big","test":"big-circle-bang"}, "5.0");
  });

  it("big-circle-validate" + 'R5-cached', async () => {
    await runTest({"suite":"big","test":"big-circle-validate"}, "5.0");
  });

});

describe('other', () => {
  // Misc tests based on issues submitted by users

  it("dual-filter" + 'R5-cached', async () => {
    await runTest({"suite":"other","test":"dual-filter"}, "5.0");
  });

  it("validation-dual-filter-in" + 'R5-cached', async () => {
    await runTest({"suite":"other","test":"validation-dual-filter-in"}, "5.0");
  });

  it("validation-dual-filter-out" + 'R5-cached', async () => {
    await runTest({"suite":"other","test":"validation-dual-filter-out"}, "5.0");
  });

});

describe('errors', () => {
  // Testing Various Error Conditions

  it("unknown-system1" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"unknown-system1"}, "5.0");
  });

  it("unknown-system2" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"unknown-system2"}, "5.0");
  });

  it("unknown-system-version" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"unknown-system-version"}, "5.0");
  });

  it("broken-filter-validate" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"broken-filter-validate"}, "5.0");
  });

  it("broken-filter2-validate" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"broken-filter2-validate"}, "5.0");
  });

  it("broken-filter-expand" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"broken-filter-expand"}, "5.0");
  });

  it("filter-modifier-expand" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"filter-modifier-expand"}, "5.0");
  });

  it("combination-ok" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"combination-ok"}, "5.0");
  });

  it("combination-bad" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"combination-bad"}, "5.0");
  });

  it("infer-unknown-system" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"infer-unknown-system"}, "5.0");
  });

  it("infer-unknown-system-import" + 'R5-cached', async () => {
    await runTest({"suite":"errors","test":"infer-unknown-system-import"}, "5.0");
  });

});

describe('deprecated', () => {
  // Testing Deprecated+Withdrawn warnings

  it("withdrawn" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"withdrawn"}, "5.0");
  });

  it("not-withdrawn" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"not-withdrawn"}, "5.0");
  });

  it("withdrawn-validate" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"withdrawn-validate"}, "5.0");
  });

  it("not-withdrawn-validate" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"not-withdrawn-validate"}, "5.0");
  });

  it("experimental" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"experimental"}, "5.0");
  });

  it("experimental-validate" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"experimental-validate"}, "5.0");
  });

  it("draft" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"draft"}, "5.0");
  });

  it("draft-validate" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"draft-validate"}, "5.0");
  });

  it("vs-deprecation" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"vs-deprecation"}, "5.0");
  });

  it("deprecating-validate" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"deprecating-validate"}, "5.0");
  });

  it("deprecating-validate-2" + 'R5-cached', async () => {
    await runTest({"suite":"deprecated","test":"deprecating-validate-2"}, "5.0");
  });

});

describe('notSelectable', () => {
  // Testing notSelectable

  it("notSelectable-prop-all" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-all"}, "5.0");
  });

  it("notSelectable-noprop-all" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-all"}, "5.0");
  });

  it("notSelectable-reprop-all" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-all"}, "5.0");
  });

  it("notSelectable-unprop-all" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-all"}, "5.0");
  });

  it("notSelectable-prop-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true"}, "5.0");
  });

  it("notSelectable-prop-trueUC" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-trueUC"}, "5.0");
  });

  it("notSelectable-noprop-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true"}, "5.0");
  });

  it("notSelectable-reprop-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true"}, "5.0");
  });

  it("notSelectable-unprop-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true"}, "5.0");
  });

  it("notSelectable-prop-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false"}, "5.0");
  });

  it("notSelectable-noprop-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false"}, "5.0");
  });

  it("notSelectable-reprop-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false"}, "5.0");
  });

  it("notSelectable-unprop-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false"}, "5.0");
  });

  it("notSelectable-prop-in" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in"}, "5.0");
  });

  it("notSelectable-prop-out" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out"}, "5.0");
  });

  it("notSelectable-prop-true-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true"}, "5.0");
  });

  it("notSelectable-prop-trueUC-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-trueUC-true"}, "5.0");
  });

  it("notSelectable-prop-in-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-true"}, "5.0");
  });

  it("notSelectable-prop-out-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-true"}, "5.0");
  });

  it("notSelectable-noprop-true-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-true"}, "5.0");
  });

  it("notSelectable-reprop-true-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-true"}, "5.0");
  });

  it("notSelectable-unprop-true-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-true"}, "5.0");
  });

  it("notSelectable-prop-true-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-false"}, "5.0");
  });

  it("notSelectable-prop-in-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-false"}, "5.0");
  });

  it("notSelectable-prop-in-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-in-unknown"}, "5.0");
  });

  it("notSelectable-prop-out-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-unknown"}, "5.0");
  });

  it("notSelectable-prop-out-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-out-false"}, "5.0");
  });

  it("notSelectable-noprop-true-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-false"}, "5.0");
  });

  it("notSelectable-reprop-true-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-false"}, "5.0");
  });

  it("notSelectable-unprop-true-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-false"}, "5.0");
  });

  it("notSelectable-prop-false-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-true"}, "5.0");
  });

  it("notSelectable-noprop-false-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-true"}, "5.0");
  });

  it("notSelectable-reprop-false-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-true"}, "5.0");
  });

  it("notSelectable-unprop-false-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-true"}, "5.0");
  });

  it("notSelectable-prop-false-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false"}, "5.0");
  });

  it("notSelectable-noprop-false-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-false"}, "5.0");
  });

  it("notSelectable-reprop-false-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-false"}, "5.0");
  });

  it("notSelectable-unprop-false-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-false"}, "5.0");
  });

  it("notSelectable-noprop-true-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-true-unknown"}, "5.0");
  });

  it("notSelectable-reprop-true-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-true-unknown"}, "5.0");
  });

  it("notSelectable-unprop-true-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-true-unknown"}, "5.0");
  });

  it("notSelectable-prop-true-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-unknown"}, "5.0");
  });

  it("notSelectable-prop-false-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-unknown"}, "5.0");
  });

  it("notSelectable-noprop-false-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-noprop-false-unknown"}, "5.0");
  });

  it("notSelectable-reprop-false-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-reprop-false-unknown"}, "5.0");
  });

  it("notSelectable-unprop-false-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-unprop-false-unknown"}, "5.0");
  });

  it("notSelectable-prop-true-true-param-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true-param-true"}, "5.0");
  });

  it("notSelectable-prop-true-true-param-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-true-true-param-false"}, "5.0");
  });

  it("notSelectable-prop-false-false-param-true" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false-param-true"}, "5.0");
  });

  it("notSelectable-prop-false-false-param-false" + 'R5-cached', async () => {
    await runTest({"suite":"notSelectable","test":"notSelectable-prop-false-false-param-false"}, "5.0");
  });

});

describe('known-properties', () => {
  // Filters on the properties with a built-in meaning - notSelectable, status, inactive and deprecated - with =, in, not-in and exists. A concept with no value for the property is selected by not-in and exists false, and by nothing else. notSelectable and status have a value only when something says what it is; inactive and deprecated always have one (true or false)

  it("known-properties-expand-ns-eq" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-eq"}, "5.0");
  });

  it("known-properties-expand-ns-in" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-in"}, "5.0");
  });

  it("known-properties-expand-ns-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-not-in"}, "5.0");
  });

  it("known-properties-expand-ns-exists-true" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-exists-true"}, "5.0");
  });

  it("known-properties-expand-ns-exists-false" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-ns-exists-false"}, "5.0");
  });

  it("known-properties-expand-status-eq" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-eq"}, "5.0");
  });

  it("known-properties-expand-status-in" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-in"}, "5.0");
  });

  it("known-properties-expand-status-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-not-in"}, "5.0");
  });

  it("known-properties-expand-status-exists-true" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-exists-true"}, "5.0");
  });

  it("known-properties-expand-status-exists-false" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-status-exists-false"}, "5.0");
  });

  it("known-properties-expand-inactive-eq" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-eq"}, "5.0");
  });

  it("known-properties-expand-inactive-eq-uc" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-eq-uc"}, "5.0");
  });

  it("known-properties-expand-inactive-in" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-in"}, "5.0");
  });

  it("known-properties-expand-inactive-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-not-in"}, "5.0");
  });

  it("known-properties-expand-inactive-exists-true" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-exists-true"}, "5.0");
  });

  it("known-properties-expand-inactive-exists-false" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-inactive-exists-false"}, "5.0");
  });

  it("known-properties-expand-deprecated-eq" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-eq"}, "5.0");
  });

  it("known-properties-expand-deprecated-in" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-in"}, "5.0");
  });

  it("known-properties-expand-deprecated-not-in" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-not-in"}, "5.0");
  });

  it("known-properties-expand-deprecated-exists-true" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-exists-true"}, "5.0");
  });

  it("known-properties-expand-deprecated-exists-false" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-expand-deprecated-exists-false"}, "5.0");
  });

  it("known-properties-validate-ns-exists-false-good" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-ns-exists-false-good"}, "5.0");
  });

  it("known-properties-validate-ns-exists-false-bad" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-ns-exists-false-bad"}, "5.0");
  });

  it("known-properties-validate-status-exists-false-good" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-status-exists-false-good"}, "5.0");
  });

  it("known-properties-validate-status-exists-false-bad" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-status-exists-false-bad"}, "5.0");
  });

  it("known-properties-validate-inactive-not-in-good" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-inactive-not-in-good"}, "5.0");
  });

  it("known-properties-validate-inactive-not-in-bad" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-inactive-not-in-bad"}, "5.0");
  });

  it("known-properties-validate-deprecated-in-good" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-in-good"}, "5.0");
  });

  it("known-properties-validate-deprecated-not-in-bad" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-not-in-bad"}, "5.0");
  });

  it("known-properties-validate-deprecated-status-good" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-status-good"}, "5.0");
  });

  it("known-properties-validate-deprecated-status-bad" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-status-bad"}, "5.0");
  });

  it("known-properties-validate-deprecated-flag-good" + 'R5-cached', async () => {
    await runTest({"suite":"known-properties","test":"known-properties-validate-deprecated-flag-good"}, "5.0");
  });

});

describe('inactive', () => {
  // Testing Inactive codes

  it("inactive-expand" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-expand"}, "5.0");
  });

  it("inactive-inactive-expand" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-inactive-expand"}, "5.0");
  });

  it("inactive-active-expand" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-active-expand"}, "5.0");
  });

  it("inactive-1-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-1-validate"}, "5.0");
  });

  it("inactive-2-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-2-validate"}, "5.0");
  });

  it("inactive-3-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-3-validate"}, "5.0");
  });

  it("inactive-1a-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-1a-validate"}, "5.0");
  });

  it("inactive-2a-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-2a-validate"}, "5.0");
  });

  it("inactive-3a-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-3a-validate"}, "5.0");
  });

  it("inactive-1b-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-1b-validate"}, "5.0");
  });

  it("inactive-2b-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-2b-validate"}, "5.0");
  });

  it("inactive-3b-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-3b-validate"}, "5.0");
  });

  it("inactive-4-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-4-validate"}, "5.0");
  });

  it("inactive-5-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-5-validate"}, "5.0");
  });

  it("inactive-enum-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-enum-validate"}, "5.0");
  });

  it("inactive-enum-activeonly-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-enum-activeonly-validate"}, "5.0");
  });

  it("inactive-filter-activeonly-validate" + 'R5-cached', async () => {
    await runTest({"suite":"inactive","test":"inactive-filter-activeonly-validate"}, "5.0");
  });

});

describe('case', () => {
  // Test Case Sensitivity handling

  it("case-insensitive-code1-1" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-1"}, "5.0");
  });

  it("case-insensitive-code1-2" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-2"}, "5.0");
  });

  it("case-insensitive-code1-3" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-insensitive-code1-3"}, "5.0");
  });

  it("case-sensitive-code1-1" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-1"}, "5.0");
  });

  it("case-sensitive-code1-2" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-2"}, "5.0");
  });

  it("case-sensitive-code1-3" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-sensitive-code1-3"}, "5.0");
  });

  it("case-ci-list-exact" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-list-exact"}, "5.0");
  });

  it("case-ci-list-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-list-other-case"}, "5.0");
  });

  it("case-ci-list-upper" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-list-upper"}, "5.0");
  });

  it("case-ci-list-not-listed" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-list-not-listed"}, "5.0");
  });

  it("case-ci-isa-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-other-case"}, "5.0");
  });

  it("case-ci-isa-root-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-root-other-case"}, "5.0");
  });

  it("case-ci-isa-filter-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-filter-other-case"}, "5.0");
  });

  it("case-ci-property-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-property-other-case"}, "5.0");
  });

  it("case-ci-list-lower-exact" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-list-lower-exact"}, "5.0");
  });

  it("case-cs-list-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-cs-list-other-case"}, "5.0");
  });

  it("case-ci-exclude-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-exclude-other-case"}, "5.0");
  });

  it("case-ci-include-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-include-other-case"}, "5.0");
  });

  it("case-ci-isa-filter-expand-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-isa-filter-expand-other-case"}, "5.0");
  });

  it("case-ci-subsumes-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumes-other-case"}, "5.0");
  });

  it("case-ci-subsumed-by-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumed-by-other-case"}, "5.0");
  });

  it("case-ci-equivalent-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-equivalent-other-case"}, "5.0");
  });

  it("case-ci-subsumes-both-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-ci-subsumes-both-other-case"}, "5.0");
  });

  it("case-cs-subsumes-other-case" + 'R5-cached', async () => {
    await runTest({"suite":"case","test":"case-cs-subsumes-other-case"}, "5.0");
  });

});

describe('translate', () => {
  // Tests for ConceptMap.$translate

  it("translate-1" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-1"}, "5.0");
  });

  it("translate-1-coding" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-1-coding"}, "5.0");
  });

  it("translate-1-codeableconcept" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-1-codeableconcept"}, "5.0");
  });

  it("translate-1-r4-code" + 'R4-cached', async () => {
    await runTest({"suite":"translate","test":"translate-1-r4-code"}, "4.0");
  });

  it("translate-1-r4-coding" + 'R4-cached', async () => {
    await runTest({"suite":"translate","test":"translate-1-r4-coding"}, "4.0");
  });

  it("translate-1-r4-codeableconcept" + 'R4-cached', async () => {
    await runTest({"suite":"translate","test":"translate-1-r4-codeableconcept"}, "4.0");
  });

  it("translate-2" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-2"}, "5.0");
  });

  it("translate-2b" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-2b"}, "5.0");
  });

  it("translate-3" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-3"}, "5.0");
  });

  it("translate-4" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-4"}, "5.0");
  });

  it("translate-scope-1" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-scope-1"}, "5.0");
  });

  it("translate-scope-2" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-scope-2"}, "5.0");
  });

  it("translate-scope-3" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-scope-3"}, "5.0");
  });

  it("translate-scope-4" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-scope-4"}, "5.0");
  });

  it("translate-scope-5" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-scope-5"}, "5.0");
  });

  it("translate-vs-target" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-vs-target"}, "5.0");
  });

  it("translate-vs-unmapped" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-vs-unmapped"}, "5.0");
  });

  it("translate-vs-element" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-vs-element"}, "5.0");
  });

  it("translate-vs-reverse-element" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-vs-reverse-element"}, "5.0");
  });

  it("translate-vs-reverse-target" + 'R5-cached', async () => {
    await runTest({"suite":"translate","test":"translate-vs-reverse-target"}, "5.0");
  });

});

describe('translate2', () => {
  // Tests for ConceptMap.$translate

  it("translate-5" + 'R5-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-5"}, "5.0");
  });

  it("translate-5a" + 'R5-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-5a"}, "5.0");
  });

  it("translate-5b" + 'R5-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-5b"}, "5.0");
  });

  it("translate-6a" + 'R5-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-6a"}, "5.0");
  });

  it("translate-6b" + 'R5-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-6b"}, "5.0");
  });

  it("translate-reverse-r5plus" + 'R5-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r5plus"}, "5.0");
  });

  it("translate-reverse-r5plus-a" + 'R5-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r5plus-a"}, "5.0");
  });

  it("translate-reverse-r4" + 'R4-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r4"}, "4.0");
  });

  it("translate-reverse-r4-a" + 'R4-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r4-a"}, "4.0");
  });

  it("translate-reverse-r4-b" + 'R4-cached', async () => {
    await runTest({"suite":"translate2","test":"translate-reverse-r4-b"}, "4.0");
  });

});

describe('translate-check', () => {
  // $validate-code on a CodeableConcept: what the ConceptMaps the server has say about its codings together. For each coding, the maps from its code system to the code system of another coding are consulted: a map that says the code is not-related-to the other coding, or has no map, is a warning; a map that relates it only to other codes is a hint. This is not a requirement on terminology servers - tx.fhir.org reports it in the issues, as hints and warnings. The tests that use LOINC's mappings to SNOMED CT also need the loinc mode

  it("translate-cc-confirmed" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-confirmed"}, "5.0");
  });

  it("translate-cc-other" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-other"}, "5.0");
  });

  it("translate-cc-nomap" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-nomap"}, "5.0");
  });

  it("translate-cc-denied" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-denied"}, "5.0");
  });

  it("translate-cc-target-vs" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-target-vs"}, "5.0");
  });

  it("translate-cc-target-vs-other" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-target-vs-other"}, "5.0");
  });

  it("translate-cc-element-vs" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-element-vs"}, "5.0");
  });

  it("translate-cc-element-vs-other" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-element-vs-other"}, "5.0");
  });

  it("translate-cc-unmapped-vs" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-unmapped-vs"}, "5.0");
  });

  it("translate-cc-unmapped-vs-other" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"translate-cc-unmapped-vs-other"}, "5.0");
  });

  it("loinc-cc-sct-confirmed" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"loinc-cc-sct-confirmed"}, "5.0");
  });

  it("loinc-cc-sct-other" + 'R5-cached', async () => {
    await runTest({"suite":"translate-check","test":"loinc-cc-sct-other"}, "5.0");
  });

});

describe('tho', () => {
  // Misc assorted test cases from tho

  it("act-class" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"act-class"}, "5.0");
  });

  it("act-class-activeonly" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"act-class-activeonly"}, "5.0");
  });

  it("act-exclusion" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"act-exclusion"}, "5.0");
  });

  it("subsumes-act-class-property-parent" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-property-parent"}, "5.0");
  });

  it("subsumes-act-class-property-child" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-property-child"}, "5.0");
  });

  it("subsumes-act-class-transitive" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-transitive"}, "5.0");
  });

  it("subsumes-act-class-transitive-reverse" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-transitive-reverse"}, "5.0");
  });

  it("subsumes-act-class-equivalent" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-equivalent"}, "5.0");
  });

  it("subsumes-act-class-siblings" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-siblings"}, "5.0");
  });

  it("subsumes-act-class-cross-branch" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-cross-branch"}, "5.0");
  });

  it("subsumes-act-class-multiple-parents-first" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-first"}, "5.0");
  });

  it("subsumes-act-class-multiple-parents-second" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-second"}, "5.0");
  });

  it("subsumes-act-class-multiple-parents-crossed" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-multiple-parents-crossed"}, "5.0");
  });

  it("subsumes-act-class-unknown-code" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"subsumes-act-class-unknown-code"}, "5.0");
  });

  it("validate-isa-self" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isa-self"}, "5.0");
  });

  it("validate-isa-child" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isa-child"}, "5.0");
  });

  it("validate-isa-deep" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isa-deep"}, "5.0");
  });

  it("validate-isa-parent" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isa-parent"}, "5.0");
  });

  it("validate-isa-other-branch" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isa-other-branch"}, "5.0");
  });

  it("validate-descendent-of-self" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-self"}, "5.0");
  });

  it("validate-descendent-of-child" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-child"}, "5.0");
  });

  it("validate-descendent-of-deep" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-descendent-of-deep"}, "5.0");
  });

  it("validate-isnota-self" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-self"}, "5.0");
  });

  it("validate-isnota-descendant" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-descendant"}, "5.0");
  });

  it("validate-isnota-parent" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-parent"}, "5.0");
  });

  it("validate-isnota-other-branch" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isnota-other-branch"}, "5.0");
  });

  it("validate-child-of-child" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-child"}, "5.0");
  });

  it("validate-child-of-self" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-self"}, "5.0");
  });

  it("validate-child-of-grandchild" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-child-of-grandchild"}, "5.0");
  });

  it("validate-isa-second-parent" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isa-second-parent"}, "5.0");
  });

  it("validate-isa-second-parent-out" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isa-second-parent-out"}, "5.0");
  });

  it("validate-isa-unknown-code" + 'R5-cached', async () => {
    await runTest({"suite":"tho","test":"validate-isa-unknown-code"}, "5.0");
  });

});

describe('exclude', () => {
  // Tests for proper functioning of exclude

  it("exclude-1" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-1"}, "5.0");
  });

  it("exclude-2" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-2"}, "5.0");
  });

  it("exclude-zero" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-zero"}, "5.0");
  });

  it("exclude-all" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-all"}, "5.0");
  });

  it("exclude-combo" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-combo"}, "5.0");
  });

  it("exclude-valueset" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-valueset"}, "5.0");
  });

  it("exclude-contained" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-contained"}, "5.0");
  });

  it("include-combo" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"include-combo"}, "5.0");
  });

  it("exclude-gender" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-gender"}, "5.0");
  });

  it("exclude-gender2" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-gender2"}, "5.0");
  });

  it("exclude-validate-cc-in-first" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-validate-cc-in-first"}, "5.0");
  });

  it("exclude-validate-cc-in-last" + 'R5-cached', async () => {
    await runTest({"suite":"exclude","test":"exclude-validate-cc-in-last"}, "5.0");
  });

});

describe('search', () => {
  // Tests for proper functioning of text search. Note what we're not interested in the implementation of the text search itself, so we only test very obvious results. We're just interested in testing support for the parameter

  it("search-all-yes" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-all-yes"}, "5.0");
  });

  it("search-all-no" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-all-no"}, "5.0");
  });

  it("search-filter-yes" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-filter-yes"}, "5.0");
  });

  it("search-filter-no" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-filter-no"}, "5.0");
  });

  it("search-enum-yes" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-enum-yes"}, "5.0");
  });

  it("search-enum-no" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-enum-no"}, "5.0");
  });

  it("search-all-de-yes" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-all-de-yes"}, "5.0");
  });

  it("search-all-de-no-language" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-all-de-no-language"}, "5.0");
  });

  it("search-enum-de-yes" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-enum-de-yes"}, "5.0");
  });

  it("search-filter-de-yes" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-filter-de-yes"}, "5.0");
  });

  it("search-all-supplement-fr-yes" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-all-supplement-fr-yes"}, "5.0");
  });

  it("search-all-supplement-fr-no-language" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-all-supplement-fr-no-language"}, "5.0");
  });

  it("search-lang-supplement-display" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-lang-supplement-display"}, "5.0");
  });

  it("search-lang-supplement-only" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-lang-supplement-only"}, "5.0");
  });

  it("search-lang-own" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-lang-own"}, "5.0");
  });

  it("search-exclude" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-exclude"}, "5.0");
  });

  it("search-exclude-no-filter" + 'R5-cached', async () => {
    await runTest({"suite":"search","test":"search-exclude-no-filter"}, "5.0");
  });

});

describe('default-valueset-version', () => {
  // Test the default-valueset-version parameter

  it("direct-expand-one" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"direct-expand-one"}, "5.0");
  });

  it("direct-expand-two" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"direct-expand-two"}, "5.0");
  });

  it("indirect-expand-one" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-one"}, "5.0");
  });

  it("indirect-expand-two" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-two"}, "5.0");
  });

  it("indirect-expand-zero" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero"}, "5.0");
  });

  it("indirect-expand-zero-pinned" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero-pinned"}, "5.0");
  });

  it("indirect-expand-zero-pinned-wrong" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-expand-zero-pinned-wrong"}, "5.0");
  });

  it("indirect-validation-one" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-one"}, "5.0");
  });

  it("indirect-validation-two" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-two"}, "5.0");
  });

  it("indirect-validation-zero" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero"}, "5.0");
  });

  it("indirect-validation-zero-pinned" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero-pinned"}, "5.0");
  });

  it("indirect-validation-zero-pinned-wrong" + 'R5-cached', async () => {
    await runTest({"suite":"default-valueset-version","test":"indirect-validation-zero-pinned-wrong"}, "5.0");
  });

});

describe('supplement-url', () => {
  // A supplement with the same url as the code system it supplements, and a version of its own. This is not valid - a supplement needs a canonical url of its own, and with the code system's url, url|version claims to be a version of the code system - but it is found in published packages, so servers process the request as usual, and warn about the supplement whenever they look up the code system it has the url of. The supplement's version is not a version of the code system: a value set that asks for it can't be expanded or validated against, and the valid versions named are only those of the code system

  it("supplement-url-expand-v2" + 'R5-cached', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v2"}, "5.0");
  });

  it("supplement-url-validate-v2" + 'R5-cached', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-validate-v2"}, "5.0");
  });

  it("supplement-url-expand-v1" + 'R5-cached', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v1"}, "5.0");
  });

  it("supplement-url-expand-v1-use-supplement" + 'R5-cached', async () => {
    await runTest({"suite":"supplement-url","test":"supplement-url-expand-v1-use-supplement"}, "5.0");
  });

});

describe('tx.fhir.org', () => {
  // These are tx.fhir.org specific tests. There's no expectation that other servers will pass these tests, and they are not executed by default. (other servers can, but they depend on other set up not controlled by the tests

  it("snomed-validation-1" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validation-1"}, "5.0");
  });

  it("hgvs-expand-all" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"hgvs-expand-all"}, "5.0");
  });

  it("snomed-expand-active" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-active"}, "5.0");
  });

  it("snomed-expand-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-inactive"}, "5.0");
  });

  it("snomed-expand-inactive2" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-inactive2"}, "5.0");
  });

  it("snomed-expand-moduleid-1" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-1"}, "5.0");
  });

  it("snomed-expand-moduleid-2" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-2"}, "5.0");
  });

  it("snomed-expand-moduleid-3" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-3"}, "5.0");
  });

  it("snomed-expand-moduleid-4" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-moduleid-4"}, "5.0");
  });

  it("snomed-expand-property-1" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-property-1"}, "5.0");
  });

  it("snomed-expand-property-2" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-expand-property-2"}, "5.0");
  });

  it("snomed-validate-active-bad" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-active-bad"}, "5.0");
  });

  it("snomed-validate-active-good" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-active-good"}, "5.0");
  });

  it("snomed-validate-inactive-bad" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-inactive-bad"}, "5.0");
  });

  it("snomed-validate-inactive-good" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-inactive-good"}, "5.0");
  });

  it("snomed-validate-moduleid-bad" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-moduleid-bad"}, "5.0");
  });

  it("snomed-validate-moduleid-good" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-moduleid-good"}, "5.0");
  });

  it("snomed-validate-property-bad" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-property-bad"}, "5.0");
  });

  it("snomed-validate-property-good" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-validate-property-good"}, "5.0");
  });

  it("snomed-translate" + 'R5-cached', async () => {
    await runTest({"suite":"tx.fhir.org","test":"snomed-translate"}, "5.0");
  });

});

describe('loinc', () => {
  // LOINC tests. These depend on the LOINC release (2.83) and the accessory files the server has loaded, and every request names version 2.83

  it("loinc-lookup-code" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-code"}, "5.0");
  });

  it("loinc-lookup-classtype" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-classtype"}, "5.0");
  });

  it("loinc-lookup-part" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part"}, "5.0");
  });

  it("loinc-lookup-list" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-list"}, "5.0");
  });

  it("loinc-lookup-answer" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-answer"}, "5.0");
  });

  it("loinc-lookup-part-mappings" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-mappings"}, "5.0");
  });

  it("loinc-lookup-part-parent" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-parent"}, "5.0");
  });

  it("loinc-lookup-part-languages" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-part-languages"}, "5.0");
  });

  it("loinc-lookup-code-languages" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-code-languages"}, "5.0");
  });

  it("loinc-lookup-answer-race" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-lookup-answer-race"}, "5.0");
  });

  it("loinc-validate-code" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code"}, "5.0");
  });

  it("loinc-validate-code-uz" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-uz"}, "5.0");
  });

  it("loinc-validate-discouraged-code" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-discouraged-code"}, "5.0");
  });

  it("loinc-validate-code-supp1" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-supp1"}, "5.0");
  });

  it("loinc-validate-code-supp2" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-code-supp2"}, "5.0");
  });

  it("loinc-validate-part" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-part"}, "5.0");
  });

  it("loinc-validate-list" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list"}, "5.0");
  });

  it("loinc-validate-answer" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-answer"}, "5.0");
  });

  it("loinc-validate-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-invalid"}, "5.0");
  });

  it("loinc-expand-enum" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum"}, "5.0");
  });

  it("loinc-expand-property" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-property"}, "5.0");
  });

  it("loinc-expand-compose-property" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-compose-property"}, "5.0");
  });

  it("loinc-expand-search-de" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-de"}, "5.0");
  });

  it("loinc-expand-search-no-language" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-no-language"}, "5.0");
  });

  it("loinc-expand-search-filter-de" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-search-filter-de"}, "5.0");
  });

  it("loinc-expand-all" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all"}, "5.0");
  });

  it("loinc-expand-all-limited" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all-limited"}, "5.0");
  });

  it("loinc-expand-all-limited-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-all-limited-total"}, "5.0");
  });

  it("loinc-expand-enum-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-bad"}, "5.0");
  });

  it("loinc-expand-enum-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-invalid"}, "5.0");
  });

  it("loinc-expand-enum-invalid-check-digit" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-enum-invalid-check-digit"}, "5.0");
  });

  it("loinc-expand-isa-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-isa-invalid"}, "5.0");
  });

  it("loinc-expand-isa-invalid-check-digit" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-isa-invalid-check-digit"}, "5.0");
  });

  it("loinc-validate-enum-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-invalid"}, "5.0");
  });

  it("loinc-validate-enum-invalid-check-digit" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-invalid-check-digit"}, "5.0");
  });

  it("loinc-validate-isa-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-isa-invalid"}, "5.0");
  });

  it("loinc-validate-isa-invalid-check-digit" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-isa-invalid-check-digit"}, "5.0");
  });

  it("loinc-expand-status" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-status"}, "5.0");
  });

  it("loinc-expand-status-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-status-total"}, "5.0");
  });

  it("loinc-expand-parent" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-parent"}, "5.0");
  });

  it("loinc-expand-class-regex" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-regex"}, "5.0");
  });

  it("loinc-expand-class-regex-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-regex-total"}, "5.0");
  });

  it("loinc-expand-prop-component" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-component"}, "5.0");
  });

  it("loinc-expand-prop-method" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-method"}, "5.0");
  });

  it("loinc-expand-prop-method-part" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-method-part"}, "5.0");
  });

  it("loinc-expand-prop-component-str" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-component-str"}, "5.0");
  });

  it("loinc-expand-prop-order-obs" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs"}, "5.0");
  });

  it("loinc-expand-prop-order-obs-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-total"}, "5.0");
  });

  it("loinc-validate-filter-order-obs-in-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-order-obs-in-good"}, "5.0");
  });

  it("loinc-validate-filter-order-obs-in-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-order-obs-in-bad"}, "5.0");
  });

  it("loinc-expand-prop-order-obs-in-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-in-total"}, "5.0");
  });

  it("loinc-expand-prop-order-obs-in-case-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-order-obs-in-case-total"}, "5.0");
  });

  it("loinc-expand-concept-is-a" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-concept-is-a"}, "5.0");
  });

  it("loinc-expand-implicit-part" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-implicit-part"}, "5.0");
  });

  it("loinc-expand-copyright" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-copyright"}, "5.0");
  });

  it("loinc-expand-copyright-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-copyright-total"}, "5.0");
  });

  it("loinc-expand-scale-type" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type"}, "5.0");
  });

  it("loinc-expand-scale-type-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-total"}, "5.0");
  });

  it("loinc-expand-scale-type-part" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-part"}, "5.0");
  });

  it("loinc-expand-scale-type-part-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-scale-type-part-total"}, "5.0");
  });

  it("loinc-validate-enum-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-good"}, "5.0");
  });

  it("loinc-validate-enum-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-enum-bad"}, "5.0");
  });

  it("loinc-validate-filter-prop-component-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-prop-component-good"}, "5.0");
  });

  it("loinc-validate-filter-prop-component-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-prop-component-bad"}, "5.0");
  });

  it("loinc-validate-filter-status-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-status-good"}, "5.0");
  });

  it("loinc-validate-filter-status-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-status-bad"}, "5.0");
  });

  it("loinc-validate-filter-class-regex-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-regex-good"}, "5.0");
  });

  it("loinc-validate-filter-class-regex-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-regex-bad"}, "5.0");
  });

  it("loinc-validate-filter-scale-type-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-good"}, "5.0");
  });

  it("loinc-validate-filter-scale-type-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-bad"}, "5.0");
  });

  it("loinc-validate-filter-scale-type-part-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-part-good"}, "5.0");
  });

  it("loinc-validate-filter-scale-type-part-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-scale-type-part-bad"}, "5.0");
  });

  it("loinc-expand-class-scale" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-scale"}, "5.0");
  });

  it("loinc-expand-class-scale-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-scale-total"}, "5.0");
  });

  it("loinc-expand-class-part-scale" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-part-scale"}, "5.0");
  });

  it("loinc-expand-class-part-scale-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-class-part-scale-total"}, "5.0");
  });

  it("loinc-validate-filter-class-scale-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-good"}, "5.0");
  });

  it("loinc-validate-filter-class-scale-bad-scale" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-bad-scale"}, "5.0");
  });

  it("loinc-validate-filter-class-scale-bad-class" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-scale-bad-class"}, "5.0");
  });

  it("loinc-validate-filter-class-part-scale-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-class-part-scale-good"}, "5.0");
  });

  it("loinc-expand-list-request-parameters" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-list-request-parameters"}, "5.0");
  });

  it("loinc-validate-list-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list-good"}, "5.0");
  });

  it("loinc-validate-list-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-list-bad"}, "5.0");
  });

  it("loinc-expand-filter-list-request-parameters" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-list-request-parameters"}, "5.0");
  });

  it("loinc-validate-filter-list-type-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-list-type-good"}, "5.0");
  });

  it("loinc-validate-filter-list-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-list-bad"}, "5.0");
  });

  it("loinc-expand-filter-dockind-request-parameters" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-dockind-request-parameters"}, "5.0");
  });

  it("loinc-expand-prop-dockind-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-prop-dockind-total"}, "5.0");
  });

  it("loinc-validate-filter-dockind-type-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-dockind-type-good"}, "5.0");
  });

  it("loinc-validate-filter-dockind-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-dockind-bad"}, "5.0");
  });

  it("loinc-expand-filter-no-method" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-no-method"}, "5.0");
  });

  it("loinc-expand-filter-no-method-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-no-method-total"}, "5.0");
  });

  it("loinc-validate-filter-no-method-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-good"}, "5.0");
  });

  it("loinc-validate-filter-no-method-method-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-method-bad"}, "5.0");
  });

  it("loinc-validate-filter-no-method-part-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-no-method-part-bad"}, "5.0");
  });

  it("loinc-validate-filter-classtype-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-good"}, "5.0");
  });

  it("loinc-validate-filter-classtype-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-bad"}, "5.0");
  });

  it("loinc-validate-filter-classtype-in-good-3" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-good-3"}, "5.0");
  });

  it("loinc-validate-filter-classtype-in-good-4" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-good-4"}, "5.0");
  });

  it("loinc-validate-filter-classtype-in-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-bad"}, "5.0");
  });

  it("loinc-expand-filter-classtype-in-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-classtype-in-total"}, "5.0");
  });

  it("loinc-validate-filter-classtype-in-names-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-classtype-in-names-good"}, "5.0");
  });

  it("loinc-expand-filter-classtype-in-names-total" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-classtype-in-names-total"}, "5.0");
  });

  it("loinc-expand-filter-answers-for1" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answers-for1"}, "5.0");
  });

  it("loinc-expand-filter-answers-for2" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answers-for2"}, "5.0");
  });

  it("loinc-validate-filter-answers-for3-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for3-good"}, "5.0");
  });

  it("loinc-validate-filter-answers-for3-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for3-bad"}, "5.0");
  });

  it("loinc-expand-filter-answer-list" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-expand-filter-answer-list"}, "5.0");
  });

  it("loinc-validate-filter-answer-list-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answer-list-good"}, "5.0");
  });

  it("loinc-validate-filter-answer-list-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answer-list-bad"}, "5.0");
  });

  it("loinc-validate-filter-answers-for4-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for4-good"}, "5.0");
  });

  it("loinc-validate-filter-answers-for4-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-answers-for4-bad"}, "5.0");
  });

  it("loinc-validate-concept-is-a-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-good"}, "5.0");
  });

  it("loinc-validate-concept-is-a-self" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-self"}, "5.0");
  });

  it("loinc-validate-concept-is-a-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-concept-is-a-bad"}, "5.0");
  });

  it("loinc-validate-filter-copyright-good" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-copyright-good"}, "5.0");
  });

  it("loinc-validate-filter-copyright-bad" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-validate-filter-copyright-bad"}, "5.0");
  });

  it("loinc-subsumes-equivalent" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-equivalent"}, "5.0");
  });

  it("loinc-subsumes-parent" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-parent"}, "5.0");
  });

  it("loinc-subsumes-child" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-child"}, "5.0");
  });

  it("loinc-subsumes-unrelated" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-unrelated"}, "5.0");
  });

  it("loinc-subsumes-unknown-code" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-subsumes-unknown-code"}, "5.0");
  });

  it("loinc-translate-part-sct" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-part-sct"}, "5.0");
  });

  it("loinc-translate-sct-part" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-sct-part"}, "5.0");
  });

  it("loinc-translate-part-sct-url" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-part-sct-url"}, "5.0");
  });

  it("loinc-translate-code-mdc" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-code-mdc"}, "5.0");
  });

  it("loinc-translate-answer-sct" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-answer-sct"}, "5.0");
  });

  it("loinc-translate-sct-answer" + 'R5-cached', async () => {
    await runTest({"suite":"loinc","test":"loinc-translate-sct-answer"}, "5.0");
  });

});

describe('snomed', () => {
  // This snomed tests are based on the testing subset in the tx-ecosystem IG github repo (see /tx-source)

  it("snomed-inactive-display-lenient" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-inactive-display-lenient"}, "5.0");
  });

  it("snomed-inactive-display-notlenient" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-inactive-display-notlenient"}, "5.0");
  });

  it("snomed-isa-in" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-isa-in"}, "5.0");
  });

  it("snomed-isa-out" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-isa-out"}, "5.0");
  });

  it("snomed-expand-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-inactive"}, "5.0");
  });

  it("snomed-expand-enum-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-enum-invalid"}, "5.0");
  });

  it("snomed-expand-enum-invalid-check-digit" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-enum-invalid-check-digit"}, "5.0");
  });

  it("snomed-expand-isa-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-invalid"}, "5.0");
  });

  it("snomed-expand-isa-invalid-check-digit" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-invalid-check-digit"}, "5.0");
  });

  it("snomed-expand-in-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-in-invalid"}, "5.0");
  });

  it("snomed-validate-enum-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-enum-invalid"}, "5.0");
  });

  it("snomed-validate-enum-invalid-check-digit" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-enum-invalid-check-digit"}, "5.0");
  });

  it("snomed-validate-isa-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-isa-invalid"}, "5.0");
  });

  it("snomed-validate-isa-invalid-check-digit" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-isa-invalid-check-digit"}, "5.0");
  });

  it("snomed-validate-in-invalid" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-in-invalid"}, "5.0");
  });

  it("snomed-expand-isa" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa"}, "5.0");
  });

  it("snomed-expand-include-exclude" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-include-exclude"}, "5.0");
  });

  it("snomed-expand-include-exclude-multi" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-include-exclude-multi"}, "5.0");
  });

  it("snomed-expand-count-all" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-count-all"}, "5.0");
  });

  it("snomed-expand-too-big" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-too-big"}, "5.0");
  });

  it("lookup" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"lookup"}, "5.0");
  });

  it("lookup-pc" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"lookup-pc"}, "5.0");
  });

  it("lookup-pc-unbracketed" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"lookup-pc-unbracketed"}, "5.0");
  });

  it("validate-code-pc-good" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-good"}, "5.0");
  });

  it("validate-code-pc-bad1" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-bad1"}, "5.0");
  });

  it("validate-code-pc-bad2" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-bad2"}, "5.0");
  });

  it("validate-code-pc-nested-good" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-nested-good"}, "5.0");
  });

  it("validate-code-pc-unbracketed" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-unbracketed"}, "5.0");
  });

  it("validate-code-pc-mrcm-lateralizable" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-lateralizable"}, "5.0");
  });

  it("validate-code-pc-mrcm-domain" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain"}, "5.0");
  });

  it("validate-code-pc-mrcm-domain-finding" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-finding"}, "5.0");
  });

  it("validate-code-pc-mrcm-domain-event" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-event"}, "5.0");
  });

  it("validate-code-pc-mrcm-domain-multi" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-domain-multi"}, "5.0");
  });

  it("validate-code-pc-mrcm-range" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-range"}, "5.0");
  });

  it("validate-code-pc-mrcm-cardinality" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-cardinality"}, "5.0");
  });

  it("validate-code-pc-mrcm-grouped" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-grouped"}, "5.0");
  });

  it("validate-code-pc-concrete-good" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-concrete-good"}, "5.0");
  });

  it("validate-code-pc-scg-no-comma" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-scg-no-comma"}, "5.0");
  });

  it("validate-code-pc-scg-comma" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-scg-comma"}, "5.0");
  });

  it("validate-code-pc-mrcm-concrete-range" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-range"}, "5.0");
  });

  it("validate-code-pc-mrcm-concrete-int" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-int"}, "5.0");
  });

  it("validate-code-pc-mrcm-concrete-wanted" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concrete-wanted"}, "5.0");
  });

  it("validate-code-pc-mrcm-concept-wanted" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-mrcm-concept-wanted"}, "5.0");
  });

  it("validate-code-pc-none" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-none"}, "5.0");
  });

  it("validate-code-pc-list" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-list"}, "5.0");
  });

  it("validate-code-pc-list-bad" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-list-bad"}, "5.0");
  });

  it("validate-code-pc-filter" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-pc-filter"}, "5.0");
  });

  it("expand-pc-none" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-none"}, "5.0");
  });

  it("expand-pc-list" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-list"}, "5.0");
  });

  it("expand-pc-filter" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"expand-pc-filter"}, "5.0");
  });

  it("validate-code-implied-1" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-1"}, "5.0");
  });

  it("validate-code-implied-1b" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-1b"}, "5.0");
  });

  it("validate-code-implied-2" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-2"}, "5.0");
  });

  it("validate-code-implied-2b" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"validate-code-implied-2b"}, "5.0");
  });

  it("subsumes-simple" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-simple"}, "5.0");
  });

  it("subsumes-parent" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-parent"}, "5.0");
  });

  it("subsumes-equivalent" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-equivalent"}, "5.0");
  });

  it("subsumes-transitive" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-transitive"}, "5.0");
  });

  it("subsumes-siblings" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-siblings"}, "5.0");
  });

  it("subsumes-disjoint" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-disjoint"}, "5.0");
  });

  it("subsumes-coding" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-coding"}, "5.0");
  });

  it("subsumes-unknown-code-a" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-unknown-code-a"}, "5.0");
  });

  it("subsumes-unknown-code-b" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-unknown-code-b"}, "5.0");
  });

  it("subsumes-invalid-code" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-invalid-code"}, "5.0");
  });

  it("subsumes-bad-version" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-bad-version"}, "5.0");
  });

  it("subsumes-bad-system" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-bad-system"}, "5.0");
  });

  it("subsumes-expr-refined-vs-parent" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-refined-vs-parent"}, "5.0");
  });

  it("subsumes-expr-parent-vs-refined" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-parent-vs-refined"}, "5.0");
  });

  it("subsumes-expr-vs-focus" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-vs-focus"}, "5.0");
  });

  it("subsumes-expr-attr-value" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-value"}, "5.0");
  });

  it("subsumes-expr-attr-value-reverse" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-value-reverse"}, "5.0");
  });

  it("subsumes-expr-attr-unrelated" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-attr-unrelated"}, "5.0");
  });

  it("subsumes-expr-extra-attribute" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-extra-attribute"}, "5.0");
  });

  it("subsumes-expr-different-attributes" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-different-attributes"}, "5.0");
  });

  it("subsumes-expr-primitive-focus" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-primitive-focus"}, "5.0");
  });

  it("subsumes-expr-normal-form" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-normal-form"}, "5.0");
  });

  it("subsumes-expr-redundant-refinement" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-redundant-refinement"}, "5.0");
  });

  it("subsumes-expr-grouped-ungrouped" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-grouped-ungrouped"}, "5.0");
  });

  it("subsumes-expr-ungrouped-morphology" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-ungrouped-morphology"}, "5.0");
  });

  it("subsumes-expr-ungrouped-laterality" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-ungrouped-laterality"}, "5.0");
  });

  it("subsumes-expr-with-terms" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-with-terms"}, "5.0");
  });

  it("subsumes-expr-conjunction" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-conjunction"}, "5.0");
  });

  it("subsumes-expr-precoordinated-match" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-precoordinated-match"}, "5.0");
  });

  it("subsumes-expr-subsumes-precoordinated" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-expr-subsumes-precoordinated"}, "5.0");
  });

  it("snomed-translate-edition-intl" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-intl"}, "5.0");
  });

  it("snomed-translate-edition-module" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-module"}, "5.0");
  });

  it("snomed-translate-edition-ungrouped" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-ungrouped"}, "5.0");
  });

  it("snomed-translate-edition-grouped" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-grouped"}, "5.0");
  });

  it("snomed-translate-edition-equivalent" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-equivalent"}, "5.0");
  });

  it("snomed-translate-edition-primitive" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-primitive"}, "5.0");
  });

  it("snomed-translate-edition-toplevel" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-toplevel"}, "5.0");
  });

  it("snomed-translate-edition-inactive-none" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-inactive-none"}, "5.0");
  });

  it("snomed-translate-edition-inactive-replaced" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-edition-inactive-replaced"}, "5.0");
  });

  it("snomed-lookup-loinc" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc"}, "5.0");
  });

  it("snomed-lookup-loinc-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-inactive"}, "5.0");
  });

  it("snomed-lookup-loinc-none" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-none"}, "5.0");
  });

  it("snomed-lookup-loinc-default" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-loinc-default"}, "5.0");
  });

  it("snomed-expand-loinc" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc"}, "5.0");
  });

  it("snomed-expand-loinc-isa" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc-isa"}, "5.0");
  });

  it("snomed-expand-loinc-isa-none" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-loinc-isa-none"}, "5.0");
  });

  it("snomed-translate-loinc" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc"}, "5.0");
  });

  it("snomed-translate-loinc-none" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-none"}, "5.0");
  });

  it("snomed-translate-loinc-reverse" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-reverse"}, "5.0");
  });

  it("snomed-translate-loinc-reverse-none" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-reverse-none"}, "5.0");
  });

  it("snomed-translate-loinc-system" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-system"}, "5.0");
  });

  it("snomed-translate-loinc-system-reverse" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-translate-loinc-system-reverse"}, "5.0");
  });

  it("snomed-expand-property-inactive-rel" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-property-inactive-rel"}, "5.0");
  });

  it("snomed-lookup-inactive-rel" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-inactive-rel"}, "5.0");
  });

  it("snomed-lookup-inactive-isa-child" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-inactive-isa-child"}, "5.0");
  });

  it("snomed-lookup-concrete" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-concrete"}, "5.0");
  });

  it("snomed-lookup-all-properties" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-all-properties"}, "5.0");
  });

  it("snomed-lookup-normal-form" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-lookup-normal-form"}, "5.0");
  });

  it("snomed-validate-implied-refset-map" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-implied-refset-map"}, "5.0");
  });

  it("snomed-expand-implicit-ecl" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-ecl"}, "5.0");
  });

  it("snomed-expand-implicit-edition" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-edition"}, "5.0");
  });

  it("snomed-expand-implicit-version" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-version"}, "5.0");
  });

  it("snomed-expand-implicit-system-version" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-implicit-system-version"}, "5.0");
  });

  it("snomed-expand-isa-inactive-isa" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-isa-inactive-isa"}, "5.0");
  });

  it("subsumes-inactive-isa" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"subsumes-inactive-isa"}, "5.0");
  });

  it("snomed-expand-concept-in" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-concept-in"}, "5.0");
  });

  it("snomed-expand-property" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-property"}, "5.0");
  });

  it("snomed-validate-concept-in" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-concept-in"}, "5.0");
  });

  it("snomed-expand-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-code-in"}, "5.0");
  });

  it("snomed-validate-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-code-in"}, "5.0");
  });

  it("snomed-expand-descendent-leaf" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-descendent-leaf"}, "5.0");
  });

  it("snomed-expand-is-not-a" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-is-not-a"}, "5.0");
  });

  it("snomed-expand-display-regex" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-display-regex"}, "5.0");
  });

  it("snomed-validate-display-regex" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-validate-display-regex"}, "5.0");
  });

  it("snomed-expand-display-regex-nl" + 'R5-cached', async () => {
    await runTest({"suite":"snomed","test":"snomed-expand-display-regex-nl"}, "5.0");
  });

});

describe('sct-ec', () => {
  // Extension-codes supplements for the SNOMED CT test edition: a supplement gives some post-coordinated expressions human displays. In the snomed mode, and a suite of its own, since its global supplement would change the snomed suite's other tests

  it("ec-sct-lookup-global" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-global"}, "5.0");
  });

  it("ec-sct-lookup-local-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-local-referenced"}, "5.0");
  });

  it("ec-sct-lookup-local-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-lookup-local-unreferenced"}, "5.0");
  });

  it("ec-sct-validate-global" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global"}, "5.0");
  });

  it("ec-sct-validate-global-display" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-display"}, "5.0");
  });

  it("ec-sct-validate-global-generated-display" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-generated-display"}, "5.0");
  });

  it("ec-sct-validate-global-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-wrong-display"}, "5.0");
  });

  it("ec-sct-validate-global-wrong-display-lenient" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-global-wrong-display-lenient"}, "5.0");
  });

  it("ec-sct-validate-local-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-referenced"}, "5.0");
  });

  it("ec-sct-validate-local-referenced-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-referenced-wrong-display"}, "5.0");
  });

  it("ec-sct-validate-local-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-validate-local-unreferenced"}, "5.0");
  });

  it("ec-sct-expand" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-expand"}, "5.0");
  });

  it("ec-sct-expand-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ec","test":"ec-sct-expand-referenced"}, "5.0");
  });

});

describe('sct-ecl', () => {
  // SNOMED CT ECL tests (expand + validate-code), split out of the snomed suite for manageability. Files live in sct/ecl/.

  it("snomed-validate-ecl-descendents-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-descendents-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-descendents-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-descendents-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descendents-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-descOrSelf-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-descOrSelf-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-descOrSelf-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-descOrSelf-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-descOrSelf-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-children-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-children-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-children-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-children-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-children-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-childrenOrSelf-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-childrenOrSelf-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-ancestors-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-ancestors-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-ancestors-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancestors-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-ancOrSelf-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-ancOrSelf-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-ancOrSelf-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-ancOrSelf-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-parents-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-parents-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-parents-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parents-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-parentsOrSelf-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-parentsOrSelf-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-simple-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-simple-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-simple-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-simple-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-simple-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-group-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-group-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-group-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-group-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-morphology-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-morphology-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-morphology-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-morphology-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-morphology-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-wildcard-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-wildcard-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-grouped-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-grouped-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-refinement-cardinality-rolegroup-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-refinement-cardinality-rolegroup-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-memberOf-refset-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-memberOf-refset-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-memberOf-refset-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-memberOf-refset-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-minus-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-minus-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-minus-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-minus-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-minus-expr-out"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-minus-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-minus-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-code-out"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-minus-expr-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-expr-in"}, "5.0");
  });

  it("snomed-validate-ecl-wildcard-minus-expr-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-wildcard-minus-expr-out"}, "5.0");
  });

  it("snomed-expand-ecl-descOrSelf" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descOrSelf"}, "5.0");
  });

  it("snomed-expand-ecl-descendents" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendents"}, "5.0");
  });

  it("snomed-expand-ecl-ancestors" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancestors"}, "5.0");
  });

  it("snomed-expand-ecl-ancOrSelf" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancOrSelf"}, "5.0");
  });

  it("snomed-expand-ecl-childrenOrSelf" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-childrenOrSelf"}, "5.0");
  });

  it("snomed-expand-ecl-children" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-children"}, "5.0");
  });

  it("snomed-expand-ecl-parents" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-parents"}, "5.0");
  });

  it("snomed-expand-ecl-parentsOrSelf" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-parentsOrSelf"}, "5.0");
  });

  it("snomed-expand-ecl-wildcard" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-wildcard"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-refset" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-refset"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-nonRefset" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-nonRefset"}, "5.0");
  });

  it("snomed-expand-ecl-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or"}, "5.0");
  });

  it("snomed-expand-ecl-and" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-and"}, "5.0");
  });

  it("snomed-expand-ecl-minus" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-minus"}, "5.0");
  });

  it("snomed-expand-ecl-minus-empty" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-minus-empty"}, "5.0");
  });

  it("snomed-expand-ecl-wildcard-minus" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-wildcard-minus"}, "5.0");
  });

  it("snomed-expand-ecl-grouped-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-grouped-or"}, "5.0");
  });

  it("snomed-expand-ecl-grouped-and" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-grouped-and"}, "5.0");
  });

  it("snomed-expand-ecl-ambiguous-precedence" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-precedence"}, "5.0");
  });

  it("snomed-expand-ecl-member-filter-misplaced" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-misplaced"}, "5.0");
  });

  it("snomed-expand-ecl-member-filter-date-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-date-in"}, "5.0");
  });

  it("snomed-expand-ecl-member-filter-date-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-date-out"}, "5.0");
  });

  it("snomed-expand-ecl-operator-on-set" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-set"}, "5.0");
  });

  it("snomed-expand-ecl-operator-on-set-ancestors" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-set-ancestors"}, "5.0");
  });

  it("snomed-expand-ecl-operator-on-memberOf" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-memberOf"}, "5.0");
  });

  it("snomed-expand-ecl-top-of-set" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-set"}, "5.0");
  });

  it("snomed-expand-ecl-top-of-set-children" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-set-children"}, "5.0");
  });

  it("snomed-expand-ecl-bottom-of-set" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-bottom-of-set"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-or"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-and" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-and"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-group-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-group-or"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-or-in-group" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-or-in-group"}, "5.0");
  });

  it("snomed-expand-ecl-attribute-name-expression" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-expression"}, "5.0");
  });

  it("snomed-expand-ecl-attribute-name-set" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-set"}, "5.0");
  });

  it("snomed-expand-ecl-attribute-name-wildcard" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-attribute-name-wildcard"}, "5.0");
  });

  it("snomed-expand-ecl-dotted-expression-attribute" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-expression-attribute"}, "5.0");
  });

  it("snomed-expand-ecl-comment" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-comment"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-primitive" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-primitive"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-defined" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-defined"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-effectiveTime" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-effectiveTime"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-inactive"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term-no-d" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-no-d"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term-set" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-set"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term-wild" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-wild"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-typeId" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-typeId"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-typeId-fsn" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-typeId-fsn"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-language" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-language"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-language-en" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-language-en"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-active" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-active"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-active-default" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-active-default"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-two-blocks" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-two-blocks"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-descriptions" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-descriptions"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-field-selection" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-field-selection"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-any"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-nested" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-nested"}, "5.0");
  });

  it("snomed-expand-ecl-operator-on-memberOf-descendants" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-operator-on-memberOf-descendants"}, "5.0");
  });

  it("snomed-expand-ecl-descendant-of-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendant-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-child-of-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-child-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-descendant-or-self-of-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendant-or-self-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-child-or-self-of-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-child-or-self-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-ancestor-or-self-of-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ancestor-or-self-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-top-of-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-top-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-bottom-of-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-bottom-of-any"}, "5.0");
  });

  it("snomed-expand-ecl-self-and-self" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-self-and-self"}, "5.0");
  });

  it("snomed-expand-ecl-comma-conjunction" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-comma-conjunction"}, "5.0");
  });

  it("snomed-expand-ecl-and-chain" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-and-chain"}, "5.0");
  });

  it("snomed-expand-ecl-or-chain" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or-chain"}, "5.0");
  });

  it("snomed-expand-ecl-ambiguous-precedence-and-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-precedence-and-or"}, "5.0");
  });

  it("snomed-expand-ecl-ambiguous-or-in-refinement" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-ambiguous-or-in-refinement"}, "5.0");
  });

  it("snomed-expand-ecl-or-with-refined-operand" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-or-with-refined-operand"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-attribute-and-value-sets" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-attribute-and-value-sets"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-not-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-not-equals-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-not-equals-any"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-reverse" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-reverse-any-attribute" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-any-attribute"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-reverse-any-value" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-any-value"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-reverse-cardinality" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-reverse-cardinality"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-to-many" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-to-many"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-at-least-one" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-at-least-one"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-not-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-not-equals-single" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-not-equals-single"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-zero-to-one" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-zero-to-one"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-one-to-two" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-one-to-two"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-nested-and-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-nested-and-or"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-ambiguous-and-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-ambiguous-and-or"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-ambiguous-or-and" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-ambiguous-or-and"}, "5.0");
  });

  it("snomed-expand-ecl-dotted-single-concept" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-single-concept"}, "5.0");
  });

  it("snomed-expand-ecl-dotted-complex-left-side" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted-complex-left-side"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-two" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-two"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-many" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-many"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-one" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-one"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-with-conjunction" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-with-conjunction"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-with-disjunction" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-with-disjunction"}, "5.0");
  });

  it("snomed-expand-ecl-group-nested-and-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-nested-and-or"}, "5.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero"}, "5.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero-not-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-group-attribute-cardinality-zero-to-one" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-attribute-cardinality-zero-to-one"}, "5.0");
  });

  it("snomed-expand-ecl-group-cardinality-zero-to-one-not-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-cardinality-zero-to-one-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-zero" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-zero"}, "5.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-zero" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-zero"}, "5.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-zero-zero-one" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-zero-zero-one"}, "5.0");
  });

  it("snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-one" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-and-attribute-cardinality-zero-one-zero-one"}, "5.0");
  });

  it("snomed-expand-ecl-group-mixed-attribute-cardinalities" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-group-mixed-attribute-cardinalities"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-equals-large" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-equals-large"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-not-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-less-than" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-less-than"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-less-than-or-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-less-than-or-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-greater-than" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-greater-than"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-greater-than-or-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-greater-than-or-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-integer-negative" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-integer-negative"}, "5.0");
  });

  it("snomed-expand-ecl-concept-filter-active-not-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concept-filter-active-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-term-match-and-wild" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-term-match-and-wild"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-wild-case-insensitive" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-case-insensitive"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-wild-any" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-any"}, "5.0");
  });

  it("snomed-expand-ecl-filters-across-and" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-and"}, "5.0");
  });

  it("snomed-expand-ecl-filters-across-or" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-or"}, "5.0");
  });

  it("snomed-expand-ecl-filters-across-minus" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-filters-across-minus"}, "5.0");
  });

  it("snomed-expand-ecl-history-default" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-default"}, "5.0");
  });

  it("snomed-expand-ecl-history-max" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-max"}, "5.0");
  });

  it("snomed-expand-ecl-history-mod" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-mod"}, "5.0");
  });

  it("snomed-expand-ecl-history-min" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-min"}, "5.0");
  });

  it("snomed-expand-ecl-history-explicit-refset" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-explicit-refset"}, "5.0");
  });

  it("snomed-expand-ecl-history-all-refsets" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-history-all-refsets"}, "5.0");
  });

  it("snomed-expand-ecl-alt-identifier" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier"}, "5.0");
  });

  it("snomed-expand-ecl-alt-identifier-quoted-operator" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier-quoted-operator"}, "5.0");
  });

  it("snomed-expand-ecl-alt-identifier-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-alt-identifier-unknown"}, "5.0");
  });

  it("snomed-expand-ecl-term-match" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-match"}, "5.0");
  });

  it("snomed-expand-ecl-term-mismatch" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-mismatch"}, "5.0");
  });

  it("snomed-expand-ecl-term-with-operator" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-term-with-operator"}, "5.0");
  });

  it("snomed-expand-ecl-unknown-concept" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-unknown-concept"}, "5.0");
  });

  it("snomed-expand-ecl-invalid-sctid" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-invalid-sctid"}, "5.0");
  });

  it("snomed-expand-ecl-missing-focus" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-missing-focus"}, "5.0");
  });

  it("snomed-expand-ecl-trailing-tokens" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-trailing-tokens"}, "5.0");
  });

  it("snomed-expand-ecl-nested-parens" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-nested-parens"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-simple" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-simple"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-morphology" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-morphology"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-wildcard" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-wildcard"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-group" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-group"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-grouped" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-grouped"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-cardinality-rolegroup" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-cardinality-rolegroup"}, "5.0");
  });

  it("snomed-expand-ecl-dotted" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-dotted"}, "5.0");
  });

  it("snomed-expand-ecl-refinement-inactive-rel" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-refinement-inactive-rel"}, "5.0");
  });

  it("snomed-expand-ecl-descendants-inactive-isa" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-descendants-inactive-isa"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-wild-all-language" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-all-language"}, "5.0");
  });

  it("snomed-expand-ecl-description-filter-wild-nl" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-description-filter-wild-nl"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-decimal-literal" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal-literal"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-decimal" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-decimal-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-decimal-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-grouped" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-grouped"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-type-mismatch" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-type-mismatch"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-string" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-string-not-equals" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string-not-equals"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-string-wild" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-string-wild"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-boolean-true" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-boolean-true"}, "5.0");
  });

  it("snomed-expand-ecl-concrete-boolean-false" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-concrete-boolean-false"}, "5.0");
  });

  it("snomed-validate-ecl-concrete-code-in" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-concrete-code-in"}, "5.0");
  });

  it("snomed-validate-ecl-concrete-code-out" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-validate-ecl-concrete-code-out"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-simple-map" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-simple-map"}, "5.0");
  });

  it("snomed-expand-ecl-memberOf-extended-map" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-memberOf-extended-map"}, "5.0");
  });

  it("snomed-expand-ecl-member-filter-map-target" + 'R5-cached', async () => {
    await runTest({"suite":"sct-ecl","test":"snomed-expand-ecl-member-filter-map-target"}, "5.0");
  });

});

describe('batch', () => {
  // Test Batch Validation

  it("batch-validate" + 'R5-cached', async () => {
    await runTest({"suite":"batch","test":"batch-validate"}, "5.0");
  });

  it("batch-validate-bad" + 'R5-cached', async () => {
    await runTest({"suite":"batch","test":"batch-validate-bad"}, "5.0");
  });

  it("cs-batch-validate" + 'R5-cached', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate"}, "5.0");
  });

  it("cs-batch-validate-bad" + 'R5-cached', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate-bad"}, "5.0");
  });

  it("cs-batch-validate-codings" + 'R5-cached', async () => {
    await runTest({"suite":"batch","test":"cs-batch-validate-codings"}, "5.0");
  });

});

describe('omop', () => {
  // Tests for OMOP implementations. Note that some servers only do OMOP (and some don't). The tests are based on a stable subset of OMOP maintained by Davera Gabriel

  it("omop-basic-validation-code-good" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good"}, "5.0");
  });

  it("omop-basic-validation-coding-good" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-good"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-good" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-good"}, "5.0");
  });

  it("omop-basic-validation-code-bad" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad"}, "5.0");
  });

  it("omop-basic-validation-coding-bad" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-bad" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad"}, "5.0");
  });

  it("omop-basic-validation-code-bad-display" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-display"}, "5.0");
  });

  it("omop-basic-validation-coding-bad-display" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-display"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-bad-display" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-display"}, "5.0");
  });

  it("omop-basic-validation-code-bad-version" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-version"}, "5.0");
  });

  it("omop-basic-validation-coding-bad-version" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-version"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-bad-version" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-version"}, "5.0");
  });

  it("omop-basic-validation-code-good-vs" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good-vs"}, "5.0");
  });

  it("omop-basic-validation-coding-good-vs" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-good-vs"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-good-vs" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-good-vs"}, "5.0");
  });

  it("omop-basic-validation-code-bad-vs" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-vs"}, "5.0");
  });

  it("omop-basic-validation-coding-bad-vs" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-coding-bad-vs"}, "5.0");
  });

  it("omop-basic-validation-codeableconcept-bad-vs" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-codeableconcept-bad-vs"}, "5.0");
  });

  it("omop-lookup-code" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code"}, "5.0");
  });

  it("omop-lookup-code2" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code2"}, "5.0");
  });

  it("omop-lookup-code3" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-lookup-code3"}, "5.0");
  });

  it("omop-basic-validation-code-good-vs-url" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-good-vs-url"}, "5.0");
  });

  it("omop-basic-validation-code-bad-vs-url" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-basic-validation-code-bad-vs-url"}, "5.0");
  });

  it("omop-expand-explicit" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-expand-explicit"}, "5.0");
  });

  it("omop-expand-property" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"omop-expand-property"}, "5.0");
  });

  it("translate-loinc-implicit" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"translate-loinc-implicit"}, "5.0");
  });

  it("translate-loinc-implicit-bad" + 'R5-cached', async () => {
    await runTest({"suite":"omop","test":"translate-loinc-implicit-bad"}, "5.0");
  });

});

describe('UCUM', () => {
  // UCUM Test Cases

  it("lookup" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"lookup"}, "5.0");
  });

  it("lookup-with-annotation" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"lookup-with-annotation"}, "5.0");
  });

  it("expand-ucum-all-4" + 'R4-cached', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-all-4"}, "4.0");
  });

  it("expand-ucum-all-5" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-all-5"}, "5.0");
  });

  it("expand-ucum-canonical" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-canonical"}, "5.0");
  });

  it("expand-ucum-property" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"expand-ucum-property"}, "5.0");
  });

  it("validate-ucum-canonical-good" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-canonical-good"}, "5.0");
  });

  it("validate-ucum-canonical-bad" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-canonical-bad"}, "5.0");
  });

  it("validate-all-canonical-good" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"validate-all-canonical-good"}, "5.0");
  });

  it("validate-ucum-all-bad" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"validate-ucum-all-bad"}, "5.0");
  });

  it("ucum-subsumes-equivalent" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-equivalent"}, "5.0");
  });

  it("ucum-subsumes-canonical" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-canonical"}, "5.0");
  });

  it("ucum-subsumes-unrelated" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-unrelated"}, "5.0");
  });

  it("ucum-subsumes-scaled" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-scaled"}, "5.0");
  });

  it("ucum-subsumes-invalid-code" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-invalid-code"}, "5.0");
  });

  it("ucum-subsumes-annotation" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-annotation"}, "5.0");
  });

  it("ucum-subsumes-derived" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-derived"}, "5.0");
  });

  it("ucum-subsumes-offset" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-offset"}, "5.0");
  });

  it("ucum-subsumes-same-canonical" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-same-canonical"}, "5.0");
  });

  it("ucum-subsumes-both-scaled" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-both-scaled"}, "5.0");
  });

  it("ucum-subsumes-dimensionless" + 'R5-cached', async () => {
    await runTest({"suite":"UCUM","test":"ucum-subsumes-dimensionless"}, "5.0");
  });

});

describe('mimetypes', () => {
  // Tests for the mime types code system (BCP 13). Type and subtype have no hierarchy, but parameters narrow a media type, and the base filter selects by type or type/subtype

  it("mimetype-subsumes-equivalent" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-equivalent"}, "5.0");
  });

  it("mimetype-subsumes-unrelated" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unrelated"}, "5.0");
  });

  it("mimetype-subsumes-suffix" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-suffix"}, "5.0");
  });

  it("mimetype-subsumes-parameter" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter"}, "5.0");
  });

  it("mimetype-subsumes-parameter-reverse" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-reverse"}, "5.0");
  });

  it("mimetype-subsumes-parameter-siblings" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-siblings"}, "5.0");
  });

  it("mimetype-subsumes-parameter-added" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-added"}, "5.0");
  });

  it("mimetype-subsumes-parameter-disjoint" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-parameter-disjoint"}, "5.0");
  });

  it("mimetype-subsumes-default-explicit" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-explicit"}, "5.0");
  });

  it("mimetype-subsumes-default-contradicted" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-contradicted"}, "5.0");
  });

  it("mimetype-subsumes-default-format" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-default-format"}, "5.0");
  });

  it("mimetype-subsumes-charset-unknown-default" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-charset-unknown-default"}, "5.0");
  });

  it("mimetype-subsumes-case" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-case"}, "5.0");
  });

  it("mimetype-enumerated-case" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-enumerated-case"}, "5.0");
  });

  it("mimetype-subsumes-unknown-parameter" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter"}, "5.0");
  });

  it("mimetype-subsumes-unknown-parameter-value" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter-value"}, "5.0");
  });

  it("mimetype-subsumes-unknown-parameter-shared" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-unknown-parameter-shared"}, "5.0");
  });

  it("mimetype-subsumes-invalid-code" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-subsumes-invalid-code"}, "5.0");
  });

  it("mimetype-filter-base-type-in" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-in"}, "5.0");
  });

  it("mimetype-filter-base-type-params" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-params"}, "5.0");
  });

  it("mimetype-filter-base-type-other-subtype" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-other-subtype"}, "5.0");
  });

  it("mimetype-filter-base-type-out" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-type-out"}, "5.0");
  });

  it("mimetype-filter-base-subtype-in" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-in"}, "5.0");
  });

  it("mimetype-filter-base-subtype-params" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-params"}, "5.0");
  });

  it("mimetype-filter-base-subtype-out" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-base-subtype-out"}, "5.0");
  });

  it("mimetype-filter-registered-in" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-in"}, "5.0");
  });

  it("mimetype-filter-registered-params" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-params"}, "5.0");
  });

  it("mimetype-filter-registered-out" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-out"}, "5.0");
  });

  it("mimetype-filter-unregistered-in" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-in"}, "5.0");
  });

  it("mimetype-filter-unregistered-out" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-out"}, "5.0");
  });

  it("mimetype-filter-registered-params-out" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-registered-params-out"}, "5.0");
  });

  it("mimetype-filter-unregistered-params-in" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-params-in"}, "5.0");
  });

  it("mimetype-filter-unregistered-params-out" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-filter-unregistered-params-out"}, "5.0");
  });

  it("mimetype-expand-enumerated" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-enumerated"}, "5.0");
  });

  it("mimetype-expand-all" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-all"}, "5.0");
  });

  it("mimetype-expand-base" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-base"}, "5.0");
  });

  it("mimetype-expand-unregistered" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-unregistered"}, "5.0");
  });

  it("mimetype-expand-registered-narrow" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-narrow"}, "5.0");
  });

  it("mimetype-expand-registered-too-costly" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-too-costly"}, "5.0");
  });

  it("mimetype-expand-registered-paged" + 'R5-cached', async () => {
    await runTest({"suite":"mimetypes","test":"mimetype-expand-registered-paged"}, "5.0");
  });

});

describe('compare', () => {
  // Tests for candidate new 'related' operation

  it("related-all" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-all"}, "5.0");
  });

  it("related-active" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-active"}, "5.0");
  });

  it("related-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-inactive"}, "5.0");
  });

  it("related-enumerated" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-enumerated"}, "5.0");
  });

  it("related-is-a" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-is-a"}, "5.0");
  });

  it("related-regex-1" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-regex-1"}, "5.0");
  });

  it("related-regex-2" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-regex-2"}, "5.0");
  });

  it("related-lists" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-lists"}, "5.0");
  });

  it("related-lists-more" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-lists-more"}, "5.0");
  });

  it("related-lists-less" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-lists-less"}, "5.0");
  });

  it("related-lists-over" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-lists-over"}, "5.0");
  });

  it("related-lists-disj" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-lists-disj"}, "5.0");
  });

  it("related-systems" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-systems"}, "5.0");
  });

  it("related-systems" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-systems"}, "5.0");
  });

  it("related-systems-less" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-systems-less"}, "5.0");
  });

  it("related-systems-more" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-systems-more"}, "5.0");
  });

  it("related-system-disj" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-system-disj"}, "5.0");
  });

  it("related-system-over" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-system-over"}, "5.0");
  });

  it("related-filters-1" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-filters-1"}, "5.0");
  });

  it("related-filters-2" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-filters-2"}, "5.0");
  });

  it("related-filters-3" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-filters-3"}, "5.0");
  });

  it("related-mixed-1" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1"}, "5.0");
  });

  it("related-mixed-1-less" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-less"}, "5.0");
  });

  it("related-mixed-1-more" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-more"}, "5.0");
  });

  it("related-mixed-1-disj" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-disj"}, "5.0");
  });

  it("related-mixed-1-over" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-mixed-1-over"}, "5.0");
  });

  it("related-filters-less" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-filters-less"}, "5.0");
  });

  it("related-filters-more" + 'R5-cached', async () => {
    await runTest({"suite":"compare","test":"related-filters-more"}, "5.0");
  });

});

describe('bugs', () => {
  // A series of tests that deal with discovered bugs in FHIRsmith. These tests are specific to FHIRsmith - internal QA

  it("country-codes" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"country-codes"}, "5.0");
  });

  it("no-system" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"no-system"}, "5.0");
  });

  it("sct-parse" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"sct-parse"}, "5.0");
  });

  it("sct-parse-pc" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"sct-parse-pc"}, "5.0");
  });

  it("lang-case" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"lang-case"}, "5.0");
  });

  it("lang-case2" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"lang-case2"}, "5.0");
  });

  it("provenance" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"provenance"}, "5.0");
  });

  it("country-code" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"country-code"}, "5.0");
  });

  it("sct-msg-4" + 'R4-cached', async () => {
    await runTest({"suite":"bugs","test":"sct-msg-4"}, "4.0");
  });

  it("sct-msg-5" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"sct-msg-5"}, "5.0");
  });

  it("sct-display-1" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"sct-display-1"}, "5.0");
  });

  it("sct-display-2" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"sct-display-2"}, "5.0");
  });

  it("x12-bad" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"x12-bad"}, "5.0");
  });

  it("3166-a" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"3166-a"}, "5.0");
  });

  it("3166-b" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"3166-b"}, "5.0");
  });

  it("3166-c" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"3166-c"}, "5.0");
  });

  it("3166-d" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"3166-d"}, "5.0");
  });

  it("exclude-limit" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"exclude-limit"}, "5.0");
  });

  it("import-limit" + 'R5-cached', async () => {
    await runTest({"suite":"bugs","test":"import-limit"}, "5.0");
  });

});

describe('permutations', () => {
  // A set of permutations generated by Claude with the goal of increasing test coverage.

  it("bad-cc1-all-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-all-request"}, "5.0");
  });

  it("bad-cc1-enumerated-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-enumerated-request"}, "5.0");
  });

  it("bad-cc1-exclude-filter-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-filter-request"}, "5.0");
  });

  it("bad-cc1-exclude-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-import-request"}, "5.0");
  });

  it("bad-cc1-exclude-list-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-exclude-list-request"}, "5.0");
  });

  it("bad-cc1-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-import-request"}, "5.0");
  });

  it("bad-cc1-isa-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc1-isa-request"}, "5.0");
  });

  it("bad-cc2-all-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-all-request"}, "5.0");
  });

  it("bad-cc2-enumerated-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-enumerated-request"}, "5.0");
  });

  it("bad-cc2-exclude-filter-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-filter-request"}, "5.0");
  });

  it("bad-cc2-exclude-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-import-request"}, "5.0");
  });

  it("bad-cc2-exclude-list-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-exclude-list-request"}, "5.0");
  });

  it("bad-cc2-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-import-request"}, "5.0");
  });

  it("bad-cc2-isa-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-cc2-isa-request"}, "5.0");
  });

  it("bad-coding-all-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-all-request"}, "5.0");
  });

  it("bad-coding-enumerated-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-enumerated-request"}, "5.0");
  });

  it("bad-coding-exclude-filter-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-filter-request"}, "5.0");
  });

  it("bad-coding-exclude-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-import-request"}, "5.0");
  });

  it("bad-coding-exclude-list-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-exclude-list-request"}, "5.0");
  });

  it("bad-coding-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-import-request"}, "5.0");
  });

  it("bad-coding-isa-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-coding-isa-request"}, "5.0");
  });

  it("bad-scd-all-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-all-request"}, "5.0");
  });

  it("bad-scd-enumerated-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-enumerated-request"}, "5.0");
  });

  it("bad-scd-exclude-filter-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-filter-request"}, "5.0");
  });

  it("bad-scd-exclude-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-import-request"}, "5.0");
  });

  it("bad-scd-exclude-list-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-exclude-list-request"}, "5.0");
  });

  it("bad-scd-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-import-request"}, "5.0");
  });

  it("bad-scd-isa-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"bad-scd-isa-request"}, "5.0");
  });

  it("good-cc1-all-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-all-request"}, "5.0");
  });

  it("good-cc1-enumerated-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-enumerated-request"}, "5.0");
  });

  it("good-cc1-exclude-filter-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-filter-request"}, "5.0");
  });

  it("good-cc1-exclude-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-import-request"}, "5.0");
  });

  it("good-cc1-exclude-list-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-exclude-list-request"}, "5.0");
  });

  it("good-cc1-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-import-request"}, "5.0");
  });

  it("good-cc1-isa-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc1-isa-request"}, "5.0");
  });

  it("good-cc2-all-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-all-request"}, "5.0");
  });

  it("good-cc2-enumerated-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-enumerated-request"}, "5.0");
  });

  it("good-cc2-exclude-filter-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-filter-request"}, "5.0");
  });

  it("good-cc2-exclude-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-import-request"}, "5.0");
  });

  it("good-cc2-exclude-list-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-exclude-list-request"}, "5.0");
  });

  it("good-cc2-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-import-request"}, "5.0");
  });

  it("good-cc2-isa-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-cc2-isa-request"}, "5.0");
  });

  it("good-coding-all-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-coding-all-request"}, "5.0");
  });

  it("good-coding-enumerated-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-coding-enumerated-request"}, "5.0");
  });

  it("good-coding-exclude-filter-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-filter-request"}, "5.0");
  });

  it("good-coding-exclude-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-import-request"}, "5.0");
  });

  it("good-coding-exclude-list-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-coding-exclude-list-request"}, "5.0");
  });

  it("good-coding-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-coding-import-request"}, "5.0");
  });

  it("good-coding-isa-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-coding-isa-request"}, "5.0");
  });

  it("good-scd-all-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-scd-all-request"}, "5.0");
  });

  it("good-scd-enumerated-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-scd-enumerated-request"}, "5.0");
  });

  it("good-scd-exclude-filter-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-filter-request"}, "5.0");
  });

  it("good-scd-exclude-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-import-request"}, "5.0");
  });

  it("good-scd-exclude-list-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-scd-exclude-list-request"}, "5.0");
  });

  it("good-scd-import-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-scd-import-request"}, "5.0");
  });

  it("good-scd-isa-request" + 'R5-cached', async () => {
    await runTest({"suite":"permutations","test":"good-scd-isa-request"}, "5.0");
  });

});

describe('icd-11', () => {
  // ICD-11 Test Cases. See tests/icd-11/doco.txt for what these assert and why several of them are expected to fail against the current ICD-API.

  it("term-caps" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"term-caps"}, "5.0");
  });

  it("lookup-mms-code" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-code"}, "5.0");
  });

  it("lookup-mms-uri" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-uri"}, "5.0");
  });

  it("lookup-mms-id" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-id"}, "5.0");
  });

  it("lookup-mms-grouper" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-grouper"}, "5.0");
  });

  it("lookup-mms-no-code" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-no-code"}, "5.0");
  });

  it("lookup-mms-residual" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-residual"}, "5.0");
  });

  it("lookup-mms-fr" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-fr"}, "5.0");
  });

  it("lookup-icf-code" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-code"}, "5.0");
  });

  it("lookup-foundation" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation"}, "5.0");
  });

  it("lookup-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-code"}, "5.0");
  });

  it("lookup-bad-system" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-system"}, "5.0");
  });

  it("lookup-bad-version" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-version"}, "5.0");
  });

  it("lookup-foundation-bare" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-bare"}, "5.0");
  });

  it("lookup-foundation-residual" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-residual"}, "5.0");
  });

  it("lookup-bad-language" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-bad-language"}, "5.0");
  });

  it("lookup-mms-zxx" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-zxx"}, "5.0");
  });

  it("lookup-pc-simple" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-simple"}, "5.0");
  });

  it("lookup-pc-breast" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-breast"}, "5.0");
  });

  it("lookup-pc-breast-no-metadata" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-breast-no-metadata"}, "5.0");
  });

  it("lookup-pc-uri-form" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-uri-form"}, "5.0");
  });

  it("lookup-pc-id-form" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-id-form"}, "5.0");
  });

  it("lookup-pc-residual-id" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-residual-id"}, "5.0");
  });

  it("lookup-pc-cluster" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster"}, "5.0");
  });

  it("lookup-pc-cluster-properties" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster-properties"}, "5.0");
  });

  it("lookup-pc-cluster-medication" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-cluster-medication"}, "5.0");
  });

  it("lookup-pc-injury-fall" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-injury-fall"}, "5.0");
  });

  it("lookup-pc-injury-fall-no-metadata" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-injury-fall-no-metadata"}, "5.0");
  });

  it("lookup-pc-retinopathy" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-retinopathy"}, "5.0");
  });

  it("lookup-pc-pneumonia-cluster" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-pneumonia-cluster"}, "5.0");
  });

  it("lookup-pc-pneumonia-cluster-no-metadata" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-pneumonia-cluster-no-metadata"}, "5.0");
  });

  it("lookup-pc-repeated-value" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-repeated-value"}, "5.0");
  });

  it("lookup-pc-nondisjoint" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-nondisjoint"}, "5.0");
  });

  it("lookup-pc-invalid-axis" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-invalid-axis"}, "5.0");
  });

  it("lookup-pc-other" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-pc-other"}, "5.0");
  });

  it("lookup-icf-pc" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-pc"}, "5.0");
  });

  it("lookup-icf-pc-old" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-pc-old"}, "5.0");
  });

  it("cs-validate-good" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-good"}, "5.0");
  });

  it("cs-validate-good-display" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-good-display"}, "5.0");
  });

  it("cs-validate-display-case" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-display-case"}, "5.0");
  });

  it("cs-validate-coding-cc-good" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-good"}, "5.0");
  });

  it("cs-validate-coding-cc-pc" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-pc"}, "5.0");
  });

  it("cs-validate-coding-cc-wrong" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-wrong"}, "5.0");
  });

  it("cs-validate-coding-cc-no-short" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-no-short"}, "5.0");
  });

  it("cs-validate-coding-cc-short" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-short"}, "5.0");
  });

  it("cs-validate-coding-cc-icf" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-icf"}, "5.0");
  });

  it("cs-validate-coding-cc-foundation" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-coding-cc-foundation"}, "5.0");
  });

  it("cs-validate-bad-display" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-bad-display"}, "5.0");
  });

  it("cs-validate-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-bad-code"}, "5.0");
  });

  it("cs-validate-case" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-case"}, "5.0");
  });

  it("cs-validate-lang" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-lang"}, "5.0");
  });

  it("cs-validate-pc" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc"}, "5.0");
  });

  it("cs-validate-pc-injury-fall" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-injury-fall"}, "5.0");
  });

  it("cs-validate-pc-retinopathy" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-retinopathy"}, "5.0");
  });

  it("cs-validate-pc-pneumonia-cluster" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-pneumonia-cluster"}, "5.0");
  });

  it("cs-validate-nf-normal" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-normal"}, "5.0");
  });

  it("cs-validate-nf-qualifier-order" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-qualifier-order"}, "5.0");
  });

  it("cs-validate-nf-same-axis" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-same-axis"}, "5.0");
  });

  it("cs-validate-nf-member-order" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-member-order"}, "5.0");
  });

  it("cs-validate-nf-member-qualifiers" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-member-qualifiers"}, "5.0");
  });

  it("cs-validate-nf-binding-a" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-binding-a"}, "5.0");
  });

  it("cs-validate-nf-binding-b" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-binding-b"}, "5.0");
  });

  it("cs-validate-nf-duplicate-qualifier" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-duplicate-qualifier"}, "5.0");
  });

  it("cs-validate-nf-duplicate-member" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-duplicate-member"}, "5.0");
  });

  it("cs-validate-nf-not-duplicate" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-not-duplicate"}, "5.0");
  });

  it("cs-validate-nf-syntax-kept" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-syntax-kept"}, "5.0");
  });

  it("cs-validate-nf-icf-dot" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-icf-dot"}, "5.0");
  });

  it("cs-validate-nf-axis-not-multiple" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-axis-not-multiple"}, "5.0");
  });

  it("cs-validate-pc-required-axis-empty" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-pc-required-axis-empty"}, "5.0");
  });

  it("cs-validate-required-axis-empty" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-required-axis-empty"}, "5.0");
  });

  it("cs-validate-nf-short-codes" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-nf-short-codes"}, "5.0");
  });

  it("cs-validate-uri" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-uri"}, "5.0");
  });

  it("cs-validate-id" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"cs-validate-id"}, "5.0");
  });

  it("expand-pcs" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs"}, "5.0");
  });

  it("expand-pcs-count" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-count"}, "5.0");
  });

  it("expand-pcs-offset" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-offset"}, "5.0");
  });

  it("expand-pcs-filter" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-filter"}, "5.0");
  });

  it("expand-pcs-filter-code" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-filter-code"}, "5.0");
  });

  it("expand-pcs-fr" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-fr"}, "5.0");
  });

  it("expand-bad-url" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-bad-url"}, "5.0");
  });

  it("expand-inline-vs" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-inline-vs"}, "5.0");
  });

  it("expand-adhoc-enum" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum"}, "5.0");
  });

  it("expand-adhoc-enum-uri" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum-uri"}, "5.0");
  });

  it("expand-adhoc-enum-id" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-enum-id"}, "5.0");
  });

  it("expand-adhoc-isa" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa"}, "5.0");
  });

  it("expand-adhoc-isa-uri" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa-uri"}, "5.0");
  });

  it("expand-adhoc-isa-id" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-isa-id"}, "5.0");
  });

  it("expand-adhoc-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-adhoc-bad-code"}, "5.0");
  });

  it("expand-pcs-uri-form" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-uri-form"}, "5.0");
  });

  it("expand-pcs-id-form" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-id-form"}, "5.0");
  });

  it("expand-pcs-code-form" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-pcs-code-form"}, "5.0");
  });

  it("vs-validate-in" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-in"}, "5.0");
  });

  it("vs-validate-out" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-out"}, "5.0");
  });

  it("vs-validate-adhoc" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc"}, "5.0");
  });

  it("vs-validate-adhoc-uri" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-uri"}, "5.0");
  });

  it("vs-validate-adhoc-id" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-id"}, "5.0");
  });

  it("vs-validate-adhoc-out" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-adhoc-out"}, "5.0");
  });

  it("vs-validate-coding-cc-good" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-good"}, "5.0");
  });

  it("vs-validate-coding-cc-pc" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-pc"}, "5.0");
  });

  it("vs-validate-coding-cc-wrong" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-wrong"}, "5.0");
  });

  it("vs-validate-coding-cc-no-short" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-no-short"}, "5.0");
  });

  it("vs-validate-coding-cc-short" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-short"}, "5.0");
  });

  it("vs-validate-coding-cc-icf" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-icf"}, "5.0");
  });

  it("vs-validate-coding-cc-foundation" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"vs-validate-coding-cc-foundation"}, "5.0");
  });

  it("expand-mms-total" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-total"}, "5.0");
  });

  it("expand-icf-total" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-icf-total"}, "5.0");
  });

  it("expand-foundation-total" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-foundation-total"}, "5.0");
  });

  it("expand-mms-extension-total" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-extension-total"}, "5.0");
  });

  it("expand-mms-medicaments-total" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"expand-mms-medicaments-total"}, "5.0");
  });

  it("lookup-mms-chapter-x" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-chapter-x"}, "5.0");
  });

  it("lookup-mms-window" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-window"}, "5.0");
  });

  it("lookup-mms-large-parent" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-large-parent"}, "5.0");
  });

  it("lookup-mms-deepest" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-deepest"}, "5.0");
  });

  it("lookup-mms-residual-unspecified" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-residual-unspecified"}, "5.0");
  });

  it("lookup-mms-pc-scales" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales"}, "5.0");
  });

  it("lookup-mms-pc-scales-no-metadata" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales-no-metadata"}, "5.0");
  });

  it("lookup-mms-pc-scales-required" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-pc-scales-required"}, "5.0");
  });

  it("lookup-mms-source" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-source"}, "5.0");
  });

  it("lookup-mms-source-details" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-source-details"}, "5.0");
  });

  it("lookup-icf-source" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-icf-source"}, "5.0");
  });

  it("lookup-mms-es" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-es"}, "5.0");
  });

  it("lookup-mms-text" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-text"}, "5.0");
  });

  it("lookup-foundation-multi-parent" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-foundation-multi-parent"}, "5.0");
  });

  it("lookup-mms-foundation-only" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"lookup-mms-foundation-only"}, "5.0");
  });

  it("subsumes-chapter" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-chapter"}, "5.0");
  });

  it("subsumes-subsumed-by" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-subsumed-by"}, "5.0");
  });

  it("subsumes-unrelated" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"subsumes-unrelated"}, "5.0");
  });

  it("translate-ciel1" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel1"}, "5.0");
  });

  it("translate-ciel1a" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel1a"}, "5.0");
  });

  it("translate-ciel2a" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel2a"}, "5.0");
  });

  it("translate-ciel2b" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel2b"}, "5.0");
  });

  it("translate-ciel3a" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel3a"}, "5.0");
  });

  it("translate-ciel3b" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel3b"}, "5.0");
  });

  it("translate-ciel4" + 'R5-cached', async () => {
    await runTest({"suite":"icd-11","test":"translate-ciel4"}, "5.0");
  });

});

describe('regex-bad', () => {
  // Bad Regex - checking defences against denial of service attack. These are unusual because servers have the option to succeed, or to refuse the request

  it("expand-regex-bad" + 'R5-cached', async () => {
    await runTest({"suite":"regex-bad","test":"expand-regex-bad"}, "5.0");
  });

  it("validate-regex-bad" + 'R5-cached', async () => {
    await runTest({"suite":"regex-bad","test":"validate-regex-bad"}, "5.0");
  });

  it("expand-regex-bad-2" + 'R5-cached', async () => {
    await runTest({"suite":"regex-bad","test":"expand-regex-bad-2"}, "5.0");
  });

  it("validate-regex-bad-2" + 'R5-cached', async () => {
    await runTest({"suite":"regex-bad","test":"validate-regex-bad-2"}, "5.0");
  });

});

describe('related2', () => {
  // Tests for $compare operation - comparing two value sets to determine their relationship (equivalent, subset, superset, overlap, disjoint, unknown)

  it("related-eq-identical-def" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-eq-identical-def"}, "5.0");
  });

  it("related-eq-enum-reorder" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-eq-enum-reorder"}, "5.0");
  });

  it("related-eq-multi-include-reorder" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-eq-multi-include-reorder"}, "5.0");
  });

  it("related-eq-filter-vs-enum" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-eq-filter-vs-enum"}, "5.0");
  });

  it("related-eq-import-vs-inline" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-eq-import-vs-inline"}, "5.0");
  });

  it("related-eq-import-reorder" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-eq-import-reorder"}, "5.0");
  });

  it("related-expeq-exclude-vs-enum" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-expeq-exclude-vs-enum"}, "5.0");
  });

  it("related-expeq-exclude-partial" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-expeq-exclude-partial"}, "5.0");
  });

  it("related-sub-branch-vs-root" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-sub-branch-vs-root"}, "5.0");
  });

  it("related-sub-enum-vs-filter" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-sub-enum-vs-filter"}, "5.0");
  });

  it("related-sub-base-vs-import-plus" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-sub-base-vs-import-plus"}, "5.0");
  });

  it("related-sub-leaf-vs-subtree" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-sub-leaf-vs-subtree"}, "5.0");
  });

  it("related-super-root-vs-branch" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-super-root-vs-branch"}, "5.0");
  });

  it("related-expsub-exclude-narrower" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-expsub-exclude-narrower"}, "5.0");
  });

  it("related-disj-diff-systems" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-disj-diff-systems"}, "5.0");
  });

  it("related-disj-diff-branches" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-disj-diff-branches"}, "5.0");
  });

  it("related-disj-enum-no-intersection" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-disj-enum-no-intersection"}, "5.0");
  });

  it("related-disj-multi-system" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-disj-multi-system"}, "5.0");
  });

  it("related-ov-enum-partial" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ov-enum-partial"}, "5.0");
  });

  it("related-ov-filter-vs-enum" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ov-filter-vs-enum"}, "5.0");
  });

  it("related-ov-multi-include-partial" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ov-multi-include-partial"}, "5.0");
  });

  it("related-ov-import-partial" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ov-import-partial"}, "5.0");
  });

  it("related-ov-cross-system" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ov-cross-system"}, "5.0");
  });

  it("related-ov-exclude-partial" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ov-exclude-partial"}, "5.0");
  });

  it("related-unk-snomed-both-filter" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-unk-snomed-both-filter"}, "5.0");
  });

  it("related-unk-snomed-filter-vs-enum" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-unk-snomed-filter-vs-enum"}, "5.0");
  });

  it("related-unk-unknown-system" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-unk-unknown-system"}, "5.0");
  });

  it("related-ver-same-def-diff-cs-version" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ver-same-def-diff-cs-version"}, "5.0");
  });

  it("related-ver-all-diff-cs-version" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ver-all-diff-cs-version"}, "5.0");
  });

  it("related-ver-branch-diff-cs-version" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ver-branch-diff-cs-version"}, "5.0");
  });

  it("related-ver-unversioned-vs-pinned" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ver-unversioned-vs-pinned"}, "5.0");
  });

  it("related-ver-same-vs-diff-version" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ver-same-vs-diff-version"}, "5.0");
  });

  it("related-ver-import-version-cascade" + 'R5-cached', async () => {
    await runTest({"suite":"related2","test":"related-ver-import-version-cascade"}, "5.0");
  });

});

describe('langcodes', () => {
  // IETF language code (BCP-47) test cases

  it("validate-lang-base" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-base"}, "5.0");
  });

  it("validate-lang-region" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region"}, "5.0");
  });

  it("validate-lang-script" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script"}, "5.0");
  });

  it("validate-lang-script-region" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script-region"}, "5.0");
  });

  it("validate-lang-region-private" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region-private"}, "5.0");
  });

  it("validate-lang-grandfathered" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-grandfathered"}, "5.0");
  });

  it("validate-lang-base-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-base-bad"}, "5.0");
  });

  it("validate-lang-region-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-region-bad"}, "5.0");
  });

  it("validate-lang-script-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-script-bad"}, "5.0");
  });

  it("validate-lang-extlang-prefix-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-extlang-prefix-bad"}, "5.0");
  });

  it("validate-lang-variant-prefix-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-prefix-bad"}, "5.0");
  });

  it("validate-lang-case-language" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-language"}, "5.0");
  });

  it("validate-lang-case-region" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-region"}, "5.0");
  });

  it("validate-lang-case-all" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-case-all"}, "5.0");
  });

  it("validate-lang-ext" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext"}, "5.0");
  });

  it("validate-lang-ext-multi" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-multi"}, "5.0");
  });

  it("validate-lang-ext-unicode" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-unicode"}, "5.0");
  });

  it("validate-lang-ext-private" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-private"}, "5.0");
  });

  it("validate-lang-private-short" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-short"}, "5.0");
  });

  it("validate-lang-private-only" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-only"}, "5.0");
  });

  it("validate-lang-variant-two" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-two"}, "5.0");
  });

  it("validate-lang-variant-three" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-three"}, "5.0");
  });

  it("validate-lang-ext-empty-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-empty-bad"}, "5.0");
  });

  it("validate-lang-ext-singleton-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-singleton-bad"}, "5.0");
  });

  it("validate-lang-ext-onechar-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-onechar-bad"}, "5.0");
  });

  it("validate-lang-ext-long-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-long-bad"}, "5.0");
  });

  it("validate-lang-ext-repeat-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-ext-repeat-bad"}, "5.0");
  });

  it("validate-lang-private-empty-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-empty-bad"}, "5.0");
  });

  it("validate-lang-private-long-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-private-long-bad"}, "5.0");
  });

  it("validate-lang-wildcard-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-wildcard-bad"}, "5.0");
  });

  it("validate-lang-variant-repeat-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-repeat-bad"}, "5.0");
  });

  it("validate-lang-variant-repeat-de-bad" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-variant-repeat-de-bad"}, "5.0");
  });

  it("subsumes-lang-base-region" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-base-region"}, "5.0");
  });

  it("subsumes-lang-reverse" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-reverse"}, "5.0");
  });

  it("subsumes-lang-equivalent" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-equivalent"}, "5.0");
  });

  it("subsumes-lang-script" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-script"}, "5.0");
  });

  it("subsumes-lang-skipped-script" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-skipped-script"}, "5.0");
  });

  it("subsumes-lang-variant" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-variant"}, "5.0");
  });

  it("subsumes-lang-siblings" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-siblings"}, "5.0");
  });

  it("subsumes-lang-scripts" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-scripts"}, "5.0");
  });

  it("subsumes-lang-crossed" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-crossed"}, "5.0");
  });

  it("subsumes-lang-unrelated" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-unrelated"}, "5.0");
  });

  it("subsumes-lang-case" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-case"}, "5.0");
  });

  it("subsumes-lang-grandfathered" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"subsumes-lang-grandfathered"}, "5.0");
  });

  it("validate-lang-filter-language-in" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-in"}, "5.0");
  });

  it("validate-lang-filter-language-out" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-out"}, "5.0");
  });

  it("validate-lang-filter-region-in" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-in"}, "5.0");
  });

  it("validate-lang-filter-region-out" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-out"}, "5.0");
  });

  it("validate-lang-filter-both-in" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-in"}, "5.0");
  });

  it("validate-lang-filter-both-out" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-out"}, "5.0");
  });

  it("validate-lang-filter-script-in" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-in"}, "5.0");
  });

  it("validate-lang-filter-script-out" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-out"}, "5.0");
  });

  it("validate-lang-filter-language-bare" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-language-bare"}, "5.0");
  });

  it("validate-lang-filter-region-absent" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-region-absent"}, "5.0");
  });

  it("validate-lang-filter-script-absent" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-script-absent"}, "5.0");
  });

  it("validate-lang-filter-both-absent" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-filter-both-absent"}, "5.0");
  });

  it("validate-lang-list-case" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-list-case"}, "5.0");
  });

  it("validate-lang-list-case-2" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"validate-lang-list-case-2"}, "5.0");
  });

  it("expand-lang-language" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-language"}, "5.0");
  });

  it("expand-lang-both" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-both"}, "5.0");
  });

  it("expand-lang-region" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-region"}, "5.0");
  });

  it("expand-lang-script" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"expand-lang-script"}, "5.0");
  });

  it("expand-langcodes-all" + 'R5-cached', async () => {
    await runTest({"suite":"langcodes","test":"expand-langcodes-all"}, "5.0");
  });

});

describe('ecosystem', () => {
  // Value sets whose code systems are spread across more than one server in the ecosystem, so that no single server holds them all: tx.fhir.org answers for them by asking the other servers

  it("ecosystem-ch-in" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-in"}, "5.0");
  });

  it("ecosystem-ch-excluded-code" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-excluded-code"}, "5.0");
  });

  it("ecosystem-ch-excluded-filter" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ch-excluded-filter"}, "5.0");
  });

  it("ecosystem-ee-in" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-in"}, "5.0");
  });

  it("ecosystem-ee-excluded-code" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-excluded-code"}, "5.0");
  });

  it("ecosystem-ee-excluded-filter" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-ee-excluded-filter"}, "5.0");
  });

  it("ecosystem-cc-ch-in-ee-out" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cc-ch-in-ee-out"}, "5.0");
  });

  it("ecosystem-cc-ch-out-ee-in" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cc-ch-out-ee-in"}, "5.0");
  });

  it("ecosystem-cs-ch-good" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-good"}, "5.0");
  });

  it("ecosystem-cs-ee-good" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ee-good"}, "5.0");
  });

  it("ecosystem-cs-ch-bad-code" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-bad-code"}, "5.0");
  });

  it("ecosystem-cs-ch-bad-display" + 'R5-cached', async () => {
    await runTest({"suite":"ecosystem","test":"ecosystem-cs-ch-bad-display"}, "5.0");
  });

});

describe('closure', () => {
  // $closure: build a closure table one concept at a time. The tests depend on each other, so the suite runs in order, on one thread, after all the other suites. The table is reset by the first test, and the code system it uses is only sent in that request

  it("closure-init" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-init"}, "5.0");
  });

  it("closure-add-code2a" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2a"}, "5.0");
  });

  it("closure-add-code2aI" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aI"}, "5.0");
  });

  it("closure-add-code2" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2"}, "5.0");
  });

  it("closure-add-code1" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-add-code1"}, "5.0");
  });

  it("closure-add-code2aII" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aII"}, "5.0");
  });

  it("closure-add-code2aI-again" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2aI-again"}, "5.0");
  });

  it("closure-add-code2b" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-add-code2b"}, "5.0");
  });

  it("closure-resync-2" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-resync-2"}, "5.0");
  });

  it("closure-resync-0" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-resync-0"}, "5.0");
  });

  it("closure-dispose" + 'R5-cached', async () => {
    await runTest({"suite":"closure","test":"closure-dispose"}, "5.0");
  });

});

describe('icf', () => {
  // Tests for ICF (2001a) qualifiers: the .XYZ grammar (extent, nature, localization; 8 = not specified), the displays it generates, enumerated value sets with qualified codes, and value set filters that require or forbid qualifiers

  it("icf-cs-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-plain"}, "5.0");
  });

  it("icf-cs-extent" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent"}, "5.0");
  });

  it("icf-cs-extent-0" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-0"}, "5.0");
  });

  it("icf-cs-extent-4" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-4"}, "5.0");
  });

  it("icf-cs-extent-9" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-extent-9"}, "5.0");
  });

  it("icf-cs-long-code" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-long-code"}, "5.0");
  });

  it("icf-cs-three" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-three"}, "5.0");
  });

  it("icf-cs-two" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-two"}, "5.0");
  });

  it("icf-cs-eights" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-eights"}, "5.0");
  });

  it("icf-cs-eight-first" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-eight-first"}, "5.0");
  });

  it("icf-cs-display-good" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-good"}, "5.0");
  });

  it("icf-cs-display-category" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-category"}, "5.0");
  });

  it("icf-cs-display-bad" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-bad"}, "5.0");
  });

  it("icf-cs-display-eights" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-display-eights"}, "5.0");
  });

  it("icf-cs-bad-value" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-bad-value"}, "5.0");
  });

  it("icf-cs-too-many" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-too-many"}, "5.0");
  });

  it("icf-cs-not-digits" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-not-digits"}, "5.0");
  });

  it("icf-cs-empty" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-empty"}, "5.0");
  });

  it("icf-cs-heading-chapter" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-heading-chapter"}, "5.0");
  });

  it("icf-cs-heading-block" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-heading-block"}, "5.0");
  });

  it("icf-cs-unknown-category" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-unknown-category"}, "5.0");
  });

  it("icf-cs-b-too-many" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-b-too-many"}, "5.0");
  });

  it("icf-cs-d-performance" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-performance"}, "5.0");
  });

  it("icf-cs-d-two" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-two"}, "5.0");
  });

  it("icf-cs-d-four" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-four"}, "5.0");
  });

  it("icf-cs-d-eights" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-eights"}, "5.0");
  });

  it("icf-cs-d-too-many" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-too-many"}, "5.0");
  });

  it("icf-cs-d-bad-capacity" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-d-bad-capacity"}, "5.0");
  });

  it("icf-cs-e-barrier" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-barrier"}, "5.0");
  });

  it("icf-cs-facilitator" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-facilitator"}, "5.0");
  });

  it("icf-cs-e-no-facilitator" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-no-facilitator"}, "5.0");
  });

  it("icf-cs-e-barrier-nine" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-barrier-nine"}, "5.0");
  });

  it("icf-cs-e-facilitator-eight" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-facilitator-eight"}, "5.0");
  });

  it("icf-cs-e-facilitator-nine" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-facilitator-nine"}, "5.0");
  });

  it("icf-cs-e-two" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-e-two"}, "5.0");
  });

  it("icf-cs-b-facilitator" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-cs-b-facilitator"}, "5.0");
  });

  it("icf-vs-enum-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-plain"}, "5.0");
  });

  it("icf-vs-enum-qualified" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-qualified"}, "5.0");
  });

  it("icf-vs-enum-eights" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-eights"}, "5.0");
  });

  it("icf-vs-enum-other-qualifier" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-other-qualifier"}, "5.0");
  });

  it("icf-vs-enum-unlisted-eights" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-enum-unlisted-eights"}, "5.0");
  });

  it("icf-vs-all-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-plain"}, "5.0");
  });

  it("icf-vs-all-qualified" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-qualified"}, "5.0");
  });

  it("icf-vs-all-other-component" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-all-other-component"}, "5.0");
  });

  it("icf-vs-extent-req-good" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-good"}, "5.0");
  });

  it("icf-vs-extent-req-nine" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-nine"}, "5.0");
  });

  it("icf-vs-extent-req-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-plain"}, "5.0");
  });

  it("icf-vs-extent-req-eight" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-eight"}, "5.0");
  });

  it("icf-vs-extent-req-heading" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-extent-req-heading"}, "5.0");
  });

  it("icf-vs-full-good" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-good"}, "5.0");
  });

  it("icf-vs-full-missing" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-missing"}, "5.0");
  });

  it("icf-vs-full-eight" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-eight"}, "5.0");
  });

  it("icf-vs-full-nature-eight" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-nature-eight"}, "5.0");
  });

  it("icf-vs-full-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-full-plain"}, "5.0");
  });

  it("icf-vs-noloc-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-plain"}, "5.0");
  });

  it("icf-vs-noloc-two" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-two"}, "5.0");
  });

  it("icf-vs-noloc-eight" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-eight"}, "5.0");
  });

  it("icf-vs-noloc-present" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noloc-present"}, "5.0");
  });

  it("icf-vs-capacity-good" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-good"}, "5.0");
  });

  it("icf-vs-capacity-performance-only" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-performance-only"}, "5.0");
  });

  it("icf-vs-capacity-eight" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-eight"}, "5.0");
  });

  it("icf-vs-capacity-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-capacity-plain"}, "5.0");
  });

  it("icf-vs-facilitator-good" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-good"}, "5.0");
  });

  it("icf-vs-facilitator-barrier" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-barrier"}, "5.0");
  });

  it("icf-vs-facilitator-eight" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-eight"}, "5.0");
  });

  it("icf-vs-facilitator-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-facilitator-plain"}, "5.0");
  });

  it("icf-vs-noqual-plain" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-plain"}, "5.0");
  });

  it("icf-vs-noqual-qualified" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-qualified"}, "5.0");
  });

  it("icf-vs-noqual-eights" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-vs-noqual-eights"}, "5.0");
  });

  it("icf-expand-enumerated" + 'R5-cached', async () => {
    await runTest({"suite":"icf","test":"icf-expand-enumerated"}, "5.0");
  });

});

describe('icf-ec', () => {
  // Extension-codes supplements for ICF (2001a), whose qualified (post-coordinated) codes are a grammar: a supplement gives some of them human displays. In the icf mode, and a suite of its own, since its global supplement would change the icf suite's other tests

  it("ec-icf-lookup-global" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-global"}, "5.0");
  });

  it("ec-icf-lookup-local-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-local-referenced"}, "5.0");
  });

  it("ec-icf-lookup-local-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-lookup-local-unreferenced"}, "5.0");
  });

  it("ec-icf-validate-global" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global"}, "5.0");
  });

  it("ec-icf-validate-global-display" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-display"}, "5.0");
  });

  it("ec-icf-validate-global-generated-display" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-generated-display"}, "5.0");
  });

  it("ec-icf-validate-global-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-wrong-display"}, "5.0");
  });

  it("ec-icf-validate-global-wrong-display-lenient" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-global-wrong-display-lenient"}, "5.0");
  });

  it("ec-icf-validate-local-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-referenced"}, "5.0");
  });

  it("ec-icf-validate-local-referenced-wrong-display" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-referenced-wrong-display"}, "5.0");
  });

  it("ec-icf-validate-local-unreferenced" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-validate-local-unreferenced"}, "5.0");
  });

  it("ec-icf-expand" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-expand"}, "5.0");
  });

  it("ec-icf-expand-referenced" + 'R5-cached', async () => {
    await runTest({"suite":"icf-ec","test":"ec-icf-expand-referenced"}, "5.0");
  });

});

describe('ndc', () => {
  // NDC tests. These depend on the NDC database tx.fhir.org has loaded (version 20261117, built from the FDA downloads back to 2009, including codes no longer listed), and every request names that version

  it("ndc-lookup-10-digit-442" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-442"}, "5.0");
  });

  it("ndc-lookup-11-digit-442" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-442"}, "5.0");
  });

  it("ndc-lookup-10-digit-541" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-541"}, "5.0");
  });

  it("ndc-lookup-11-digit-541" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-541"}, "5.0");
  });

  it("ndc-lookup-10-digit-retired" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-retired"}, "5.0");
  });

  it("ndc-lookup-11-digit-retired" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-retired"}, "5.0");
  });

  it("ndc-lookup-10-digit-archived" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-10-digit-archived"}, "5.0");
  });

  it("ndc-lookup-11-digit-archived" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-11-digit-archived"}, "5.0");
  });

  it("ndc-lookup-dup-11-digit-active" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-11-digit-active"}, "5.0");
  });

  it("ndc-lookup-dup-10-digit-winner" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-10-digit-winner"}, "5.0");
  });

  it("ndc-lookup-dup-10-digit-loser" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-10-digit-loser"}, "5.0");
  });

  it("ndc-lookup-dup-11-digit-recent" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-lookup-dup-11-digit-recent"}, "5.0");
  });

  it("ndc-validate-10-digit-442" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-442"}, "5.0");
  });

  it("ndc-validate-11-digit-442" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-442"}, "5.0");
  });

  it("ndc-validate-10-digit-541" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-541"}, "5.0");
  });

  it("ndc-validate-11-digit-541" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-541"}, "5.0");
  });

  it("ndc-validate-10-digit-retired" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-retired"}, "5.0");
  });

  it("ndc-validate-11-digit-retired" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-retired"}, "5.0");
  });

  it("ndc-validate-10-digit-archived" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-archived"}, "5.0");
  });

  it("ndc-validate-11-digit-archived" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-archived"}, "5.0");
  });

  it("ndc-validate-dup-11-digit-active" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-11-digit-active"}, "5.0");
  });

  it("ndc-validate-dup-10-digit-winner" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-10-digit-winner"}, "5.0");
  });

  it("ndc-validate-dup-10-digit-loser" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-10-digit-loser"}, "5.0");
  });

  it("ndc-validate-dup-11-digit-recent" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-dup-11-digit-recent"}, "5.0");
  });

  it("ndc-validate-10-digit-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-10-digit-unknown"}, "5.0");
  });

  it("ndc-validate-11-digit-unknown" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-11-digit-unknown"}, "5.0");
  });

  it("ndc-validate-bad-format" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-bad-format"}, "5.0");
  });

  it("ndc-expand-filter-inactive-true" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-inactive-true"}, "5.0");
  });

  it("ndc-expand-filter-inactive-false" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-inactive-false"}, "5.0");
  });

  it("ndc-expand-filter-kind-product" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-kind-product"}, "5.0");
  });

  it("ndc-expand-filter-kind-package" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-kind-package"}, "5.0");
  });

  it("ndc-expand-filter-category" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-category"}, "5.0");
  });

  it("ndc-expand-filter-category-in" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-category-in"}, "5.0");
  });

  it("ndc-expand-filter-combined" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-expand-filter-combined"}, "5.0");
  });

  it("ndc-validate-filter-inactive-true-in" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-in"}, "5.0");
  });

  it("ndc-validate-filter-inactive-true-in-11" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-in-11"}, "5.0");
  });

  it("ndc-validate-filter-inactive-true-out" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-true-out"}, "5.0");
  });

  it("ndc-validate-filter-inactive-false-in" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-in"}, "5.0");
  });

  it("ndc-validate-filter-inactive-false-in-11" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-in-11"}, "5.0");
  });

  it("ndc-validate-filter-inactive-false-out" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-inactive-false-out"}, "5.0");
  });

  it("ndc-validate-filter-kind-product-in" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-in"}, "5.0");
  });

  it("ndc-validate-filter-kind-product-out" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-out"}, "5.0");
  });

  it("ndc-validate-filter-kind-product-out-11" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-product-out-11"}, "5.0");
  });

  it("ndc-validate-filter-kind-package-in" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-in"}, "5.0");
  });

  it("ndc-validate-filter-kind-package-in-11" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-in-11"}, "5.0");
  });

  it("ndc-validate-filter-kind-package-out" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-kind-package-out"}, "5.0");
  });

  it("ndc-validate-filter-category-in" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in"}, "5.0");
  });

  it("ndc-validate-filter-category-in-11" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-11"}, "5.0");
  });

  it("ndc-validate-filter-category-out" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-out"}, "5.0");
  });

  it("ndc-validate-filter-category-in-list-bla" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-bla"}, "5.0");
  });

  it("ndc-validate-filter-category-in-list-nda" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-nda"}, "5.0");
  });

  it("ndc-validate-filter-category-in-list-out" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-category-in-list-out"}, "5.0");
  });

  it("ndc-validate-filter-combined-in" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-in"}, "5.0");
  });

  it("ndc-validate-filter-combined-out-inactive" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-out-inactive"}, "5.0");
  });

  it("ndc-validate-filter-combined-out-product" + 'R5-cached', async () => {
    await runTest({"suite":"ndc","test":"ndc-validate-filter-combined-out-product"}, "5.0");
  });

});

});

});

