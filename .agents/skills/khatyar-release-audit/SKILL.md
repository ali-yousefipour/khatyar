---
name: khatyar-release-audit
description: Audit Khatyar diffs, build artifacts, GitHub Actions and authorized publication.
---

# khatyar-release-audit

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Read guide section 13 and the exact changed workflows. Check diff/status, preserve pre-existing untracked files, and compare fetched origin/main before push. Run relevant checks and inspect generated outputs only when their source changed. Product versions and deployment settings stay untouched for tooling-only work.
Commit only named task paths on a codex/ branch. Repository policy permits validated fast-forward to main; recheck remote divergence and never force push. Inspect triggers before pushing: build-android-myket uses explicit release commit prefixes; do not use them for tooling. Follow every triggered workflow through its final state, inspect failing job logs and distinguish unrelated baseline failures.
Report SHA/message, workflow links and outcomes independently from host upload/HTTP and device validation. Never claim deployment when no deploy ran. Missing access must be reported, not bypassed.
