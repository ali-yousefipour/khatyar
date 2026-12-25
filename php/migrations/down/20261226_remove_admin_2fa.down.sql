-- Restores the legacy schema only; enrolled secrets and backup codes must come from a verified backup.
CREATE TABLE IF NOT EXISTS admin_2fa (
  user_id BIGINT UNSIGNED NOT NULL,
  secret_ciphertext VARBINARY(512) NOT NULL,
  backup_codes_json JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  verified_at DATETIME NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  KEY idx_admin_2fa_verified (verified_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
