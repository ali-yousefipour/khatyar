# Temporary driver submission

`TempDriversScreen.js` now synchronously guards concurrent additions and releases the guard in `finally`. Success requires the existing API's `ok: true` and a positive integer `added_count` no larger than the submitted selection. Missing or zero counts cannot be replaced with the selection size. A failed/ambiguous response keeps the form and explicitly asks the user to check the list before resubmitting. This is not a claim of server idempotency or automatic timeout reconciliation.

`test-temp-driver-submit.cjs` executes the real submit handler against deferred success/repeated taps, missing/zero/excess counts and thrown timeout. No operational records are created by the test. Device acceptance and the remaining audit findings are still pending.
