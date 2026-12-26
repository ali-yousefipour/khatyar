# Raw database log retention

Policy: GPS and movement history is managerial information, not a payroll deduction. Formal attendance, payroll, bills, and business history are not deleted. Explicit security and operational audit logs expire after their reviewed 30-day window; unresolved replay receipts remain guarded.

| Table | Retention |
| --- | --- |
| location_pings | 30 days |
| user_activity | 30 days; heartbeat 7 days |
| station_exits | 30 days |
| vpn_events | 30 days |
| mobile_device_health | 7 days, except the latest referenced snapshot per device |
| activity_logs | 30 days for allowlisted telemetry and explicitly audited security mutations; unknown events preserved |
| notifications | 30 days for selected attendance, location, VPN, and daily-report notification types; other types preserved |
| attendance_reject_logs, attendance_recalculate_logs, shift_assignment_audit | 30 days |
| system_health_logs, mobile_error_logs | 30 days |
| sms_log, bale_message_log, backup_log | 30 days |
| report_audit, report_audit_logs, offline_sync_audit | 30 days; referenced rows remain protected by foreign-key validation |
| login_ip_attempts | 30 days (the login path already expires attempts sooner) |
| school_service_import_logs | 30 days |
| mobile_activity_daily_summaries, user_activity_daily_summaries | 30 days |
| cron_run_log | Preserved; stores latest state per cron key rather than append-only history |
| temp_line_driver_history | Preserved; business history dependency has not been cleared |

Older raw log reports cannot reconstruct their original detail after expiry. Keep the UI honest about this boundary. Do not equate missing historical telemetry with absence of an incident or change official attendance totals.

The scheduled GitHub workflow previews each table every 15 minutes. Deletion through GitHub requires explicit workflow dispatch of one allowlisted table, KHATYAR_LOG_RETENTION_ENABLED=true, and a fresh private restore-verified manifest configured on the host through KHATYAR_LOG_RETENTION_BACKUP_MANIFEST. The host CLI remains the preferred scheduled deletion mechanism; it enforces the same backup validation. A repository flag alone is not backup evidence. Workflow dispatch defaults to preview. This opt-in is intentionally not inferred from fixture tests. The workflow uses the existing pinned-FTPS and one-use authenticated probe pattern; the probe removes itself before processing. No new persistent web API is deployed.

CLI alternative from a trusted host with the repository and DB configuration: php php/tools/database_log_retention.php --table=location_pings (preview); add --apply only after backup verification. Each page commits deletion and its resume cursor together. The cursor loops to catch late arrivals, but a backlog takes multiple runs. Inspect sweep_complete, errors and count metrics. The job must not be declared complete until the backlog is cleared and age coverage is independently verified. Adjust scheduling/limits only using observed production latency.

The generic request-receipt and offline sync ledgers remain excluded because they prevent replay of possibly committed mutations; before expiring routine receipts, enforce event age at all ingestion paths, verify maximum offline retry age and preserve business receipts and unresolved operations. The append-only `offline_sync_audit` follows its own 30-day policy, while the parent receipt rows stay guarded. Separate this from location/telemetry log expiry. The existing financial/attendance records are out of scope.

No OPTIMIZE TABLE is performed automatically. Deletion makes pages reusable; physical disk reclamation requires a separate DBA-approved rebuild with sufficient disk and a maintenance window. Allocation estimates are not physical bytes reclaimed.

## Phase 2: bounded replay expiry

The authenticated router now acknowledges stale telemetry before receipt reservation. Location batches retain only in-window points; the original body is fingerprinted before the filtered body reaches the handler. The legacy offline location path also acknowledges expired items before creating another sync receipt and rejects old samples before timestamp normalization.

After deploying and independently testing the new router, Http.php and routes.php, a trusted host operator may preview the two receipt ledgers using the CLI with --table=api_client_requests_v2 or --table=offline_sync_logs and --live-http, --live-router, --live-routes pointing to the actual deployed files. The CLI compares all three SHA-256 digests against the reviewed checkout. Add --apply only after independently verifying a current private backup and restore. The automated production raw-log job intentionally does not enable receipt purging until a separate deployment/backup verification integration is available.

Only successful time-bearing q_ routine receipts older than 31 days are eligible, including a one-day replay safety margin. Business receipts, unknown/legacy UUID formats, uncertain receipts and offline conflicts/audited rows are preserved. The 31-day receipt window does not extend the raw 30-day location/activity window or seven-day health/heartbeat policy. No offline payload or receipt is exported. Verify age distribution and remaining allocations after deletion; do not infer physical space reclamation from row counts.

## Phase 3: verified private maintenance and allocation report

The 30-day policy also covers only explicit managerial notification types (station enter/exit, VPN/GPS/internet warnings, attendance event notification copies and daily report broadcasts), regardless of read state. Presence challenge notifications, payroll, arbitrary messages and unknown or malformed JSON are preserved. Formal attendance is not touched.

On the deployed host, the CLI-only cron entry supports `php cron.php database-log-retention inventory` and `php cron.php database-log-retention preview notifications`. It does not load routes or allow HTTP invocation. After actual isolated backup/restore verification, configure the private environment variable KHATYAR_LOG_RETENTION_BACKUP_MANIFEST to point to the fresh verified manifest, and use `php cron.php database-log-retention apply notifications`. Schedule one table at a time, stagger jobs, and keep the existing maintenance lock. If the manifest is missing, stale, mismatched or altered, the job fails without deletion. Rotate the verified backup daily; do not expose it under the web root.

The trusted checkout CLI `php php/tools/database_log_retention.php --inventory` returns metadata estimates and index definitions for audit. The `apply` mode requires `--backup-manifest=/private/verified.json`; receipt deletion additionally retains deployed-file hash verification. The explicitly authorized `apply-raw` host mode is the exception: it does not require a backup manifest, processes only the reviewed raw-log policies in bounded batches (up to 2,000 rows × 20 rounds per run, within the configured time budget), and continues to skip `api_client_requests_v2` and `offline_sync_logs` because their deployed expiry guard is not verified. Runs are still recorded with `backup_verified=0` in `database_log_retention_runs`.

For a daily cPanel run at 02:00, use the deployed absolute paths in this command:

```cron
0 2 * * * /usr/local/bin/php -q /home/ACCOUNT/public_html/cron.php database-log-retention apply-raw
```

Replace `/usr/local/bin/php` and `/home/ACCOUNT/public_html/cron.php` with the PHP binary and app path shown by the host. Successful runs are quiet; failures write a short JSON error to stderr and return a nonzero exit status for cPanel reporting. The audit table stores each run and marks `backup_verified=0`. The previously configured GitHub raw-log job remains separately activation-gated. No automatic DDL or production backup upload is performed. The metadata report includes estimated allocated bytes, not physical disk reclamation. Inspect real index usage and hosting free disk before any controlled rebuild.
