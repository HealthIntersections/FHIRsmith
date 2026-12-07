# Claude Code setup for FHIRsmith

This directory holds shared [Claude Code](https://code.claude.com/docs) configuration. It's picked up
automatically when you run `claude` in this repo (the first time, Claude Code asks you to trust the
folder). Other Claude tools may read only `CLAUDE.md`.

## What's here

| Path | What it does | How to use it |
|---|---|---|
| `../CLAUDE.md` | Loaded into every session: conventions, layout, code that follows the Java core library, generated code, test data. | Automatic. |
| `rules/*.md` | Extra guidance that loads when Claude reads or edits matching files: tests, the terminology server, generated code. | Automatic. |
| `agents/fhirsmith-reviewer.md` | A read-only review subagent with FHIRsmith's review checklist (security first: it's a public server). Runs on Opus at high effort, so it uses more of your usage than a normal turn. | Used by `/pre-pr-review`; or ask Claude to "use the fhirsmith-reviewer agent on <files>". |
| `skills/pre-pr-review/` | Reviews your branch against `origin/main` in fresh-context subagents and verifies the findings. | `/pre-pr-review` |

## What it assumes

- Node.js 24 and `npm ci` done.
- The GitHub CLI (`gh`) installed and logged in, for PR work.
- Ideally, checkouts of `HL7/fhir-tx-ecosystem-ig`, `FHIR/fhir-test-cases` and
  `hapifhir/org.hl7.fhir.core` next to this repo (any folder names: Claude finds them by git remote),
  and `FHIR_TEST_CASES` set to the fhir-test-cases clone.

## Optional: pre-approve review commands

There's deliberately no shared `settings.json`, so nobody gets elevated permissions by opening the
repo. To skip approval prompts for the review's read-only commands, add rules like these to your own
`.claude/settings.local.json` (gitignored):

```json
{
  "permissions": {
    "allow": [
      "Bash(git diff:*)", "Bash(git log:*)", "Bash(git status:*)", "Bash(git show:*)",
      "Bash(git merge-base:*)", "Bash(git rev-parse:*)", "Bash(git fetch:*)",
      "Bash(npx jest:*)", "Bash(npx eslint:*)", "Bash(gh pr view:*)", "Bash(gh pr diff:*)"
    ]
  }
}
```

## Changing this setup

These files steer Claude: review changes to them like code. Keep `CLAUDE.md` short, and put
file-specific guidance in `rules/` with a `paths:` filter.
