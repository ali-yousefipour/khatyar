---
name: khatyar-regression
description: Select and run Khatyar existing regression tests and API contract checks for changed domains.
---

# khatyar-regression

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Use node scripts/test-changed.cjs --list to review selection; KHATYAR_BASE selects committed base..HEAD changes (including local tracked changes). Run without --list to execute, or --all for all curated domains. New staged tests run directly; update routing for unmapped application paths. The curated suite is not the whole repository test inventory.
Run node scripts/check-quality.cjs and node scripts/check-api-contracts.cjs as relevant. Full output stays in ignored .dev-logs, summaries show failures. Reuse existing mobile/scripts and php/tests, with PHP extensions as required. Do not execute arbitrary HTTP/MySQL fixtures, production probes or migrations automatically. Test disconnects, ownership, idempotency and time boundaries where the behavior warrants them. Record actual failures and missing prerequisites; never silently skip and claim success.
