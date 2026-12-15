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
  selfie_state VARCHAR(32) NOT NULL DEFAULT 'unavailable',
  station_image_state VARCHAR(32) NOT NULL DEFAULT 'unavailable',
  selfie_fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL COMMENT 'Keyed image digest for exact duplicate detection',
  station_fingerprint CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NULL COMMENT 'Keyed image digest for exact duplicate detection',
  processing_ms INT UNSIGNED NOT NULL DEFAULT 0,
  analyzed_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_verification_ai_result_check (check_id),
  KEY idx_verification_ai_result_user_id (user_id,id),
  KEY idx_verification_ai_selfie_fingerprint (user_id,selfie_fingerprint),
  KEY idx_verification_ai_station_fingerprint (user_id,station_fingerprint)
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

CREATE TABLE IF NOT EXISTS verification_ai_feedback (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  alert_id BIGINT UNSIGNED NOT NULL,
  check_id BIGINT UNSIGNED NOT NULL,
  actor_id INT NOT NULL,
  feedback_label VARCHAR(40) NOT NULL,
  model_version VARCHAR(80) NOT NULL,
  training_status VARCHAR(20) NOT NULL DEFAULT 'unreviewed',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_verification_ai_feedback_case (alert_id,id),
  KEY idx_verification_ai_feedback_training (training_status,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_models (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  model_key VARCHAR(48) NOT NULL,
  version VARCHAR(80) NOT NULL,
  provider VARCHAR(48) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'unapproved',
  metrics_json JSON NULL,
  approved_by INT NULL,
  approved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_verification_ai_model_version (model_key,version),
  KEY idx_verification_ai_model_state (model_key,status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_settings (
  setting_key VARCHAR(64) NOT NULL PRIMARY KEY,
  value_json JSON NOT NULL,
  updated_by INT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verification_ai_training_runs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  model_key VARCHAR(48) NOT NULL,
  base_version VARCHAR(80) NULL,
  candidate_version VARCHAR(80) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'prepared',
  sample_counts_json JSON NULL,
  metrics_json JSON NULL,
  started_at DATETIME NULL,
  completed_at DATETIME NULL,
  approved_by INT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_verification_ai_training_state (status,created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS user_face_references (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  presence_check_id BIGINT UNSIGNED NULL,
  source_kind VARCHAR(24) NOT NULL,
  source_ref VARCHAR(255) NOT NULL,
  consent_status VARCHAR(16) NOT NULL DEFAULT 'unknown',
  consent_record_id BIGINT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  approved_by INT NULL,
  approved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_face_reference (user_id,source_kind,source_ref),
  KEY idx_user_face_reference_active (user_id,is_active,consent_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS station_image_references (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  geofence_id INT NULL,
  line_id INT NULL,
  presence_check_id BIGINT UNSIGNED NULL,
  source_kind VARCHAR(24) NOT NULL,
  source_ref VARCHAR(255) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  approved_by INT NULL,
  approved_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_station_image_reference (source_kind,source_ref),
  KEY idx_station_image_reference_location (line_id,geofence_id,is_active)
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

-- Safe first-run defaults: rules-only shadow processing; no face or scene model is active.
INSERT IGNORE INTO verification_ai_settings(setting_key,value_json) VALUES
  ('enabled','true'),
  ('shadow_mode','true'),
  ('location_enabled','true'),
  ('duplicate_enabled','true'),
  ('face_enabled','false'),
  ('station_enabled','false'),
  ('minimum_gps_accuracy_m','100'),
  ('max_fix_age_seconds','300'),
  ('boundary_tolerance_m','20'),
  ('station_radius_override_m','0'),
  ('minimum_image_width','240'),
  ('minimum_image_height','240'),
  ('max_attempts','5'),
  ('worker_batch_size','5'),
  ('notifications_enabled','false');
