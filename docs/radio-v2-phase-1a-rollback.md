# Radio v2 Phase 1A rollback runbook

## Scope
This runbook covers the Radio v2 configuration/audit schema and forward-only removal of the legacy `admin_2fa` table. Administrator 2FA is excluded from the product scope.

## Preconditions
- Confirm the target database and application release.
- Take and verify a database backup.
- Export `mobile_config` and `mobile_config_audit` if audit evidence must be retained.
- Disable the Radio v2 feature flag before rolling back application code.

## Procedure
1. Stop deployment and prevent new configuration writes.
2. Verify the backup can be restored in an isolated database.
3. Execute `php/migrations/down/20261227_mobile_config_legal_review_reference.down.sql` if the additive legal-reference migration was applied.
4. Execute `php/migrations/down/20261225_radio_v2_config.down.sql` against the intended database only.
5. If the 2FA-removal migration was applied and the previous release requires the legacy schema, execute `php/migrations/down/20261226_remove_admin_2fa.down.sql` only after a verified backup.
6. Verify `mobile_config`, `mobile_config_audit`, `mobile_config_proposals`, and `mobile_config_admin_limits` are absent.
7. Restore the prior application release.
8. Run the API smoke tests and inspect PHP/MySQL error logs.

## Local rollback verification
Run the migration, execute the down script, then run the migration and down script again against a disposable MySQL database. The sequence must complete without errors. Do not run this sequence against production.

## Safety
The down migration drops configuration and audit history. Preserve required records before execution. Production use requires an approved backup and explicit release authorization.

## Product decision
Administrator TOTP, backup codes, setup/verify/disable endpoints, UI, and MFA enforcement are not part of Phase 1A. Sensitive configuration changes use the approved Dual Approval workflow: a different administrator must approve the proposal before publication.

## Legacy administrator 2FA cleanup

Apply `php/migrations/20261226_remove_admin_2fa.sql` once on installations that may have applied the historical `20261225_radio_v2_config_2fa.sql`. Do not rewrite or replay the historical migration. The down migration recreates an empty legacy table only; enrolled secrets and backup codes require restoration from a verified database backup.
