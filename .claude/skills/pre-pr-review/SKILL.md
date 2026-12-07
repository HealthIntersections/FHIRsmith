---
name: pre-pr-review
description: Review the current branch against origin/main before opening a pull request in FHIRsmith. Use when the user asks to review their own changes or branch, or before running gh pr create.
---

# Pre-PR review

Review the committed changes on this branch the way a separate reviewer would, before a PR is
opened. The reviewers are `fhirsmith-reviewer` subagents, which start with a fresh context: they
don't see this conversation, so they aren't anchored on the reasoning that produced the code. Don't
pass them your opinion of the change; give them the diff range and the files.

## 1. Scope

```bash
git fetch -q origin main
BASE=$(git merge-base origin/main HEAD)
HEAD_SHA=$(git rev-parse HEAD)
git status --porcelain --untracked-files=no
git diff --stat "$BASE" HEAD
git log --oneline "$BASE"..HEAD
```

- If tracked files have uncommitted changes, say so: the review covers HEAD only. Ask whether to
  continue with the committed changes or wait for a commit.
- If `$BASE` equals HEAD, there is nothing to review. Say so and stop.
- Split the changed files into: generated (see `.claude/rules/generated.md`), test fixtures and data,
  and hand-written code (including tests).

## 2. Review in parallel

Start `fhirsmith-reviewer` agents with the Agent tool (`subagent_type: fhirsmith-reviewer`), all in
one message so they run at the same time.
- Up to about 15 hand-written files: one agent with all of them.
- More: up to 3 agents, split by area - (a) `tx/` and `vcl/`; (b) `library/` and the server
  (`server.js`, `cluster.js`); (c) the other modules and the tests.
- Each brief contains the base and head SHAs, the agent's file list, and "Review
  `git diff <BASE> <HEAD_SHA> -- <files>` following your instructions and return your tables."
  If the change touches code that follows the Java core library (see CLAUDE.md), resolve the core
  checkout (by git remote, hapifhir/org.hl7.fhir.core) and give its path in the brief.
- Check regenerated files yourself: purely regenerated, no hand edits.

## 3. Verify before reporting

- Open the cited `path:line` on HEAD and check each claim; drop the ones that don't hold.
- For Med or High logic findings marked unverified, write a focused test or run an existing one
  (`npx jest <file> -t "<name>"`) where that's practical. Agents' logic claims have been wrong before.
- Drop duplicates between agents.
- Lint the changed files: `npx eslint <changed .js files>`.

## 4. Report

Show the merged tables (Sev / Location / Problem / Fix / Verified) and the "Unsure" list, with the base
and head SHAs. Say whether any Med or High findings remain, whether CHANGELOG.md has a line for the
user-visible changes, and whether a terminology behaviour change has its tx-ecosystem test case.
If HEAD changes after fixes, the review has to be run again to cover the new commits.
