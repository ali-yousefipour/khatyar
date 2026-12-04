---
name: khatyar-attendance-engine
description: Review Khatyar attendance, GPS, effective shifts, leave, substitutes and work calculations.
---

# khatyar-attendance-engine

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Before calculations read docs/ATTENDANCE_WORK_CALCULATION.md; for frozen months also docs/work-month-finalization.md and guide sections 6–7. Trace the selected attendance handler in php/app/index.php through php/app/api/admin-attendance-report-owned.php, ShiftCalc.php/GpsWorkIntervals.php and actual tables; confirm paths and dispatch order anew.
Keep expected time based on explicit effective shift, real presence separate from entitlement, Tehran/Jalali boundaries and historical metadata intact. Classify appearance, behavior and calculations before changing layers. Preserve radio shift/access gates, leave/substitute rules and admin test Audit Log semantics.
Use existing work_shift_regression_test.php, gps_work_intervals_test.php, work_finalization_test.php, leave_snapshot_period_test.php and substitute tests as appropriate. Include missing shift, midnight, partial ranges, GPS gaps and repeated calculations; mock tests do not establish production SQL correctness.
