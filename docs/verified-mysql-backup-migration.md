# Verified MySQL backup and controlled legacy-image migration

Run the CLI from a trusted operator host with MySQL command-line tools, access to the actual production MySQL database and a completely separate isolated restore server. Create two private (0600) MySQL client option files. Use a source account that can read the entire schema and its objects; the restore account must be authorized only for a new, empty `khatyar_restore_*` database on an isolated server. Disable the restore event scheduler, disconnect all outbound integrations, and prevent production schema changes while the backup is being made. Do not send backup files to GitHub Actions artifacts or web-accessible directories.

```bash
python3 php/tools/verified_mysql_backup.py \
  --source-cnf /private/source.cnf --source-db PRODUCTION_DB \
  --restore-cnf /private/restore.cnf --restore-db khatyar_restore_20261129 \
  --output-dir /private/khatyar-backups --attest-isolated-restore
```

A manifest is created only after restoring the dump, matching the table and object inventory, verifying exact restored row counts against the snapshot and checking its SHA-256. The tool rejects non-InnoDB base tables, nonempty restore schemas, the same server identity, and active restore events. This is a database backup, not a backup of external uploads. Preserve uploads and application configuration separately before migration.

Copy the verified manifest and dump securely to a private directory on the production CLI host (same owner, files mode 0600, directory mode 0700). A dry-run needs no manifest:

```bash
php php/app/legacy_image_audit.php schema
php php/app/migrate_images.php --section=reports --limit=5
```

After checking the preview, use the exact verified manifest file, explicit section and bounded cursor. The migration checks database identity, restore status, age (24 hours), file size and SHA-256 before any update.

```bash
php php/app/migrate_images.php --apply --backup-verified \
  --backup-manifest=/private/khatyar-backups/khatyar-YYYYMMDDTHHMMSSZ-xxxxxxxx.verified.json \
  --section=reports --limit=5 --cursors='{}'
```

Use the returned cursors verbatim in the next batch. Never blindly retry an ambiguous mutation; check the result and inventory. Run every supported section and `form_answers`; preserve invalid images and conflicts. After completion, repeat the read-only schema and column audits and total actual `source_bytes_cleared` and `jpeg_bytes_written`. MySQL DATA_LENGTH/INDEX_LENGTH/DATA_FREE are approximate allocated space, not guaranteed physical disk shrinkage. Do not run OPTIMIZE TABLE automatically on a shared production host.

Production credentials, restore evidence, and data contents must never be printed to CI logs. The integration workflow uses only synthetic databases.
