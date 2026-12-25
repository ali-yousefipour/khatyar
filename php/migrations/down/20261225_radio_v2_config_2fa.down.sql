-- Radio v2 Phase 1A rollback. Export audit/config rows before executing if they contain required evidence.
DROP TABLE IF EXISTS admin_2fa;
DROP TABLE IF EXISTS mobile_config_audit;
DROP TABLE IF EXISTS mobile_config;
