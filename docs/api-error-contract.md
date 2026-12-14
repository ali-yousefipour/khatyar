# API error contract v1

The canonical router keeps every legacy `error` message and existing domain-specific fields.
For an HTTP 4xx/5xx JSON response with a string `error`, the canonical `Http::json` adds:

| Field | Type | Meaning |
|---|---|---|
| error | string | Localized human-readable error |
| error_code | string | Stable status-derived code, or an existing domain code |
| request_id | string | Opaque server correlation identifier |
| retryable | boolean | Advisory only; true for GET/HEAD on 408, 429, 502, 503, 504 |

A mutation is never made replayable by an error field. Durable receipt/UUID and account-epoch
checks are mandatory for safe write recovery; HTTP status is authoritative. Existing successful
response schemas, media streams and domain error details remain intact.

Android retains the three fields as errorCode, requestId and serverRetryable, tolerates older
servers without them, and does not alter its queue policy. The browser's local backpressure
response uses LOCAL_BACKPRESSURE and a null request_id, marked by X-Khatyar-Backpressure: local.
This is not a server event and must not increment server failure observations.

## Scope and outstanding acceptance

The direct radio and other legacy PHP entrypoints have independent wire formats. Clients must
continue supporting their existing payloads; converting every entrypoint and documenting every
success schema requires a separate contract inventory. The eight EXPLAIN probes report
optimizer estimates for fixed representative predicates, not actual timings or sampled user data.

Run the staging load probe only against an isolated test origin with a disposable test account.
Start at 5 requests, then 10, 25, 50 and 100 only after each previous level passes. Example:

    python3 php/tools/attendance_load_probe.py --url https://staging.example.com --allow-host staging.example.com --users 5 --max-p95-ms 2000

The threshold is configurable; 2 seconds is an initial acceptance target, not a measured SLA.
No production domain or redirect is allowed. CI tests the probe against an isolated local HTTP
fixture, not against the production API. Record real staging p95 and HTTP status counts before
claiming production capacity. Never perform an unapproved production stress test.

The protected PHP installer preflights all staged checksums and prior versions, then replaces
individual files atomically; it rolls back completed protected renames on a caught publish error.
This is not a globally atomic release switch or rollback of public assets, database migrations,
or a killed process. Keep release changes backward compatible across the deployment window.
