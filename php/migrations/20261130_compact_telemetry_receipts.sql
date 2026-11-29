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
VALUES ('api_telemetry_receipts_v1_enabled','true')
ON DUPLICATE KEY UPDATE value=VALUES(value);

SELECT 'telemetry_receipts_v1_enabled' AS status;
