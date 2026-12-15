-- Additive shadow-analysis storage. Existing attendance and image rows are never rewritten.
CREATE TABLE IF NOT EXISTS verification_ai_jobs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  check_id BIGINT UNSIGNED NOT NULL,
  user_id INT NOT NULL,
  request_id VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'queued',
  source_json JSON NOT NULL,
  attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  available_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  locked_at DATETIME NULL,
  processed_at DATETIME NULL,
  last_error_code VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_verification_ai_job_check (check_id),
  KEY idx_verification_ai_job_due (status,available_at,id),
  KEY idx_verification_ai_job_user_created (user_id,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_results (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  check_id BIGINT UNSIGNED NOT NULL,
  user_id INT NOT NULL,
  model_version VARCHAR(80) NOT NULL,
  location_json JSON NOT NULL,
  processing_ms INT UNSIGNED NOT NULL DEFAULT 0,
  analyzed_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_verification_ai_result_check (check_id),
  KEY idx_verification_ai_result_user_id (user_id,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_alerts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  check_id BIGINT UNSIGNED NOT NULL,
  user_id INT NOT NULL,
  priority VARCHAR(16) NOT NULL DEFAULT 'review',
  reason_codes JSON NOT NULL,
  review_status VARCHAR(24) NOT NULL DEFAULT 'pending',
  reviewed_by INT NULL,
  reviewed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_verification_ai_alert_check (check_id),
  KEY idx_verification_ai_alert_queue (review_status,priority,created_at,id),
  KEY idx_verification_ai_alert_user (user_id,created_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_reviews (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  alert_id BIGINT UNSIGNED NOT NULL,
  check_id BIGINT UNSIGNED NOT NULL,
  user_id INT NOT NULL,
  actor_id INT NOT NULL,
  target_user_id INT NULL,
  action VARCHAR(32) NOT NULL,
  actor_note TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_verification_ai_review_case (alert_id,id),
  KEY idx_verification_ai_review_actor (actor_id,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_settings (
  setting_key VARCHAR(64) NOT NULL PRIMARY KEY,
  value_json JSON NOT NULL,
  updated_by INT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  actor_id INT NOT NULL,
  alert_id BIGINT UNSIGNED NULL,
  check_id BIGINT UNSIGNED NULL,
  action VARCHAR(32) NOT NULL,
  detail_json JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_verification_ai_audit_actor (actor_id,created_at,id),
  KEY idx_verification_ai_audit_case (alert_id,created_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_notification_outbox (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  alert_id BIGINT UNSIGNED NOT NULL,
  recipient_id INT NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'queued',
  attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  available_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  locked_at DATETIME NULL,
  sent_at DATETIME NULL,
  last_error_code VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_verification_ai_notice (alert_id,recipient_id),
  KEY idx_verification_ai_notice_due (status,available_at,id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Safe first-run defaults: location-only shadow processing.
INSERT IGNORE INTO verification_ai_settings(setting_key,value_json) VALUES
  ('enabled','true'),
  ('shadow_mode','true'),
  ('location_enabled','true'),
  ('minimum_gps_accuracy_m','100'),
  ('max_fix_age_seconds','300'),
  ('boundary_tolerance_m','20'),
  ('station_radius_override_m','0'),
  ('max_attempts','5'),
  ('worker_batch_size','5'),
  ('notifications_enabled','false');
