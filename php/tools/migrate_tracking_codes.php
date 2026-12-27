<?php
declare(strict_types=1);
/** CLI fallback for 20261227_01_tracking_code_5digit.sql; run once during a maintenance window. */
if(PHP_SAPI!=='cli'){fwrite(STDERR,"CLI only\n");exit(2);}
require_once dirname(__DIR__).'/lib/Db.php';
$db=Db::pdo();$db->setAttribute(PDO::ATTR_ERRMODE,PDO::ERRMODE_EXCEPTION);
$count=(int)$db->query('SELECT COUNT(*) FROM school_complaints')->fetchColumn();
if($count>80000)throw new RuntimeException('Tracking migration stopped: more than 80000 rows exceed the approved safe allocation threshold.');
$column=static function(string $name)use($db):bool{$q=$db->prepare('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?');$q->execute(['school_complaints',$name]);return (int)$q->fetchColumn()>0;};
if(!$column('tracking_code'))$db->exec('ALTER TABLE school_complaints ADD COLUMN tracking_code CHAR(5) NULL');
if(!$column('legacy_tracking_code'))$db->exec('ALTER TABLE school_complaints ADD COLUMN legacy_tracking_code VARCHAR(40) NULL');
$db->exec('CREATE TABLE IF NOT EXISTS complaints_tracking_backup (id BIGINT UNSIGNED NOT NULL PRIMARY KEY, tracking_code VARCHAR(40) NULL, backed_up_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
$db->exec('UPDATE school_complaints SET legacy_tracking_code=CAST(tracking_code AS CHAR) WHERE legacy_tracking_code IS NULL AND tracking_code IS NOT NULL');
$backup=$db->prepare('INSERT INTO complaints_tracking_backup(id,tracking_code) SELECT id,CAST(tracking_code AS CHAR) FROM school_complaints ON DUPLICATE KEY UPDATE tracking_code=VALUES(tracking_code),backed_up_at=CURRENT_TIMESTAMP');$backup->execute();
$indexes=$db->query("SELECT DISTINCT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND COLUMN_NAME='tracking_code' AND NON_UNIQUE=0 AND INDEX_NAME<>'PRIMARY'")->fetchAll(PDO::FETCH_COLUMN);
foreach($indexes as $index)$db->exec('ALTER TABLE school_complaints DROP INDEX `'.str_replace('`','``',(string)$index).'`');
$rows=$db->query('SELECT id,legacy_tracking_code FROM school_complaints ORDER BY id')->fetchAll(PDO::FETCH_ASSOC);$used=[];
$update=$db->prepare('UPDATE school_complaints SET tracking_code=? WHERE id=?');
foreach($rows as $row){$old=(string)($row['legacy_tracking_code']??'');$candidate=preg_match('/^[0-9]{5,}$/D',$old)?substr($old,-5):'';if($candidate!==''&&(int)$candidate<10000)$candidate='';
 if($candidate===''||isset($used[$candidate])){for($tries=0;$tries<1000;$tries++){$candidate=(string)random_int(10000,99999);if(!isset($used[$candidate]))break;}if(isset($used[$candidate]))throw new RuntimeException('Could not allocate a unique five-digit code; restore from complaints_tracking_backup.');}
 $used[$candidate]=true;$update->execute([$candidate,(int)$row['id']]);
}
$bad=(int)$db->query('SELECT COUNT(*) FROM school_complaints WHERE tracking_code IS NULL OR CHAR_LENGTH(tracking_code)<>5')->fetchColumn();
if($bad!==0)throw new RuntimeException('Tracking verification failed; restore values from complaints_tracking_backup.');
$hasUnique=$db->query("SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='school_complaints' AND INDEX_NAME='uq_school_complaints_tracking_code_5'")->fetchColumn();
$db->exec('ALTER TABLE school_complaints MODIFY COLUMN tracking_code CHAR(5) NOT NULL');if(!(int)$hasUnique)$db->exec('ALTER TABLE school_complaints ADD UNIQUE KEY uq_school_complaints_tracking_code_5 (tracking_code)');
$bad=(int)$db->query('SELECT COUNT(*) FROM school_complaints WHERE tracking_code IS NULL OR CHAR_LENGTH(tracking_code)<>5')->fetchColumn();
if($bad!==0)throw new RuntimeException('Post-DDL verification failed; recover using complaints_tracking_backup.');
fwrite(STDOUT,"PASS: {$count} school complaint tracking codes are unique five-digit values. Backup table: complaints_tracking_backup\n");
