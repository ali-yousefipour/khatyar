-- Khatyar compact telemetry receipts v1 (MySQL 8 / MariaDB).
-- Run only AFTER the corresponding Http.php and router have been deployed
-- and production smoke checks passed. No existing rows are deleted.
CREATE TABLE IF NOT EXISTS api_telemetry_receipts_v1 (
  request_hash BINARY(32) NOT NULL,
  fingerprint BINARY(32) NOT NULL,
  status_code SMALLINT UNSIGNED NOT NULL DEFAULT 102,
  result_json TEXT NULL,
  expires_at_epoch BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (request_hash),
  KEY idx_telemetry_receipt_expiry (expires_at_epoch)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Activation is explicit, because older application versions cannot read
-- compact receipts. Never roll back to an unaware Http.php after activation.
-- Verify the new table definition before enabling the writer.
INSERT INTO app_settings (`key`,value)
SELECT 'api_telemetry_receipts_v1_enabled','true'
WHERE EXISTS (
  SELECT 1 FROM information_schema.TABLES
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='api_telemetry_receipts_v1' AND ENGINE='InnoDB'
) AND (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='api_telemetry_receipts_v1'
    AND ((COLUMN_NAME IN ('request_hash','fingerprint') AND COLUMN_TYPE='binary(32)' AND IS_NULLABLE='NO')
      OR (COLUMN_NAME='status_code' AND DATA_TYPE='smallint' AND IS_NULLABLE='NO')
      OR (COLUMN_NAME='result_json' AND DATA_TYPE='text')
      OR (COLUMN_NAME='expires_at_epoch' AND DATA_TYPE='bigint' AND IS_NULLABLE='NO'))
)=5 AND (
  SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='api_telemetry_receipts_v1' AND INDEX_NAME='PRIMARY'
)=1 AND EXISTS (
  SELECT 1 FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='api_telemetry_receipts_v1'
    AND INDEX_NAME='PRIMARY' AND COLUMN_NAME='request_hash' AND SEQ_IN_INDEX=1
) AND EXISTS (
  SELECT 1 FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='api_telemetry_receipts_v1'
    AND INDEX_NAME='idx_telemetry_receipt_expiry' AND COLUMN_NAME='expires_at_epoch' AND SEQ_IN_INDEX=1
)
ON DUPLICATE KEY UPDATE value=VALUES(value);

SELECT 'api_telemetry_receipts_v1_enabled' AS setting, value AS enabled
FROM app_settings WHERE `key`='api_telemetry_receipts_v1_enabled';
