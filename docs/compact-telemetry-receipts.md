# Compact telemetry receipts v1

The existing api_client_requests_v2 is the durable business ledger. Four high-volume POST routes (locations, telemetry, VPN status and device health) using the existing timestamp-bearing q_ UUID format can instead reserve a compact binary-key receipt. All other requests, legacy UUID formats, unknown telemetry kinds and business operations keep the existing ledger. The route/user-scoped hash and exact payload fingerprint are unchanged. Existing scoped and unowned legacy receipts are checked before a new compact reservation; retries cannot bypass them.

Compact rows store two binary hashes, a status, a small result JSON and a numeric expiration index. No duplicate UUID/path/method or auto-increment/UUID indexes. Health receipts expire eight days after the UUID timestamp; other telemetry receipts expire after 31 days. The extra day is intentional: route expiry is 7 or 30 days, while all activity kinds share the same UUID namespace. Both incomplete and successful compact receipts are removable only after the ID can no longer be replayed by the ingress guard. About one in 32 newly reserved telemetry requests initiates a nonblocking, indexed cleanup of up to 128 expired rows. Cleanup failures do not invalidate the accepted request; ordinary traffic retries expiry work. This is a time horizon, not a hard row quota.

## Activation

1. Deploy Http.php and the router, verify production smoke and allow old in-flight workers to finish. Do not enable the new writer during a mixed-version rollout.
2. Import php/migrations/20261130_compact_telemetry_receipts.sql in the actual production database. It creates a new table and explicitly enables the writer only when the expected schema exists; it does not rewrite or delete old receipts.
3. Verify the setting is JSON true and new compact rows are appearing for periodic traffic. The legacy ledger will still grow for business and unknown-format requests. Old rows require the existing separately authorized backup-gated retention workflow.
4. Never disable the setting or roll back to an Http.php that cannot read the compact table after activation; doing so could admit duplicate mutations. An emergency rollback must keep compact lookup/reservation support, or pause telemetry ingress until a compatible version is deployed.

Read-only measurements:
```sql
SELECT TABLE_NAME, TABLE_ROWS, DATA_LENGTH, INDEX_LENGTH
FROM information_schema.TABLES
WHERE TABLE_SCHEMA=DATABASE()
AND TABLE_NAME IN ('api_client_requests_v2','api_telemetry_receipts_v1');
SELECT value FROM app_settings WHERE \`key\`='api_telemetry_receipts_v1_enabled';
```

The migration and replay behavior are exercised with real MySQL and a child process for actual HTTP JSON/exit paths. No mobile release is necessary; existing q_ identifiers are reused. Unknown UUID formats remain in the original ledger by design.
