# Radio v2 Phase 1A rollback runbook

## Scope
This runbook covers the Radio v2 configuration and audit schema only. Administrator 2FA is explicitly excluded from the product scope and no `admin_2fa` table is created.

## Preconditions
- Confirm the target database and application release.
- Take and verify a database backup.
- Export `mobile_config` and `mobile_config_audit` if audit evidence must be retained.
- Disable the Radio v2 feature flag before rolling back application code.

## Procedure
1. Stop deployment and prevent new configuration writes.
2. Verify the backup can be restored in an isolated database.
3. Execute `php/migrations/down/20261225_radio_v2_config.down.sql` against the intended database only.
4. Verify `mobile_config` and `mobile_config_audit` are absent.
5. Restore the prior application release.
6. Run the API smoke tests and inspect PHP/MySQL error logs.

## Local rollback verification
Run the migration, execute the down script, then run the migration and down script again against a disposable MySQL database. The sequence must complete without errors. Do not run this sequence against production.

## Safety
The down migration drops configuration and audit history. Preserve required records before execution. Production use requires an approved backup and explicit release authorization.

## Product decision
Administrator TOTP, backup codes, setup/verify/disable endpoints, UI, and MFA enforcement are not part of Phase 1A. Sensitive configuration changes use the approved Dual Approval workflow: a different administrator must approve the proposal before publication.
