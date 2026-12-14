# Raw database log retention

Policy: GPS and movement history is managerial information, not a payroll deduction. Formal attendance, payroll, bills, security/audit business events, and replay receipts are not deleted by this first phase.

| Table | Retention |
| --- | --- |
| location_pings | 30 days |
| user_activity | 30 days; heartbeat 7 days |
| station_exits | 30 days |
| vpn_events | 30 days |
| mobile_device_health | 7 days, except the latest referenced snapshot per device |
| activity_logs | 30 days for explicitly allowlisted routine telemetry API actions only |

Older raw log reports cannot reconstruct their original detail after expiry. Keep the UI honest about this boundary. Do not equate missing historical telemetry with absence of an incident or change official attendance totals.

The scheduled GitHub workflow previews each table every 15 minutes. Deletion through GitHub requires explicit workflow dispatch of one allowlisted table, KHATYAR_LOG_RETENTION_ENABLED=true, and a fresh private restore-verified manifest configured on the host through KHATYAR_LOG_RETENTION_BACKUP_MANIFEST. The host CLI remains the preferred scheduled deletion mechanism; it enforces the same backup validation. A repository flag alone is not backup evidence. Workflow dispatch defaults to preview. This opt-in is intentionally not inferred from fixture tests. The workflow uses the existing pinned-FTPS and one-use authenticated probe pattern; the probe removes itself before processing. No new persistent web API is deployed.

CLI alternative from a trusted host with the repository and DB configuration: php php/tools/database_log_retention.php --table=location_pings (preview); add --apply only after backup verification. Each page commits deletion and its resume cursor together. The cursor loops to catch late arrivals, but a backlog takes multiple runs. Inspect sweep_complete, errors and count metrics. The job must not be declared complete until the backlog is cleared and age coverage is independently verified. Adjust scheduling/limits only using observed production latency.

The generic request-receipt and offline sync ledgers remain excluded because they prevent replay of possibly committed mutations; before expiring routine receipts, enforce event age at all ingestion paths, verify maximum offline retry age and preserve business receipts and unresolved operations. Separate this from location/telemetry log expiry. The existing financial/attendance records are out of scope.

No OPTIMIZE TABLE is performed automatically. Deletion makes pages reusable; physical disk reclamation requires a separate DBA-approved rebuild with sufficient disk and a maintenance window. Allocation estimates are not physical bytes reclaimed.

## Phase 2: bounded replay expiry

The authenticated router now acknowledges stale telemetry before receipt reservation. Location batches retain only in-window points; the original body is fingerprinted before the filtered body reaches the handler. The legacy offline location path also acknowledges expired items before creating another sync receipt and rejects old samples before timestamp normalization.

After deploying and independently testing the new router, Http.php and routes.php, a trusted host operator may preview the two receipt ledgers using the CLI with --table=api_client_requests_v2 or --table=offline_sync_logs and --live-http, --live-router, --live-routes pointing to the actual deployed files. The CLI compares all three SHA-256 digests against the reviewed checkout. Add --apply only after independently verifying a current private backup and restore. The automated production raw-log job intentionally does not enable receipt purging until a separate deployment/backup verification integration is available.

Only successful time-bearing q_ routine receipts older than 31 days are eligible, including a one-day replay safety margin. Business receipts, unknown/legacy UUID formats, uncertain receipts and offline conflicts/audited rows are preserved. The 31-day receipt window does not extend the raw 30-day location/activity window or seven-day health/heartbeat policy. No offline payload or receipt is exported. Verify age distribution and remaining allocations after deletion; do not infer physical space reclamation from row counts.

## Phase 3: verified private maintenance and allocation report

The 30-day policy also covers only explicit managerial notification types (station enter/exit, VPN/GPS/internet warnings, attendance event notification copies and daily report broadcasts), regardless of read state. Presence challenge notifications, payroll, arbitrary messages and unknown or malformed JSON are preserved. Formal attendance is not touched.

On the deployed host, the CLI-only cron entry supports `php cron.php database-log-retention inventory` and `php cron.php database-log-retention preview notifications`. It does not load routes or allow HTTP invocation. After actual isolated backup/restore verification, configure the private environment variable KHATYAR_LOG_RETENTION_BACKUP_MANIFEST to point to the fresh verified manifest, and use `php cron.php database-log-retention apply notifications`. Schedule one table at a time, stagger jobs, and keep the existing maintenance lock. If the manifest is missing, stale, mismatched or altered, the job fails without deletion. Rotate the verified backup daily; do not expose it under the web root.

The trusted checkout CLI `php php/tools/database_log_retention.php --inventory` returns metadata estimates and index definitions for audit. All CLI apply invocations now require `--backup-manifest=/private/verified.json`; receipt deletion additionally retains deployed-file hash verification. The previously configured GitHub raw-log job remains separately activation-gated. No automatic DDL or production backup upload is performed. The metadata report includes estimated allocated bytes, not physical disk reclamation. Inspect real index usage and hosting free disk before any controlled rebuild.
