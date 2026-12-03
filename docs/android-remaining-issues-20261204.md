# Android remaining issues — 2026-12-04

## Verified code changes

| File | Cause and correction | Expected effect |
| --- | --- | --- |
| `mobile/src/screens/CompanyRequestsScreen.js` | Removed fabricated 1200×900 fallback, reject unavailable dimensions, ignore late dimension callback after unmount, clamp crop origins inside tiny images, synchronously guard repeated confirmation, await completion. Cancel is disabled during processing. | Avoid invalid native crop rectangles and overlapping operations. |
| `mobile/src/screens/RequestsScreen.js` | Separate used/remaining rows, darker larger text, darker pending text, remove import timestamp. Missing usage displays a dash; null remaining preserves the API's unlimited meaning. | Readable Persian leave status without confusing missing usage with unlimited usage. |
| `mobile/src/screens/MyDailyMissionScreen.js` | Both endpoints calculate the same `_v191_mission_progress`; the screen used to wait for both. Use the existing primary and fallback only on failure, guard repeated loads and updates after unmount. | Avoid duplicate server calculation and waiting for an unnecessary second response. |
| `.github/workflows/mobile-reliability-qa.yml` | Run crop, leave display, protected-image and station accuracy regressions. | Keep these corrections covered by the official mobile QA workflow. |

## Contract and scope

`_req_policy_balance` in `php/lib/routes.php` returns approved and pending minutes converted by 480 minutes/day or 60 minutes/hour. Remaining is clamped at zero, or null when no cap/over-cap permission applies. Official imported snapshots are a separate historical source, not a balance to add to current policy. No server formula, operational data, API contract or product version changed here. Production numerical reconciliation against the source workbook is not verified.

## Validation and release boundary

Local crop and leave display regressions, request picker/attachment regressions, and `npm run test:reliability` pass. The leave regression checks zero, null, invalid and negative durations and actual text/background contrast of at least 4.5:1. Metro/Hermes Android export passes; this is not a signed APK or a physical-device acceptance test.

Physical acceptance still requires installing the corrected APK and testing camera/gallery crop, cancellation, upload failure/retry, small images, the annual leave modal at large font size, and authorized checklist/station images. Missing server files cannot be restored by a client URL correction.

Other open audit findings remain open: line-count detail modals, ambiguous write timeouts, low-end-device performance, and full 61-item panel/backend coverage. Daily mission loading has a local regression fix but still needs physical/network acceptance testing. This change is not approval for a version increase or a claim that the entire audit is complete.
