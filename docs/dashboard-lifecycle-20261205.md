# Dashboard lifecycle follow-up — 2026-12-05

Active path: management menu → `Dashboard` in `php/tools/panel_source.jsx` → existing `db.stats`, `GET('/admin/birthdays-month')`, `db.topWorkers` → unchanged PHP routes → `php/app/assets/panel.bundle.js` loaded by `panel.html`.

The dashboard previously accepted asynchronous results after unmount and retained queued animation frames when leaving or rapidly reversing tabs. The source now guards state writes, prevents concurrent statistics/worker requests, and cancels pending frames, timer and progress operation when changing intent or leaving. Worker rankings remain lazy. HTTP contracts, calculations, schema, product version and operational data are unchanged.

| File | Reason |
| --- | --- |
| `php/tools/panel_source.jsx` | Lifecycle guards and cancellation in the existing dashboard. |
| `php/app/assets/panel.bundle.js` | Generated from the canonical JSX with the real panel build. |
| `php/app/panel.html` | Bundle cache key so existing browsers receive the fix after reload. |
| `php/tests/dashboard_lifecycle_test.cjs` | Execute compiled production component with deferred requests and controlled frames; verify late success/error, duplicate request suppression, tab reversal and unmount cleanup. |
| `php/tests/dashboard_workers_default_test.cjs` | Replace obsolete exact `then(setTw)` assertion with current lazy-tab contract; runtime behavior covered above. This assertion already disagreed with the pre-change source. |
| `.github/workflows/khatyar-regression.yml` | Run lifecycle and existing compiled tab interaction checks on push. |

Local checks: real panel build and bundle syntax, dashboard runtime/tab interaction and layout/accessibility checks, 20 selected regression tests and quality checks. Full logs stay in ignored `.dev-logs/`. CI, host deployment and post-deployment browser observations are independently recorded in the external audit manifest.

Read-only production follow-up: current user management exposes 117 accounts, including five inactive; full report preview contains 112 active users. A minimal three-column XLSX was downloaded for independent row/status validation. No real account was changed. A previously open browser tab retained old JavaScript until reload, then displayed the new active-only report setting. Device attendance screen opened; actual punch submission and long low-memory profiling are not implied by this smoke check.

Remaining: browser-check all dashboard tabs after deployment; full six-domain audit of all 61 items and long heap/jank/accessibility testing remain distinct acceptance tasks. This change does not certify every child component or claim physical low-end profiling.
