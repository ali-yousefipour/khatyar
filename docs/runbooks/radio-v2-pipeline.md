# Radio v2 pipeline runbook

## Current rollout gates

- `radio.feature.enabled` is seeded as `false`; protected-window enforcement remains inactive until an approved operating change enables it.
- `telemetry.summary_activation_date` is seeded as `null`; mobile clients continue the existing activity-event path until a reviewed cutover date is published.
- Production DDL is manual. Never invoke these migrations from an HTTP request, GitHub scheduled job, or application startup.
- `receipt.audit_days=365` remains sensitive and requires the stored legal-review reference and a second administrator approval.

## Migration order

Run in the intended database only after a fresh private full backup and isolated restore verification:

1. `php/migrations/20261225_radio_v2_config.sql`
2. `php/migrations/20261226_radio_v2_pipeline.sql`
3. `php/migrations/20261227_mobile_config_legal_review_reference.sql`
4. `php/migrations/20261228_radio_v2_data_policy.sql`
5. `php/migrations/20261229_radio_v2_summary_identity.sql`

The first migration creates `mobile_config`, `mobile_config_audit`, `mobile_config_admin_limits`, and `mobile_config_proposals`. The pipeline migration creates daily summaries, minute metrics, and retention-run audit tables. These are additive `CREATE TABLE IF NOT EXISTS` statements and preserve existing values on re-run.

## Verification

- Confirm `radio.feature.enabled` is JSON `false`, `telemetry.summary_activation_date` is JSON `null`, and `user_activity_daily_summaries` plus the config/audit tables exist.
- The `20261229` migration restores `telemetry.upload_windows` and `retention.daily_summary_days` defaults if the `20261228` down file was mistakenly imported. It preserves any existing administrator value. A `.down.sql` file is rollback-only and must not be imported in the forward migration sequence.
- `GET /api/mobile/config` returns the client-safe poll and protected-window settings with an ETag; it does not return retention, receipt, or API rate-limit settings.
- `GET /api/admin/mobile-config/monitoring` returns hourly history, recent counters, schema distribution, alert state, and retention runs to an authenticated admin.
- Submit one synthetic daily summary to a disposable database and verify exact session/device match, revision 1, same-revision idempotency, higher-revision replacement, stale-revision rejection, and the `(user_id,device_id,local_date)` unique key.
- The daily uploader is a headless Android background task and does not depend on a foreground session. It uploads only in the configured 10:00–12:00 or 15:00–16:00 local windows, defers during protected windows, and keeps a bounded retry outbox.
- After the summary cutover date is approved, lifecycle and online/offline transitions are represented by daily summaries. GPS/Internet transitions and bill clicks remain in the limited operational ledger; heartbeats are dropped. Auth, attendance, VPN, and radio actions keep their explicit real-time paths.
- Daily summary rows are retained for 30 days by the bounded retention runner. Legacy `mobile_activity_daily_summaries` remains readable during dual-path fallback; new data is stored in the device-scoped table.
- On a real Android device, inspect `adb logcat -s KhatyarRadio` across the configured window and the next resume. The VM/CI contract does not prove device behavior.

## Retention schedule

After the migration and a currently verified private manifest are in place, configure the host cron to run the CLI-only command once daily during the 03:00–05:00 Tehran maintenance window:

```cron
15 3 * * * /usr/local/bin/php /absolute/path/to/php/app/cron.php database-log-retention apply-all
20 3 * * * /usr/local/bin/php /absolute/path/to/php/app/cron.php host-error-log-retention apply
```

The database process requires `KHATYAR_LOG_RETENTION_BACKUP_MANIFEST`, verifies the private dump and restore manifest, uses bounded batches and the maintenance lock, and records the result in `database_log_retention_runs`. Without the manifest or audit table, deletion fails closed. Check the CLI JSON result and the admin monitoring table after each first run. Receipt ledgers are not included in this host command.

The second command rotates the active PHP `error_log` when it is at least 64 MiB or older than 30 days, then expires only archives created by the tool. Set `KHATYAR_WEB_ROOT` to the actual web root and `KHATYAR_PRIVATE_ROOT` to a private sibling directory outside that root. Run `host-error-log-retention preview` first and verify permissions/ownership before enabling `apply` on the host. This repository change does not install or prove either cron entry on Production.

## Rollback

Stop application rollout and prevent config writes. Export the two config/audit tables and summary/metric/retention evidence if they must be retained. Roll back application code first. Only with explicit change approval, run the matching down migrations in reverse order:

1. `php/migrations/down/20261229_radio_v2_summary_identity.down.sql`
2. `php/migrations/down/20261228_radio_v2_data_policy.down.sql`
3. `php/migrations/down/20261227_mobile_config_legal_review_reference.down.sql`
4. `php/migrations/down/20261226_radio_v2_pipeline.down.sql`
5. `php/migrations/down/20261225_radio_v2_config.down.sql`

The final step drops configuration and approval history. Restore from the verified backup if required. Do not execute rollback against production as part of CI.

## Rollback triggers

Stop rollout for config-fetch error rate above 5% over five minutes, daily-summary upload errors above 10% over one hour, missing/invalid config schema, database connection pressure beyond the agreed 30-user limit, or any mismatch between the Android native source copies. Do not infer success from CI alone; require device evidence and a canary observation window.
