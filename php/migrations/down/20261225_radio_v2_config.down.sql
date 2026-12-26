-- Radio v2 Phase 1A rollback. Preserve audit evidence before execution when required.
DROP TABLE IF EXISTS mobile_config_proposals;
DROP TABLE IF EXISTS mobile_config_admin_limits;
DROP TABLE IF EXISTS mobile_config_audit;
DROP TABLE IF EXISTS mobile_config;
