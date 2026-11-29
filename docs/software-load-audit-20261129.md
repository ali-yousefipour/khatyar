# Khatyar software-generated load audit (2026-11-29)
Scope: production diagnostics, PHP request hot paths, web and Android polling, database query amplification. Baseline main: c65e4c6cd6ad4c4292d127896610f2e2964114a4.

## Evidence
- Production diagnosis runs 46268783832 and 46269657495: 49 and 39 account connections, respectively, no Sleep connections reported, server max_user_connections variable 50 (not necessarily account grant); login config returned 503 in the first sample.
- Run 46270478623: 30 account connections including two Sleep, one diagnostic connection; two other processes at least five seconds. No readable Apache access log or sampled PHP events at that point. No attack attribution.
- Db uses nonpersistent PDO; short capacity retry; legacy radio long polling disabled by default. Current Android has 3-second live radio polling, 20-second presence heartbeat checked by 3-second tick, full channel/policy refresh every 30 seconds, and in-flight protections. Native background polling requires a separate measurement; do not assume simultaneous traffic.
- Admin radio bootstrap previously executed three membership lookups plus one presence count per channel. Batch those four reads per chunk of up to 500 channels. Preserve access checks and exact rule mappings. This is a query-count reduction, not an observed latency improvement.
- Channel save formerly inserted one rule at a time inside a transaction. Batch up to 250 rows per statement without changing atomicity.
- Standalone radio admin live polling previously continued in hidden tabs, retried every 1.8 seconds after failures, and preloaded audio metadata for up to 100 archive entries. Pause hidden polling, add bounded jittered failure backoff, and require user playback before fetching archive media.
- Retention reads duplicated within responses; request-local cache only. No cross-request authorization cache.
- Further candidates: full channel refresh from Android; duplicate admin settings boot requests; uncached public health DB probe; cold public stats counts; large reports and direct PDO calls. Do not disable health DB check or change field safety deadlines without acceptance tests.

## Execution and acceptance
1. Read bounded production telemetry; distinguish per-account limits, process states, and shared server load.
2. Inventory periodic clients, concurrency guards, retries, visibility and lifecycle; retain attendance, presence verification, radio access and idempotency.
3. Verify representative query counts through fixtures; no live load tests on shared hosting.
4. Run PHP syntax, radio shift, access, receipt and browser lifecycle regressions; merge only after relevant checks pass.
5. Verify FTP deployment and then collect sampled API connection-hold time, status counts, and peak-minute data before claiming measured improvement. A synthetic query budget is not evidence of real production improvement.
6. For root cause attribution, correlate normal and peak windows; compare route families, actual request frequency, connection hold time, and server resource usage. If access logs/telemetry are unavailable, report insufficient evidence rather than infer attack.
No database migration required. No production load injection.