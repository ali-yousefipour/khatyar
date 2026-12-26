-- Device-scoped, revisioned daily summaries. Existing legacy summaries remain
-- available for the dual-path report fallback and are not rewritten here.
CREATE TABLE IF NOT EXISTS user_activity_daily_summaries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  device_id VARCHAR(120) NOT NULL,
  local_date DATE NOT NULL,
  timezone VARCHAR(64) NOT NULL,
  schema_version SMALLINT UNSIGNED NOT NULL,
  revision INT UNSIGNED NOT NULL,
  summary_json JSON NOT NULL,
  interval_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  payload_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_daily_summary_user_device_date (user_id,device_id,local_date),
  KEY idx_daily_summary_date_received (local_date,received_at),
  KEY idx_daily_summary_received (received_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Restore policy defaults if the earlier data-policy rollback was imported.
-- Existing administrator values remain unchanged.
INSERT INTO mobile_config (config_key,config_value,classification,description) VALUES
 ('telemetry.upload_windows','[{"start":"10:00","end":"12:00"},{"start":"15:00","end":"16:00"}]','sensitive','Local-time windows for daily summary upload, outside protected attendance windows'),
 ('retention.daily_summary_days','30','sensitive','Retention duration for daily aggregated telemetry summaries')
ON DUPLICATE KEY UPDATE config_value=mobile_config.config_value;
