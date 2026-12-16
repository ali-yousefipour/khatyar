-- Extend offline master-data revisions to every field returned to mobile.
-- Run after 20261216_search_cache_revisions.sql.
CREATE TABLE IF NOT EXISTS driver_profile_photos (
  driver_id INT NOT NULL PRIMARY KEY,
  photo_path VARCHAR(255) NOT NULL,
  captured_by INT NULL,
  confirmed_at DATETIME NOT NULL,
  updated_by INT NULL,
  updated_at DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

DROP TRIGGER IF EXISTS trg_search_cache_vehicles_au;
CREATE TRIGGER trg_search_cache_vehicles_au AFTER UPDATE ON vehicles FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT changed.line_id,1 FROM (
  SELECT OLD.line_id AS line_id UNION SELECT NEW.line_id AS line_id
) changed
WHERE changed.line_id IS NOT NULL AND NOT (
  OLD.plate <=> NEW.plate AND OLD.model_name <=> NEW.model_name AND OLD.model_year <=> NEW.model_year
  AND OLD.line_id <=> NEW.line_id AND OLD.line_text <=> NEW.line_text
  AND OLD.tech_inspection_expire <=> NEW.tech_inspection_expire AND OLD.insurance_expire <=> NEW.insurance_expire
  AND OLD.owner_national_id <=> NEW.owner_national_id AND OLD.beneficiary_national_id <=> NEW.beneficiary_national_id
)
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_vehicle_drivers_au;
CREATE TRIGGER trg_search_cache_vehicle_drivers_au AFTER UPDATE ON vehicle_drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT DISTINCT v.line_id,1 FROM vehicles v WHERE v.id IN (OLD.vehicle_id,NEW.vehicle_id)
  AND v.line_id IS NOT NULL
  AND NOT (OLD.vehicle_id <=> NEW.vehicle_id AND OLD.driver_id <=> NEW.driver_id
    AND OLD.role <=> NEW.role AND OLD.shift <=> NEW.shift AND OLD.line_code_in_line <=> NEW.line_code_in_line)
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_drivers_au;
CREATE TRIGGER trg_search_cache_drivers_au AFTER UPDATE ON drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicle_drivers vd JOIN vehicles v ON v.id=vd.vehicle_id WHERE vd.driver_id=NEW.id
  UNION SELECT t.line_id FROM temp_line_drivers t WHERE t.driver_id=NEW.id AND t.is_active=1
) affected WHERE affected.line_id IS NOT NULL AND NOT (
  OLD.first_name <=> NEW.first_name AND OLD.last_name <=> NEW.last_name
  AND OLD.national_id <=> NEW.national_id AND OLD.mobile <=> NEW.mobile
  AND OLD.father_name <=> NEW.father_name AND OLD.smart_no <=> NEW.smart_no AND OLD.gender <=> NEW.gender
  AND OLD.driver_type <=> NEW.driver_type AND OLD.operating_code <=> NEW.operating_code
  AND OLD.op_lic_status <=> NEW.op_lic_status AND OLD.op_lic_expire <=> NEW.op_lic_expire
  AND OLD.taxi_lic_status <=> NEW.taxi_lic_status AND OLD.taxi_lic_expire <=> NEW.taxi_lic_expire
  AND OLD.taxi_lic_issue <=> NEW.taxi_lic_issue
)
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_temp_drivers_au;
CREATE TRIGGER trg_search_cache_temp_drivers_au AFTER UPDATE ON temp_line_drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT changed.line_id,1 FROM (
  SELECT OLD.line_id AS line_id UNION SELECT NEW.line_id AS line_id
) changed
WHERE changed.line_id IS NOT NULL AND NOT (
  OLD.driver_id <=> NEW.driver_id AND OLD.line_id <=> NEW.line_id
  AND OLD.is_active <=> NEW.is_active AND OLD.line_code_in_line <=> NEW.line_code_in_line AND OLD.note <=> NEW.note
)
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_bills_ai;
CREATE TRIGGER trg_search_cache_bills_ai AFTER INSERT ON bills FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT DISTINCT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicles v WHERE v.plate=NEW.plate AND v.line_id IS NOT NULL
  UNION SELECT v.line_id FROM drivers d JOIN vehicle_drivers vd ON vd.driver_id=d.id JOIN vehicles v ON v.id=vd.vehicle_id
    WHERE d.national_id=NEW.national_id AND v.line_id IS NOT NULL
  UNION SELECT t.line_id FROM drivers d JOIN temp_line_drivers t ON t.driver_id=d.id
    WHERE d.national_id=NEW.national_id AND t.is_active=1 AND t.line_id IS NOT NULL
) affected
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_bills_au;
CREATE TRIGGER trg_search_cache_bills_au AFTER UPDATE ON bills FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT DISTINCT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicles v WHERE v.plate IN (OLD.plate,NEW.plate) AND v.line_id IS NOT NULL
  UNION SELECT v.line_id FROM drivers d JOIN vehicle_drivers vd ON vd.driver_id=d.id JOIN vehicles v ON v.id=vd.vehicle_id
    WHERE d.national_id IN (OLD.national_id,NEW.national_id) AND v.line_id IS NOT NULL
  UNION SELECT t.line_id FROM drivers d JOIN temp_line_drivers t ON t.driver_id=d.id
    WHERE d.national_id IN (OLD.national_id,NEW.national_id) AND t.is_active=1 AND t.line_id IS NOT NULL
) affected
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_bills_bd;
CREATE TRIGGER trg_search_cache_bills_bd BEFORE DELETE ON bills FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT DISTINCT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicles v WHERE v.plate=OLD.plate AND v.line_id IS NOT NULL
  UNION SELECT v.line_id FROM drivers d JOIN vehicle_drivers vd ON vd.driver_id=d.id JOIN vehicles v ON v.id=vd.vehicle_id
    WHERE d.national_id=OLD.national_id AND v.line_id IS NOT NULL
  UNION SELECT t.line_id FROM drivers d JOIN temp_line_drivers t ON t.driver_id=d.id
    WHERE d.national_id=OLD.national_id AND t.is_active=1 AND t.line_id IS NOT NULL
) affected
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_driver_photos_ai;
CREATE TRIGGER trg_search_cache_driver_photos_ai AFTER INSERT ON driver_profile_photos FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicle_drivers vd JOIN vehicles v ON v.id=vd.vehicle_id WHERE vd.driver_id=NEW.driver_id
  UNION SELECT t.line_id FROM temp_line_drivers t WHERE t.driver_id=NEW.driver_id AND t.is_active=1
) affected WHERE affected.line_id IS NOT NULL
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_driver_photos_au;
CREATE TRIGGER trg_search_cache_driver_photos_au AFTER UPDATE ON driver_profile_photos FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicle_drivers vd JOIN vehicles v ON v.id=vd.vehicle_id WHERE vd.driver_id IN (OLD.driver_id,NEW.driver_id)
  UNION SELECT t.line_id FROM temp_line_drivers t WHERE t.driver_id IN (OLD.driver_id,NEW.driver_id) AND t.is_active=1
) affected WHERE affected.line_id IS NOT NULL
  AND NOT (OLD.driver_id <=> NEW.driver_id AND OLD.photo_path <=> NEW.photo_path AND OLD.confirmed_at <=> NEW.confirmed_at AND OLD.updated_at <=> NEW.updated_at)
ON DUPLICATE KEY UPDATE revision=revision+1;

DROP TRIGGER IF EXISTS trg_search_cache_driver_photos_bd;
CREATE TRIGGER trg_search_cache_driver_photos_bd BEFORE DELETE ON driver_profile_photos FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicle_drivers vd JOIN vehicles v ON v.id=vd.vehicle_id WHERE vd.driver_id=OLD.driver_id
  UNION SELECT t.line_id FROM temp_line_drivers t WHERE t.driver_id=OLD.driver_id AND t.is_active=1
) affected WHERE affected.line_id IS NOT NULL
ON DUPLICATE KEY UPDATE revision=revision+1;

-- Change the validator schema so even clients that cached a pre-migration
-- payload receive one full refresh after this migration is installed.
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT id,1 FROM `lines` WHERE id>0
ON DUPLICATE KEY UPDATE revision=revision+1;
INSERT INTO search_cache_revision_meta(id,schema_version) VALUES(1,2)
ON DUPLICATE KEY UPDATE schema_version=2;
