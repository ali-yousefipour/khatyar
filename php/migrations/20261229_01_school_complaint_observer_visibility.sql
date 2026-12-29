ALTER TABLE school_complaint_accounts
 ADD COLUMN can_observe TINYINT(1) NOT NULL DEFAULT 0 AFTER can_report;

ALTER TABLE school_complaint_events
 ADD COLUMN visibility JSON NULL AFTER body;

UPDATE school_complaint_events
 SET visibility=JSON_ARRAY('official','complainant')
 WHERE visibility IS NULL AND action IN ('created','reply','close');

UPDATE school_complaint_events
 SET visibility=JSON_ARRAY('official')
 WHERE visibility IS NULL;
