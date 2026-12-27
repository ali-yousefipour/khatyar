-- Add bounded verification-attempt tracking for complainant OTP records.
SET @sc_otp_has_attempts=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='complainant_otp' AND COLUMN_NAME='attempts_count');
SET @sc_otp_ddl=IF(@sc_otp_has_attempts=0,'ALTER TABLE complainant_otp ADD COLUMN attempts_count TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER code_hash','SELECT 1');
PREPARE sc_otp_stmt FROM @sc_otp_ddl; EXECUTE sc_otp_stmt; DEALLOCATE PREPARE sc_otp_stmt;
SET @sc_otp_has_ip_index=(SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='complainant_otp' AND INDEX_NAME='idx_complainant_otp_ip_created');
SET @sc_otp_ddl=IF(@sc_otp_has_ip_index=0,'ALTER TABLE complainant_otp ADD KEY idx_complainant_otp_ip_created (ip,created_at)','SELECT 1');
PREPARE sc_otp_stmt FROM @sc_otp_ddl; EXECUTE sc_otp_stmt; DEALLOCATE PREPARE sc_otp_stmt;
