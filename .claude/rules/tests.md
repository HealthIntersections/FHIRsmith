---
paths:
  - "tests/**"
---

# Tests

Writing tests:
- jest, under `tests/<area>/`, named `*.test.js`. Run the file you changed with
  `npx jest tests/<area>/<file>.test.js` and report the result.
- Tests don't print (`no-console`): say it with an assertion. The few that print on purpose carry an
  eslint-disable comment giving the reason.
- Tests that need fhir-test-cases use `tests/helpers/fhir-test-cases.js` (set `FHIR_TEST_CASES`, or
  `fhirTestCasesPath` in `~/.fhir/fhir-settings.json`, to a clone); don't hard-code paths.
- `tests/tx/test-cases.test.js` is generated (see `.claude/rules/generated.md`): don't edit it.
- Terminology behaviour belongs in the tx-ecosystem test cases (HL7/fhir-tx-ecosystem-ig); a jest test
  alone isn't enough when the behaviour is one other servers should share.

Reviewing tests:
- Don't suggest defensive programming (null checks, guards); an exception in a test is a valid failure.
- Flag assertions that can't fail, or that check the wrong thing.
- Flag tests that were skipped or disabled without a reason, and new behaviour with no test.
- Fixture changes should be explained by the code change in the same PR.
