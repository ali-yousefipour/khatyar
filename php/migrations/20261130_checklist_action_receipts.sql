-- Durable checklist receipt. No changes to previous checklist records.
CREATE TABLE IF NOT EXISTS checklist_action_receipts (
  user_id INT NOT NULL,
  client_uuid VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  submission_id INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id,client_uuid),
  KEY idx_checklist_receipt_submission (submission_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
