-- New evidence protocol; no rewriting of historical receipts.
CREATE TABLE IF NOT EXISTS image_operation_receipts_v1 (
  user_id INT NOT NULL,
  endpoint VARCHAR(96) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  operation_uuid VARCHAR(120) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  record_id INT NOT NULL,
  image_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  stored_sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id,endpoint,operation_uuid),
  KEY idx_image_receipt_record (endpoint,record_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
