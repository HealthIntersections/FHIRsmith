---
paths:
  - "tx/**"
  - "vcl/**"
---

# Terminology server

- The tx-ecosystem test cases define the behaviour. Debug a failing one by diffing the expected/ and
  actual/ trees TxTester writes (under `[tmp]/<serverId>`, e.g. `~/temp/localhost`) before reading code.
- `tests/tx/test-cases.test.js` comes from the published tx-ecosystem package, not a local IG checkout,
  so a new local test case doesn't reach it until the IG is built.
- A new filter operation is declared in two places that must agree: the provider's `doesFilter` list
  (the pre-flight gate in `validate.js` `prepareConceptSet`) and the code that runs the filter.
- In `validate.js`, writes to `inactive` and `vstatus` are strictly additive: only promote inactive
  from false to true, only replace vstatus with a truthy value. vstatus also decides the message
  wording, not just the status parameter.
- `cs-virtual.js` (answering for code systems held by other ecosystem servers) must override every
  `cs-api.js` method and throw for anything it doesn't support. It never delegates to itself, and
  never delegates a version when this server is authoritative for the code system.
- Changes to concept status, stored expansions, ConceptMap checks or VCL follow the Java core library
  (see CLAUDE.md, "Code that follows the Java core library").
- When two servers on the same code disagree about SNOMED CT, suspect the compiled cache first.
- Resource ids from the library are always prefixed (per source, in the library YAML); nothing is
  served on its raw id.
- `url` search is an exact match; `url:below` and `url:contains` are the modifiers.
- Expectations for tx-ecosystem test cases have to pass on other servers: mark server-specific parts
  (`$optional$`, `$choice:...$`, `$fragments:...$`, mode-gated suites) rather than asserting them.
