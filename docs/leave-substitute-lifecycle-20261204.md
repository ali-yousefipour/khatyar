# Leave substitute request lifecycle

## Findings and correction

`mobile/src/screens/RequestsScreen.js`: a date change started a new substitute availability query, but the prior selection could still be submitted while that query was loading. Added an explicit submission guard until the current availability check finishes. Server substitute enforcement and annual entitlement arithmetic are unchanged.

The substitute effect now invalidates outstanding success/error/finally callbacks on dependency changes and unmount, including account changes. User-specific app configuration reloads on account changes and ignores replies after cleanup instead of updating an obsolete form. Existing server enforcement remains authoritative when configuration cannot be loaded.

Availability requests also use `noStore` and `forceNetwork`: the shared request layer must not substitute a previously cached availability list when the live request fails. Failure keeps a previous selection explicitly unavailable rather than representing stale permissions as current.

## Validation

`test-request-submit-lock.cjs` reproduced the stale-selection submission before the fix and passes after it. `test-request-substitute-scope.cjs` executes the actual config effect, list handler and effect cleanup with deferred replies: old-account config, stale list success/error and finally are ignored; current results populate the list. Existing submit ACK/queue behavior, leave formatter and substitute calendar regressions pass. Mobile Reliability QA includes these focused tests. Physical acceptance with the corrected client remains pending; no signed APK build was started.
