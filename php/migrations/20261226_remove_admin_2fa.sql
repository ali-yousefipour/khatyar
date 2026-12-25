-- Forward-only cleanup for installations that applied the historical Phase 1A migration.
-- Back up the database before applying; dropping this table permanently removes enrolled MFA material.
DROP TABLE IF EXISTS admin_2fa;
