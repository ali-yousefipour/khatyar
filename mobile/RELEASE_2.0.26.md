# Android 2.0.26 — field delivery recovery

- Read-only authenticated receipt recovery for attendance, presence evidence and new transactional checklists. Existing successful presence requests are acknowledged without uploading photos again. Never infer ownership or choose a recent session by approximation.
- Checkout may reconcile an exact owned closed session or an exact linked check-in receipt. Missing evidence remains pending; historical check-in receipts do not resurrect closed sessions.
- Checklist submissions are persisted on the device before transmission; new endpoint commits the checklist and receipt together. Existing legacy checklist route remains compatible; ambiguous legacy writes cannot be safely guessed.
- Attendance chronology remains protected, while independent operations can continue after a permanent attendance conflict. Capacity cooldown is not counted as a network send; queue shows server retry deadline.
- Presence locking is nonblocking; recipient-first inbox query uses deployment-managed indexes, coalesced mobile reads and retained last-known report lists.
- Deployment provisions the new checklist receipt table and report index prefixes before publishing the matching signed APK. Tests cover actual MySQL transaction/replay, owner isolation and report visibility plus independent mobile regression.

Existing pending records are never automatically deleted without proof. Exact identity or receipt missing means manual reconciliation remains necessary. A production authenticated-device test and production query-plan measurement are still required for operational acceptance.
