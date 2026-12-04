# Request submit concurrency

`RequestsScreen.js` now guards NewRequest submission with a synchronous ref before asynchronous work. Concurrent taps cannot create separate manual-request UUIDs and overlapping posts. Validation remains before lock acquisition; `finally` releases the lock on success/failure. Payload, queue behavior, approval rules and provisional attendance are unchanged.

`test-request-submit-lock.cjs` executes the real submit closure with deferred success and a rejected transport, checking one post, one success navigation, and unlock after failure. This does not resolve server timeout ambiguity by itself. APK build 47287658899 was cancelled at the owner's request; no new signed build is authorized until remaining audit work is complete.

Server/durable-queue acknowledgment is now separated from the device's provisional work projection. If the projection fails (for example storage failure), the acknowledged request remains successful and the user is told not to resubmit. Queued wording no longer claims provisional work was applied when that local write failed. The regression executes both acknowledged paths with a deliberately rejected projection and verifies success navigation and truthful messages. No API payload or server computation changes.
