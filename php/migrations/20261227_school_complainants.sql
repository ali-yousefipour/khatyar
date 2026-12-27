-- Idempotent complainant portal schema. Safe to re-run from the deploy installer.
CREATE TABLE IF NOT EXISTS complainants (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 mobile VARCHAR(20) NOT NULL,
 full_name VARCHAR(200) NULL,
 token_version INT UNSIGNED NOT NULL DEFAULT 1,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_school_complainant_mobile (mobile)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS complainant_otp (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 mobile VARCHAR(20) NOT NULL,
 code_hash VARCHAR(255) NOT NULL,
 expires_at DATETIME NOT NULL,
 used_at DATETIME NULL,
 ip VARBINARY(16) NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 KEY idx_complainant_otp_rate (mobile,created_at),
 KEY idx_complainant_otp_expiry (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
SET @sc_has_complainant_id=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='complainant_id');
SET @sc_ddl=IF(@sc_has_complainant_id=0,'ALTER TABLE school_complaints ADD COLUMN complainant_id BIGINT UNSIGNED NULL','SELECT 1');
PREPARE sc_stmt FROM @sc_ddl;
EXECUTE sc_stmt;
DEALLOCATE PREPARE sc_stmt;
SET @sc_has_submission_key=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='submission_key');
SET @sc_ddl=IF(@sc_has_submission_key=0,'ALTER TABLE school_complaints ADD COLUMN submission_key CHAR(36) NULL','SELECT 1');
PREPARE sc_stmt FROM @sc_ddl;
EXECUTE sc_stmt;
DEALLOCATE PREPARE sc_stmt;
SET @sc_has_complaint_type=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='complaint_type');
SET @sc_ddl=IF(@sc_has_complaint_type=0,"ALTER TABLE school_complaints ADD COLUMN complaint_type VARCHAR(16) NOT NULL DEFAULT 'phone'",'SELECT 1');
PREPARE sc_stmt FROM @sc_ddl;
EXECUTE sc_stmt;
DEALLOCATE PREPARE sc_stmt;
SET @sc_has_key=(SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND INDEX_NAME='uq_school_complaint_submission_key');
SET @sc_ddl=IF(@sc_has_key=0,'ALTER TABLE school_complaints ADD UNIQUE KEY uq_school_complaint_submission_key (submission_key)','SELECT 1');
PREPARE sc_stmt FROM @sc_ddl;
EXECUTE sc_stmt;
DEALLOCATE PREPARE sc_stmt;
SET @sc_has_complainant_index=(SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND INDEX_NAME='idx_school_complaints_complainant');
SET @sc_ddl=IF(@sc_has_complainant_index=0,'ALTER TABLE school_complaints ADD KEY idx_school_complaints_complainant (complainant_id,created_at)','SELECT 1');
PREPARE sc_stmt FROM @sc_ddl;
EXECUTE sc_stmt;
DEALLOCATE PREPARE sc_stmt;
