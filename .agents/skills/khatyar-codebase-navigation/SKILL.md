---
name: khatyar-codebase-navigation
description: Find Khatyar callers, active screens, API routes and build consumers with targeted searches.
---

# khatyar-codebase-navigation

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Start with git status and scoped rg -n, then read small ranges. Use git ls-files rather than scanning SDKs, caches or node_modules. Consult docs/REPOSITORY_FILE_CATALOG.md only for candidate paths; confirm each in code.
Trace UI → handler → request → selected PHP route → domain/query → JSON → bundle. php/app/index.php can register attendance handlers before php/lib/routes.php; do not assume the latter wins. Panel source is php/tools/panel_source.jsx, consumed as php/app/assets/panel.bundle.js by php/app/panel.html. The separate backend uses PostgreSQL, not the PHP MySQL schema.
For large GitHub files follow section 16 of docs/AI_DEVELOPMENT_GUIDE.md, fetching the current blob SHA when Contents is incomplete. Never replace a complete file with an excerpt.
