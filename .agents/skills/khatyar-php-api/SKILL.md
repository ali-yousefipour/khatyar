---
name: khatyar-php-api
description: Develop Khatyar PHP API handlers, validation, authentication and read-only SQL review.
---

# khatyar-php-api

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Trace routing from php/app/index.php before editing php/lib/routes.php. Reuse php/lib/Http.php, Db.php and existing auth/session helpers; check actual method, payload and response callers. Preserve HTTP 401/403/OTP/network distinctions, role/owner checks and bounded multipart parsing.
Inspect placeholders, bound parameters, tenant/user scope, index definitions and transaction boundaries from current schema. Review SQL offline; production EXPLAIN or other database access requires task-specific authorization and read-only credentials. Never run migrations or SQL input files as part of quality checks.
Run php -l on edited files plus relevant existing php/tests. node scripts/check-api-contracts.cjs covers shared isolated contracts; it does not prove live DB compatibility. Read guide section 11 for session/image work.
