-- Radio v2 Phase 2-5 persistent server tables.
-- Apply only after reviewing a verified backup and rollback plan.
CREATE TABLE IF NOT EXISTS mobile_activity_daily_summaries (
  user_id INT NOT NULL,
  summary_date DATE NOT NULL,
  revision INT UNSIGNED NOT NULL,
  timezone VARCHAR(64) NOT NULL,
  payload JSON NOT NULL,
  payload_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  interval_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id,summary_date),
  KEY idx_mobile_daily_summary_date (summary_date,received_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS radio_v2_metrics_minute (
  metric_name VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  minute_bucket DATETIME NOT NULL,
  metric_value BIGINT UNSIGNED NOT NULL DEFAULT 0,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (metric_name,minute_bucket),
  KEY idx_radio_v2_metrics_hour (minute_bucket)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS database_log_retention_runs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  started_at DATETIME NOT NULL,
  finished_at DATETIME NULL,
  status ENUM('running','success','failed','busy') NOT NULL DEFAULT 'running',
  table_name VARCHAR(64) NULL,
  deleted_rows BIGINT UNSIGNED NOT NULL DEFAULT 0,
  duration_ms INT UNSIGNED NULL,
  error_code VARCHAR(64) NULL,
  backup_verified TINYINT(1) NOT NULL DEFAULT 0,
  runner VARCHAR(16) NOT NULL DEFAULT 'cli',
  PRIMARY KEY (id),
  KEY idx_retention_runs_time (started_at),
  KEY idx_retention_runs_status_time (status,started_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
