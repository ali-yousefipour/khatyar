# Radio v2 Phase 1A rollback runbook

## Scope
This runbook covers only the Phase 1A configuration and administrator-MFA schema migration. It does not authorize a production rollback.

## Preconditions
- Confirm the target database and application release.
- Take and verify a database backup.
- Export `mobile_config` and `mobile_config_audit` if audit evidence must be retained.
- Disable the Radio v2 feature flag before rolling back application code.

## Procedure
1. Stop deployment and prevent new configuration writes.
2. Verify the backup can be restored in an isolated database.
3. Execute `php/migrations/down/20261225_radio_v2_config_2fa.down.sql` against the intended database only.
4. Verify all three tables are absent.
5. Restore the prior application release.
6. Run the API smoke tests and inspect PHP/MySQL error logs.

## Local rollback verification
Run the migration, execute the down script, then run the migration and down script again against a disposable MySQL database. The sequence must complete without errors. Do not run this sequence against production.

## Safety
The down migration drops administrator MFA enrollment and configuration audit history. Preserve required records before execution. Production use requires an approved backup and explicit release authorization.
