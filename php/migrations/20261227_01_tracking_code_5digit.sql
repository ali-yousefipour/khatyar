-- Convert all school complaint tracking codes to unique five-digit values.
-- Preferred runner: php tools/migrate_tracking_codes.php (random_int + recovery checks).
-- Recovery: before stage 2 restore with UPDATE school_complaints c JOIN complaints_tracking_backup b ON b.id=c.id SET c.tracking_code=b.tracking_code.
-- Stage 1: preflight capacity and preserve original codes before changing any index.
-- Stage 2: allocate unique five-digit codes and update rows.
-- Stage 3: verify values and apply CHAR(5) NOT NULL + UNIQUE.
-- This SQL fallback requires a MySQL client that supports DELIMITER and stored procedures.
CREATE TABLE IF NOT EXISTS complaints_tracking_backup (
 id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
 tracking_code VARCHAR(40) NULL,
 backed_up_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
DELIMITER $$
DROP PROCEDURE IF EXISTS assert_school_complaint_tracking_capacity$$
CREATE PROCEDURE assert_school_complaint_tracking_capacity()
BEGIN
  DECLARE total_rows BIGINT UNSIGNED DEFAULT 0;
  SELECT COUNT(*) INTO total_rows FROM school_complaints;
  IF total_rows>80000 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Tracking migration stopped: more than 80000 rows exceed the approved safe allocation threshold';
  END IF;
END$$
CALL assert_school_complaint_tracking_capacity()$$
DROP PROCEDURE assert_school_complaint_tracking_capacity$$
DELIMITER ;
SET @sc_has_tracking=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='tracking_code');
SET @sc_ddl=IF(@sc_has_tracking=0,'ALTER TABLE school_complaints ADD COLUMN tracking_code CHAR(5) NULL','SELECT 1');
PREPARE sc_stmt FROM @sc_ddl; EXECUTE sc_stmt; DEALLOCATE PREPARE sc_stmt;
SET @sc_has_legacy=(SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='legacy_tracking_code');
SET @sc_ddl=IF(@sc_has_legacy=0,'ALTER TABLE school_complaints ADD COLUMN legacy_tracking_code VARCHAR(40) NULL','SELECT 1');
PREPARE sc_stmt FROM @sc_ddl; EXECUTE sc_stmt; DEALLOCATE PREPARE sc_stmt;
DELIMITER $$
DROP PROCEDURE IF EXISTS migrate_school_complaint_tracking_code_5digit$$
CREATE PROCEDURE migrate_school_complaint_tracking_code_5digit()
BEGIN
  DECLARE done INT DEFAULT 0;
  DECLARE case_id BIGINT UNSIGNED;
  DECLARE old_code VARCHAR(40);
  DECLARE candidate CHAR(5);
  DECLARE attempts INT DEFAULT 0;
  DECLARE tracking_exists INT DEFAULT 0;
  DECLARE legacy_exists INT DEFAULT 0;
  DECLARE unique_name VARCHAR(64) DEFAULT NULL;
  DECLARE drop_sql TEXT;
  DECLARE cur CURSOR FOR
    SELECT id, legacy_tracking_code FROM school_complaints ORDER BY id;
  DECLARE CONTINUE HANDLER FOR NOT FOUND SET done=1;

  SELECT COUNT(*) INTO tracking_exists
    FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='tracking_code';
  IF tracking_exists=0 THEN
    ALTER TABLE school_complaints ADD COLUMN tracking_code CHAR(5) NULL;
  END IF;

  SELECT COUNT(*) INTO legacy_exists
    FROM information_schema.COLUMNS
   WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='legacy_tracking_code';
  IF legacy_exists=0 THEN
    ALTER TABLE school_complaints ADD COLUMN legacy_tracking_code VARCHAR(40) NULL;
  END IF;

  UPDATE school_complaints
     SET legacy_tracking_code=CAST(tracking_code AS CHAR)
   WHERE legacy_tracking_code IS NULL AND tracking_code IS NOT NULL;

  INSERT INTO complaints_tracking_backup(id,tracking_code)
    SELECT id,CAST(tracking_code AS CHAR) FROM school_complaints
    ON DUPLICATE KEY UPDATE tracking_code=VALUES(tracking_code),backed_up_at=CURRENT_TIMESTAMP;

  SELECT MAX(s.INDEX_NAME) INTO unique_name
    FROM information_schema.STATISTICS s
   WHERE s.TABLE_SCHEMA=DATABASE() AND s.TABLE_NAME='school_complaints'
     AND s.COLUMN_NAME='tracking_code' AND s.NON_UNIQUE=0 AND s.INDEX_NAME<>'PRIMARY'
   ;
  IF unique_name IS NOT NULL THEN
    SET drop_sql=CONCAT('ALTER TABLE school_complaints DROP INDEX `',REPLACE(unique_name,'`','``'),'`');
    SET @sc_drop_sql=drop_sql;
    PREPARE stmt FROM @sc_drop_sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
  END IF;

  CREATE TEMPORARY TABLE IF NOT EXISTS sc_tracking_code_map (
    complaint_id BIGINT UNSIGNED NOT NULL PRIMARY KEY,
    new_code CHAR(5) NOT NULL UNIQUE
  ) ENGINE=InnoDB;
  TRUNCATE TABLE sc_tracking_code_map;

  OPEN cur;
  code_loop: LOOP
    FETCH cur INTO case_id,old_code;
    IF done=1 THEN LEAVE code_loop; END IF;
    SET candidate=NULL;
    IF old_code IS NOT NULL AND old_code REGEXP '^[0-9]{5,}$' THEN
      SET candidate=RIGHT(old_code,5);
    END IF;
    IF candidate IS NULL OR candidate NOT REGEXP '^[0-9]{5}$' OR candidate<'10000'
       OR EXISTS(SELECT 1 FROM sc_tracking_code_map WHERE new_code=candidate) THEN
      SET attempts=0;
      retry_code: LOOP
        SET candidate=LPAD(10000+MOD(CRC32(CONCAT(UUID(),case_id,attempts)),90000),5,'0');
        SET attempts=attempts+1;
        IF NOT EXISTS(SELECT 1 FROM sc_tracking_code_map WHERE new_code=candidate) THEN
          LEAVE retry_code;
        END IF;
        IF attempts>=1000 THEN
          SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Could not allocate a unique five-digit complaint tracking code';
        END IF;
      END LOOP;
    END IF;
    INSERT INTO sc_tracking_code_map(complaint_id,new_code) VALUES(case_id,candidate);
  END LOOP;
  CLOSE cur;

  UPDATE school_complaints c
    JOIN sc_tracking_code_map m ON m.complaint_id=c.id
     SET c.tracking_code=m.new_code;
  DROP TEMPORARY TABLE sc_tracking_code_map;

  ALTER TABLE school_complaints
    MODIFY COLUMN tracking_code CHAR(5) NOT NULL,
    ADD UNIQUE KEY uq_school_complaints_tracking_code_5 (tracking_code);
  IF EXISTS(SELECT 1 FROM school_complaints WHERE tracking_code IS NULL OR CHAR_LENGTH(tracking_code)<>5) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Tracking migration verification failed; restore values from complaints_tracking_backup';
  END IF;
END$$
CALL migrate_school_complaint_tracking_code_5digit()$$
DROP PROCEDURE migrate_school_complaint_tracking_code_5digit$$
DELIMITER ;
-- Final acceptance query: the result must be zero.
SELECT COUNT(*) AS invalid_tracking_codes FROM school_complaints WHERE tracking_code IS NULL OR CHAR_LENGTH(tracking_code)<>5;
