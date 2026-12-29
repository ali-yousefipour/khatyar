-- Additive, rerunnable schema for Sepand student records and complaint snapshots.
CREATE TABLE IF NOT EXISTS school_service_sepand_students (
 id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
 national_code VARCHAR(10) NOT NULL,
 parent_mobile_number VARCHAR(20) NOT NULL,
 address VARCHAR(700) NULL,
 gender VARCHAR(30) NULL,
 grade VARCHAR(80) NULL,
 service_request_status VARCHAR(100) NULL,
 watchful VARCHAR(80) NULL,
 service_type VARCHAR(100) NULL,
 close_service VARCHAR(80) NULL,
 exceptional_student VARCHAR(80) NULL,
 tavan_yab VARCHAR(80) NULL,
 car_type VARCHAR(100) NULL,
 school_code VARCHAR(80) NULL,
 school_name VARCHAR(255) NULL,
 co_national_id VARCHAR(30) NULL,
 driver_national_code VARCHAR(10) NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 UNIQUE KEY uq_sepand_student_national_code (national_code),
 KEY idx_sepand_student_parent_mobile (parent_mobile_number),
 KEY idx_sepand_student_school (school_code),
 KEY idx_sepand_student_driver (driver_national_code),
 KEY idx_sepand_student_grade_status (grade,service_request_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET @ssv_has_student_vehicle_column=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_service_vehicles' AND COLUMN_NAME='sepand_student_national_code');
SET @ssv_ddl=IF(@ssv_has_student_vehicle_column=0,'ALTER TABLE school_service_vehicles ADD COLUMN sepand_student_national_code VARCHAR(10) NULL','SET @ssv_noop=1');
PREPARE ssv_student_stmt FROM @ssv_ddl;
EXECUTE ssv_student_stmt;
DEALLOCATE PREPARE ssv_student_stmt;
SET @ssv_has_student_vehicle_index=(SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_service_vehicles' AND INDEX_NAME='idx_ssv_sepand_student');
SET @ssv_ddl=IF(@ssv_has_student_vehicle_index=0,'ALTER TABLE school_service_vehicles ADD KEY idx_ssv_sepand_student (sepand_student_national_code)','SET @ssv_noop=1');
PREPARE ssv_student_stmt FROM @ssv_ddl;
EXECUTE ssv_student_stmt;
DEALLOCATE PREPARE ssv_student_stmt;

SET @sc_has_student_code=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='student_national_code');
SET @sc_ddl=IF(@sc_has_student_code=0,'ALTER TABLE school_complaints ADD COLUMN student_national_code VARCHAR(10) NULL AFTER service_vehicle_snapshot','SET @ssv_noop=1');
PREPARE sc_student_stmt FROM @sc_ddl;
EXECUTE sc_student_stmt;
DEALLOCATE PREPARE sc_student_stmt;
SET @sc_has_student_snapshot=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='student_snapshot');
SET @sc_ddl=IF(@sc_has_student_snapshot=0,'ALTER TABLE school_complaints ADD COLUMN student_snapshot LONGTEXT NULL AFTER student_national_code','SET @ssv_noop=1');
PREPARE sc_student_stmt FROM @sc_ddl;
EXECUTE sc_student_stmt;
DEALLOCATE PREPARE sc_student_stmt;
SET @sc_has_student_index=(SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND INDEX_NAME='idx_school_complaints_student');
SET @sc_ddl=IF(@sc_has_student_index=0,'ALTER TABLE school_complaints ADD KEY idx_school_complaints_student (student_national_code)','SET @ssv_noop=1');
PREPARE sc_student_stmt FROM @sc_ddl;
EXECUTE sc_student_stmt;
DEALLOCATE PREPARE sc_student_stmt;
