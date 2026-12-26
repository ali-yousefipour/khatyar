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
 ('radio.feature.enabled', 'false', 'invariant', 'Global feature gate; remains disabled until deployment approval'),
 ('radio.poll_interval_min_sec', '30', 'operational', 'Minimum radio poll interval in seconds'),
 ('radio.poll_interval_max_sec', '60', 'operational', 'Maximum radio poll interval in seconds'),
 ('radio.poll_doze_interval_sec', '120', 'operational', 'Radio poll interval while in Doze'),
 ('radio.poll_trigger_debounce_sec', '5', 'operational', 'Minimum interval between immediate poll triggers'),
 ('radio.poll_backoff_max_sec', '300', 'operational', 'Maximum retry backoff for radio polling'),
 ('radio.poll_resume_jitter_min_sec', '30', 'operational', 'Minimum resume jitter in seconds'),
 ('radio.poll_resume_jitter_max_sec', '60', 'operational', 'Maximum resume jitter in seconds'),
 ('telemetry.summary_interval_hours', '24', 'sensitive', 'Daily telemetry aggregation interval'),
 ('telemetry.summary_activation_date', 'null', 'sensitive', 'Local calendar date on which daily telemetry summaries replace high-volume client events; null keeps legacy path'),
 ('telemetry.pending_retention_days', '7', 'sensitive', 'Local pending telemetry retention'),
 ('telemetry.max_intervals_per_day', '256', 'operational', 'Maximum telemetry intervals per day'),
 ('telemetry.merge_gap_seconds', '60', 'operational', 'Gap threshold for merging telemetry intervals'),
 ('telemetry.max_payload_kb', '256', 'operational', 'Maximum telemetry upload payload size'),
 ('telemetry.upload_retry_max', '8', 'operational', 'Maximum telemetry upload retries'),
 ('telemetry.upload_backoff_max_sec', '21600', 'operational', 'Maximum telemetry upload retry backoff'),
 ('telemetry.upload_jitter_sec', '300', 'operational', 'Telemetry upload retry jitter'),
 ('protected_windows.enabled', 'true', 'sensitive', 'Enable protected polling windows'),
 ('protected_windows.timezone', '"Asia/Tehran"', 'sensitive', 'IANA timezone for protected windows'),
 ('protected_windows.attendance_hours', '[7,9,13,14,17,21,23]', 'sensitive', 'Attendance hours used to compute protected windows'),
 ('protected_windows.margin_minutes', '15', 'sensitive', 'Margin around attendance hours'),
 ('protected_windows.resume_jitter_min_sec', '30', 'sensitive', 'Minimum resume jitter after protected windows'),
 ('protected_windows.resume_jitter_max_sec', '60', 'sensitive', 'Maximum resume jitter after protected windows'),
 ('retention.default_days', '30', 'sensitive', 'Default retention duration'),
 ('retention.user_activity_days', '30', 'sensitive', 'User activity retention duration'),
 ('retention.activity_logs_days', '30', 'sensitive', 'Activity audit retention duration'),
 ('retention.location_pings_days', '30', 'sensitive', 'Location ping retention duration'),
 ('retention.vpn_events_days', '30', 'sensitive', 'VPN event retention duration'),
 ('retention.station_exits_days', '30', 'sensitive', 'Station exit retention duration'),
 ('retention.mobile_device_health_days', '7', 'sensitive', 'Mobile device health retention duration'),
 ('retention.cleanup_window_start', '"03:00"', 'sensitive', 'Daily cleanup window start'),
 ('retention.cleanup_window_end', '"05:00"', 'sensitive', 'Daily cleanup window end'),
 ('retention.batch_size', '2000', 'sensitive', 'Maximum rows per cleanup batch'),
 ('retention.max_rounds', '20', 'sensitive', 'Maximum cleanup rounds per run'),
 ('retention.execution_budget_sec', '18', 'sensitive', 'Cleanup execution time budget'),
 ('retention.cleanup_jitter_min_sec', '0', 'operational', 'Minimum cleanup start jitter'),
 ('retention.cleanup_jitter_max_sec', '1200', 'operational', 'Maximum cleanup start jitter'),
 ('api.rate_limit_default_per_minute', 'null', 'sensitive', 'Requires production baseline before activation'),
 ('api.rate_limit_attendance_per_minute', 'null', 'sensitive', 'Requires production baseline before activation'),
 ('api.rate_limit_telemetry_per_minute', 'null', 'sensitive', 'Requires production baseline before activation'),
 ('api.rate_limit_global_per_minute', 'null', 'sensitive', 'Requires production load baseline before activation'),
 ('config.fetch_interval_hours', '6', 'operational', 'Client configuration fetch interval'),
 ('config.minimum_client_schema_version', '1', 'sensitive', 'Minimum compatible client schema version'),
 ('receipt.regular_days', '30', 'operational', 'Regular receipt retention'),
 ('receipt.unresolved_days', '180', 'sensitive', 'Unresolved receipt retention'),
 ('receipt.conflict_days', '180', 'sensitive', 'Conflicting receipt retention'),
 ('receipt.failed_days', '90', 'sensitive', 'Failed receipt retention'),
 ('receipt.idempotency_guard_days', '31', 'invariant', 'Minimum idempotency guard retention'),
 ('receipt.audit_days', '365', 'sensitive', 'Receipt audit retention; legal review required')
ON DUPLICATE KEY UPDATE config_key=VALUES(config_key);

CREATE TABLE IF NOT EXISTS mobile_config_admin_limits (
  actor_id BIGINT UNSIGNED NOT NULL,
  limit_day DATE NOT NULL,
  changes_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  publishes_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (actor_id, limit_day)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mobile_config_proposals (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  config_key VARCHAR(100) NOT NULL,
  proposed_value JSON NOT NULL,
  previous_value JSON NULL,
  classification ENUM('operational','sensitive','invariant') NOT NULL,
  proposer_id BIGINT UNSIGNED NOT NULL,
  approver_id BIGINT UNSIGNED NULL,
  base_version BIGINT UNSIGNED NOT NULL,
  status ENUM('draft','approved','rejected','published','rolled_back') NOT NULL DEFAULT 'draft',
  change_reason VARCHAR(500) NOT NULL,
  review_reason VARCHAR(500) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  published_at DATETIME NULL,
  rolled_back_at DATETIME NULL,
  PRIMARY KEY (id),
  KEY idx_mobile_config_proposals_status_time (status,created_at),
  KEY idx_mobile_config_proposals_key_time (config_key,created_at),
  KEY idx_mobile_config_proposals_proposer (proposer_id,created_at),
  KEY idx_mobile_config_proposals_approver (approver_id,reviewed_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
