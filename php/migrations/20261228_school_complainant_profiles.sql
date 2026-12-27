-- Persist the complainant's personal details after their first school complaint.
-- The guarded production deploy checks each column before adding it.
ALTER TABLE complainants
 ADD COLUMN first_name VARCHAR(100) NULL AFTER full_name,
 ADD COLUMN last_name VARCHAR(100) NULL AFTER first_name,
 ADD COLUMN address VARCHAR(700) NULL AFTER last_name;

-- Preserve names already stored by earlier versions when possible.
UPDATE complainants
 SET first_name = NULLIF(SUBSTRING_INDEX(TRIM(full_name), ' ', 1), ''),
     last_name = NULLIF(TRIM(SUBSTRING(TRIM(full_name), CHAR_LENGTH(SUBSTRING_INDEX(TRIM(full_name), ' ', 1)) + 1)), '')
 WHERE full_name IS NOT NULL AND TRIM(full_name) <> ''
   AND first_name IS NULL AND last_name IS NULL;
