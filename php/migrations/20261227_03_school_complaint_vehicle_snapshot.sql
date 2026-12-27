-- ثبت خودروی سرویسِ تأییدشده در پروندهٔ شکایت، مستقل از تغییرات بعدی خودرو.
SET @sc_db := DATABASE();
SET @sc_sql := IF(
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=@sc_db AND table_name='school_complaints' AND column_name='service_vehicle_id')=0,
  'ALTER TABLE school_complaints ADD COLUMN service_vehicle_id BIGINT UNSIGNED NULL AFTER company_snapshot',
  'SELECT 1'
);
PREPARE sc_stmt FROM @sc_sql; EXECUTE sc_stmt; DEALLOCATE PREPARE sc_stmt;

SET @sc_sql := IF(
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_schema=@sc_db AND table_name='school_complaints' AND column_name='service_vehicle_snapshot')=0,
  'ALTER TABLE school_complaints ADD COLUMN service_vehicle_snapshot JSON NULL AFTER service_vehicle_id',
  'SELECT 1'
);
PREPARE sc_stmt FROM @sc_sql; EXECUTE sc_stmt; DEALLOCATE PREPARE sc_stmt;

SET @sc_sql := IF(
  (SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema=@sc_db AND table_name='school_complaints' AND index_name='idx_sc_vehicle')=0,
  'ALTER TABLE school_complaints ADD KEY idx_sc_vehicle(service_vehicle_id)',
  'SELECT 1'
);
PREPARE sc_stmt FROM @sc_sql; EXECUTE sc_stmt; DEALLOCATE PREPARE sc_stmt;
