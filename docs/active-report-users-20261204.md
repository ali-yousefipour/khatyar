# Active personnel in reports

## Owner rule

Personnel whose current `users.is_active` is not 1 must not appear as report subjects, including historical periods. This is a read filter: original attendance, frozen months, vehicle files, payroll imports and audit history are not deleted or rewritten. Historical authors/approvers in an active person's audit trail remain evidence, rather than becoming additional report subjects. Unlinked imported leave/payroll rows are not guessed to belong to an inactive person.

## Active paths and corrections

| Area | Active execution path | Correction |
| --- | --- | --- |
| Daily attendance | `AttendanceDailyReport` → `/api/admin/attendance-report` → early handler in `php/app/index.php` → canonical report helper | Check current active account before frozen/live report; legacy route and live user lookup also scoped. Existing current-active personnel selectors remain unchanged. |
| Monthly/frozen work and Excel | `_work_month_rows` / `_work_only_active_users`; reuse token and rotation branches | Existing monthly filter preserved; cached reuse results re-filtered and frozen rotation skips currently inactive IDs without changing saved metadata. |
| Browser-built attendance Excel | two panel callers → `admin-attendance-xlsx.php` | Send subject IDs. Recheck status immediately before workbook generation; remove inactive work-review rows and reject inactive individual reports. Old requests without subject identity get 422 with refresh guidance. No time arithmetic changed. |
| Personnel vehicle/motorcycle | `personnel-vehicle-assets.php`, compatibility `-safe.php`, machinery/double-api aliases | Active owner required for list, checklist list, direct detail and Excel. Protected photo lookup also requires active owner; existing reviewer/owner auth retained. |
| Full users Excel/preview | report configurator → `UserFullReport::run`, legacy `/admin/users/export`, standalone fast export | Mandatory active condition, independent of stored filters. Report selector/reset/presets choose active only. User-management CRUD still permits viewing/managing inactive accounts. |
| Leave and seniority | personnel leave report, administrative leave balance, `Seniority::listing` | Active linked subjects only; unlinked import evidence retained. |
| Payroll | `Payroll::listing/detail` | Same active-linked predicate for count, totals, rows and detail; unmatched import rows remain available for identity reconciliation. No financial values changed. |
| Other staff reports | presence checks/details/CSV, request inbox/list/detail/Excel/day list, activity/day/range/export, live shifts, mission progress/visits/scores/adjustments/badges, inventory recipient ledger | Current active subject scope applied on server. Existing aggregate performance and active-only attendance selectors already use this rule. Driver enforcement records and privileged audit provenance are not silently destroyed by disabling a staff account. |

The standalone configurator cache key was changed; panel source is rebuilt to carry subject IDs. Product version and database schema are unchanged. No operational account was disabled for testing.

## Verification

`inactive_report_users_test.php` executes the real early/legacy attendance guard with active/inactive fixtures, verifies frozen/live calls cannot be reached for inactive subjects, and checks server predicates across report paths. `attendance_export_active_subjects_test.php` executes the production export filter with mixed active/inactive rows, an all-inactive set, direct inactive IDs and malformed/missing identities. These are isolated fixtures, not a production MySQL test.

Existing curated-domain and API contract suites, full report UI/form integration, work finalization, rotation/Excel, seniority and payroll checks are run separately. Full logs are in ignored `.dev-logs/`. The first quality run hit PHPStan's 512 MB memory ceiling; this is not reported as a successful static analysis. Release/CI/host results must be recorded independently.

Follow-up local results: `check-quality.cjs` passed with the documented exact legacy baseline and 2 GB limit; the standalone legacy attendance API also passed PHPStan separately. The 21 selected regression fixtures, seven isolated API contract fixtures, report UI/build, frozen-month tests, rotation Excel, seniority Excel and 49 payroll assertions passed. The baseline records existing diagnostics rather than claiming they have been repaired; see [static-analysis adoption](phpstan-legacy-baseline-20261204.md).
