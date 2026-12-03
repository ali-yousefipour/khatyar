# Android visit registration guards

`mobile/src/screens/LineVisitProgramScreen.js`: missing accuracy previously passed as zero via `accuracy || 0`. The client now rejects missing, nonfinite, negative and out-of-range coordinates/accuracy; a real accuracy of zero and the existing 150 m boundary remain valid. A shared synchronous ref guards start and finish before their first asynchronous GPS request and releases in `finally` on either success or failure. Backend endpoints, data and calculations are unchanged.

`test-visit-gps-validation.cjs` executes the production coordinate predicate against missing values, numeric strings, zero, boundaries and invalid ranges; it checks both mutation handlers are wired to the guard. `npm run test:reliability` passes. Physical GPS denial/recovery, rapid taps and ambiguous server timeouts still need device acceptance testing. The guard prevents concurrent client submissions; it does not claim server-side idempotency after a timed-out request.
