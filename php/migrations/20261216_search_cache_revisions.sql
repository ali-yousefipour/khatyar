CREATE TABLE IF NOT EXISTS search_cache_revision_meta (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  schema_version SMALLINT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS search_cache_line_revisions (
  line_id INT NOT NULL PRIMARY KEY,
  revision BIGINT UNSIGNED NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
INSERT INTO search_cache_revision_meta(id,schema_version) VALUES(1,0)
ON DUPLICATE KEY UPDATE schema_version=0;
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT id,1 FROM `lines` WHERE id>0
ON DUPLICATE KEY UPDATE revision=revision;
DROP TRIGGER IF EXISTS trg_search_cache_lines_ai;
CREATE TRIGGER trg_search_cache_lines_ai AFTER INSERT ON `lines` FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision) VALUES(NEW.id,1)
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_lines_au;
CREATE TRIGGER trg_search_cache_lines_au AFTER UPDATE ON `lines` FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT NEW.id,1 WHERE NOT (OLD.code <=> NEW.code AND OLD.origin <=> NEW.origin AND OLD.destination <=> NEW.destination)
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_lines_bd;
CREATE TRIGGER trg_search_cache_lines_bd BEFORE DELETE ON `lines` FOR EACH ROW
UPDATE search_cache_line_revisions SET revision=revision+1 WHERE line_id=OLD.id;
DROP TRIGGER IF EXISTS trg_search_cache_vehicles_ai;
CREATE TRIGGER trg_search_cache_vehicles_ai AFTER INSERT ON vehicles FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision) SELECT NEW.line_id,1 WHERE NEW.line_id IS NOT NULL
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_vehicles_au;
CREATE TRIGGER trg_search_cache_vehicles_au AFTER UPDATE ON vehicles FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT changed.line_id,1 FROM (
  SELECT OLD.line_id AS line_id UNION SELECT NEW.line_id AS line_id
) changed
WHERE changed.line_id IS NOT NULL AND NOT (OLD.plate <=> NEW.plate AND OLD.model_name <=> NEW.model_name AND OLD.model_year <=> NEW.model_year AND OLD.line_id <=> NEW.line_id)
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_vehicles_bd;
CREATE TRIGGER trg_search_cache_vehicles_bd BEFORE DELETE ON vehicles FOR EACH ROW
UPDATE search_cache_line_revisions SET revision=revision+1 WHERE line_id=OLD.line_id;
DROP TRIGGER IF EXISTS trg_search_cache_vehicle_drivers_ai;
CREATE TRIGGER trg_search_cache_vehicle_drivers_ai AFTER INSERT ON vehicle_drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT v.line_id,1 FROM vehicles v WHERE v.id=NEW.vehicle_id AND v.line_id IS NOT NULL
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_vehicle_drivers_au;
CREATE TRIGGER trg_search_cache_vehicle_drivers_au AFTER UPDATE ON vehicle_drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT DISTINCT v.line_id,1 FROM vehicles v WHERE v.id IN (OLD.vehicle_id,NEW.vehicle_id) AND v.line_id IS NOT NULL AND NOT (OLD.vehicle_id <=> NEW.vehicle_id AND OLD.driver_id <=> NEW.driver_id)
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_vehicle_drivers_bd;
CREATE TRIGGER trg_search_cache_vehicle_drivers_bd BEFORE DELETE ON vehicle_drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT v.line_id,1 FROM vehicles v WHERE v.id=OLD.vehicle_id AND v.line_id IS NOT NULL
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_drivers_ai;
CREATE TRIGGER trg_search_cache_drivers_ai AFTER INSERT ON drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicle_drivers vd JOIN vehicles v ON v.id=vd.vehicle_id WHERE vd.driver_id=NEW.id
  UNION SELECT t.line_id FROM temp_line_drivers t WHERE t.driver_id=NEW.id AND t.is_active=1
) affected WHERE affected.line_id IS NOT NULL
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_drivers_au;
CREATE TRIGGER trg_search_cache_drivers_au AFTER UPDATE ON drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicle_drivers vd JOIN vehicles v ON v.id=vd.vehicle_id WHERE vd.driver_id=NEW.id
  UNION SELECT t.line_id FROM temp_line_drivers t WHERE t.driver_id=NEW.id AND t.is_active=1
) affected WHERE affected.line_id IS NOT NULL AND NOT (OLD.first_name <=> NEW.first_name AND OLD.last_name <=> NEW.last_name AND OLD.national_id <=> NEW.national_id AND OLD.mobile <=> NEW.mobile)
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_drivers_bd;
CREATE TRIGGER trg_search_cache_drivers_bd BEFORE DELETE ON drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT affected.line_id,1 FROM (
  SELECT v.line_id FROM vehicle_drivers vd JOIN vehicles v ON v.id=vd.vehicle_id WHERE vd.driver_id=OLD.id
  UNION SELECT t.line_id FROM temp_line_drivers t WHERE t.driver_id=OLD.id AND t.is_active=1
) affected WHERE affected.line_id IS NOT NULL
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_temp_drivers_ai;
CREATE TRIGGER trg_search_cache_temp_drivers_ai AFTER INSERT ON temp_line_drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision) SELECT NEW.line_id,1 WHERE NEW.is_active=1
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_temp_drivers_au;
CREATE TRIGGER trg_search_cache_temp_drivers_au AFTER UPDATE ON temp_line_drivers FOR EACH ROW
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT changed.line_id,1 FROM (
  SELECT OLD.line_id AS line_id UNION SELECT NEW.line_id AS line_id
) changed
WHERE changed.line_id IS NOT NULL AND NOT (OLD.driver_id <=> NEW.driver_id AND OLD.line_id <=> NEW.line_id AND OLD.is_active <=> NEW.is_active)
ON DUPLICATE KEY UPDATE revision=revision+1;
DROP TRIGGER IF EXISTS trg_search_cache_temp_drivers_bd;
CREATE TRIGGER trg_search_cache_temp_drivers_bd BEFORE DELETE ON temp_line_drivers FOR EACH ROW
UPDATE search_cache_line_revisions SET revision=revision+1 WHERE line_id=OLD.line_id AND OLD.is_active=1;
-- Invalidate snapshots that may have been read while this additive trigger set was being installed.
INSERT INTO search_cache_line_revisions(line_id,revision)
SELECT id,1 FROM `lines` WHERE id>0
ON DUPLICATE KEY UPDATE revision=revision+1;
INSERT INTO search_cache_revision_meta(id,schema_version) VALUES(1,1)
ON DUPLICATE KEY UPDATE schema_version=VALUES(schema_version);

-- Rollback: drop the trg_search_cache_* triggers, then drop search_cache_line_revisions and search_cache_revision_meta. Keep temp_line_drivers because it can contain operational assignments.
