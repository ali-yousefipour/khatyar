-- Radio v2 Phase 1A: configuration schema; administrator MFA is intentionally out of scope.
-- MySQL 8 / MariaDB. Apply explicitly; never run DDL from an HTTP request.
CREATE TABLE IF NOT EXISTS mobile_config (
  config_key VARCHAR(100) NOT NULL,
  config_value JSON NOT NULL,
  classification ENUM('operational','sensitive','invariant') NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  version BIGINT UNSIGNED NOT NULL DEFAULT 1,
  updated_by BIGINT UNSIGNED NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (config_key),
  KEY idx_mobile_config_classification (classification)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mobile_config_audit (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  config_key VARCHAR(100) NOT NULL,
  old_value JSON NULL,
  new_value JSON NOT NULL,
  classification ENUM('operational','sensitive','invariant') NOT NULL,
  actor_id BIGINT UNSIGNED NOT NULL,
  change_reason VARCHAR(500) NOT NULL DEFAULT '',
  action ENUM('create','update','delete','approve','reject','publish','rollback') NOT NULL DEFAULT 'publish',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_mobile_config_audit_key_time (config_key, created_at),
  KEY idx_mobile_config_audit_actor_time (actor_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO mobile_config (config_key, config_value, classification, description)
VALUES
 ('radio.long_poll.enabled', 'true', 'operational', 'Enable bounded long polling for radio sessions'),
 ('radio.long_poll.timeout_seconds', '25', 'operational', 'Long-poll request timeout'),
 ('radio.poll.interval_seconds', '45', 'operational', 'Fallback radio polling interval'),
 ('radio.poll.jitter_percent', '20', 'operational', 'Randomized polling jitter'),
 ('radio.session.max_idle_seconds', '86400', 'sensitive', 'Maximum radio session idle duration'),
 ('radio.telemetry.retention_days', '30', 'sensitive', 'Aggregated telemetry retention'),
 ('config.minimum_client_schema_version', '1', 'operational', 'Minimum supported mobile config schema version'),
 ('radio.feature.enabled', 'false', 'invariant', 'Global feature gate; remains disabled until deployment approval')
ON DUPLICATE KEY UPDATE config_key=VALUES(config_key);

CREATE TABLE IF NOT EXISTS mobile_config_admin_limits (
  actor_id BIGINT UNSIGNED NOT NULL,
  limit_day DATE NOT NULL,
  changes_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  publishes_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (actor_id, limit_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
