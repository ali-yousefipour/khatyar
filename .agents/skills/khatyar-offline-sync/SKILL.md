---
name: khatyar-offline-sync
description: Change Khatyar offline queue, retry, idempotency and background synchronization.
---

# khatyar-offline-sync

For the Khatyar repository only. Follow root AGENTS.md and the relevant section of docs/AI_DEVELOPMENT_GUIDE.md; load only task-relevant references. Paths below are relative to the repository root.

Inspect mobile/src/offline.js, offlineBootstrap.js, backgroundQueue.js, offlineSession.js and the relevant functions in api.js. Follow the actual caller and persistence key before editing. Keep data and photo queues independent, scoped to verified user/session; preserve occurrence timestamps, idempotency keys and rejected-item handling.
Exercise disconnect/reconnect, response loss after server success, duplicate retry, concurrent refresh and account changes with existing test-background-queue.cjs, test-attendance-receipts-and-session.cjs and test-session-renewal-epoch.cjs under mobile/scripts. Inspect delivery_queue_retry_test.php for PHP retry changes. Never clear a real queue to make a test pass or treat offline failure as logout.
