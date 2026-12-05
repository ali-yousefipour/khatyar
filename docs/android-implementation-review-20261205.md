# Android implementation review — 2026-12-05

Scope: implementation and executable source checks, with physical device acceptance explicitly deferred by the owner. This is separate from the unfinished 61-item web/backend audit. No production attendance, account, import, product version or dependency was changed.

## Coverage and remaining requirements

All 37 entries in the existing Android catalog are present in the actual navigation source (`mobile/App.js`). The existing JSX inventory parses all 64 screen and 25 component files. It reports 56 literal modals, 145 inputs and 749 touchable controls, with no missing Android Back handlers, modal keyboard candidates or unlabeled icon-only candidates under its static rules. Two explicit font-scale exclusions belong to the fixed-layout payroll print/slip renderer; this is not a blanket policy for application text. These are source observations, not optical accessibility or low-end performance certification.

| Requirement | Implementation evidence | Executable checks |
| --- | --- | --- |
| Startup, item opening, state and repeat navigation | Lazy screens, navigation guards, coalesced attendance loads, stale-generation rejection and bounded startup deadline | startup-attendance-lifecycle, attendance-remount, screen-policy, restricted-screen-runtime |
| Attendance, ordinary/random/immediate validation, offline delivery | Independent image/data queues, stable request identity, current-session scheduling, lifecycle-safe camera and expiry handling | reliability suite, attendance-camera-queue, presence wizard/clock/schedule/receipt tests |
| Notification badge and read state | Shared count from existing inbox, complete stored unread count, local expiry visibility, owner/version guards and mutation/focus refresh | notification-counts and PHP notification_count_parity |
| Notification screen correctness | This follow-up adds load coalescing, a shared action lock, generation/owner lifecycle guards and malformed response handling; stale GET cannot overwrite a read mutation | new notifications-lifecycle test executes actual load/action functions |
| Driver details from every corrected entry | National-ID and plate routes retain vehicle expiry/warnings and temporary lines. Notification entry now also preserves the complete canonical result and rejects incomplete driver data | plate-driver-parity and new notifications-lifecycle |
| Shift handover | Local QR, scan/start lock, network-only mutations, atomic transfer at one timestamp, locked source/token/user validation, replay and closed-session replay, bounded giver refresh | independent QR reference matrices, actual mobile handlers, real PHP callbacks with rollback fixtures |
| Vehicle/motorcycle/station evidence | Protected owner-scoped images, authorized URL/header plumbing, persistent private cache and crop/save operation guards | protected/private image, crop, remaining-screen-recovery and station tests |
| Leave and historical work | Selected imported baseline plus later monthly policy credits; no double deduction; current/available/reserved balances; readable entitlement and previous/next work months | leave display, snapshot period/current balance, work summary month and cutoff checks |
| Line fleet/beneficiary/helper modals | Existing per-count actions, data and lifecycle guards | my-line-members and allowed-lines-loading checks |
| Persian UI, permissions and error states | Shared tokens/font policy, modal Back and keyboard behavior, safe areas, route grants, ownership and recovery paths | UI inventory, font/accessibility, role-app-items, network permission and screen recovery tests |

All tracked `mobile/scripts/test-*.cjs` are executed independently with bounded deadlines; the separate presence-camera JavaScript test is also executed. Full output and machine-readable results stay in ignored `.dev-logs/android-implementation-20261205/`. These include static assertions and runtime fixtures; passing them does not establish complete behavior for arbitrary production input.

## Follow-up changed files

- `mobile/src/screens/NotificationsScreen.js`: serializes loads/actions; rejects old responses after leave/account change; prevents late navigation; validates list/driver response shapes and passes temporary lines with vehicle validity data. API and calculations unchanged.
- `mobile/scripts/test-notifications-lifecycle.cjs`: executes actual production functions with deferred requests, repeat actions, malformed responses, stale results and driver navigation.
- `.github/workflows/khatyar-regression.yml`: runs this focused lifecycle regression in addition to the complete isolated mobile suite.
- This document records the boundary between implementation completion and deferred acceptance.

Local quality/regression/API-contract results, final SHA and independent CI outcomes are recorded in the external implementation manifest. Existing legacy PHPStan diagnostics outside this Android change are not represented as repaired.

## Deferred verification, not missing code

The next physical session should use an APK rebuilt from the final source revision: verify badge after reading, optical QR generation/scanning and real transfer with two identified test users, camera/crop/save across disconnects, repeated navigation/heap and low-end frame behavior. No APK installation or physical test is required in this review stage, per the owner's latest instruction.

Matching imported leave rows to the original workbook and identifying the unlinked import remain data reconciliation, not a missing calculation implementation. The source workbook/identity must be supplied before claiming row parity. Complete live web/backend audit coverage is a separate outstanding scope.
