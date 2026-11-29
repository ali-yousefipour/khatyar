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

The scheduled workflow previews each table and, only after the operator independently verifies a private backup and isolated restore and sets repository variable KHATYAR_LOG_RETENTION_ENABLED=true, applies bounded expiry every 15 minutes. Workflow dispatch defaults to preview. This opt-in is intentionally not inferred from fixture tests. The workflow uses the existing pinned-FTPS and one-use authenticated probe pattern; the probe removes itself before processing. No new persistent web API is deployed.

CLI alternative from a trusted host with the repository and DB configuration: php php/tools/database_log_retention.php --table=location_pings (preview); add --apply only after backup verification. Each page commits deletion and its resume cursor together. The cursor loops to catch late arrivals, but a backlog takes multiple runs. Inspect sweep_complete, errors and count metrics. The job must not be declared complete until the backlog is cleared and age coverage is independently verified. Adjust scheduling/limits only using observed production latency.

The generic request-receipt and offline sync ledgers remain excluded because they prevent replay of possibly committed mutations; before expiring routine receipts, enforce event age at all ingestion paths, verify maximum offline retry age and preserve business receipts and unresolved operations. Separate this from location/telemetry log expiry. The existing financial/attendance records are out of scope.

No OPTIMIZE TABLE is performed automatically. Deletion makes pages reusable; physical disk reclamation requires a separate DBA-approved rebuild with sufficient disk and a maintenance window. Allocation estimates are not physical bytes reclaimed.
