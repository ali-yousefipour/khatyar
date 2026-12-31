<?php
require __DIR__.'/../lib/Media.php';
function ok($v,$m){if(!$v)throw new RuntimeException($m);}
$db=new PDO(getenv('RETENTION_TEST_DSN'),getenv('RETENTION_TEST_USER'),getenv('RETENTION_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("CREATE TABLE app_settings (`key` VARCHAR(100) PRIMARY KEY,value TEXT) ENGINE=InnoDB");
$db->exec("INSERT INTO app_settings VALUES('attachment_retention_days','30'),('form_attachment_retention_days','60')");
$db->exec("CREATE TABLE reports (id INT PRIMARY KEY,created_at DATETIME,attachment_path VARCHAR(255),attachment_data LONGTEXT) ENGINE=InnoDB");
$db->exec("CREATE TABLE official_visits (id INT PRIMARY KEY,created_at DATETIME,photo_path VARCHAR(255),photo_data LONGTEXT) ENGINE=InnoDB");
$db->exec("CREATE TABLE protected_refs (id INT PRIMARY KEY,file_path VARCHAR(255)) ENGINE=InnoDB");
$root=sys_get_temp_dir().'/retention-db-test-'.bin2hex(random_bytes(8));
mkdir($root.'/reports/2026/01',0700,true);mkdir($root.'/visits/2026/01',0700,true);
function mk($root,$type,$char,$days){$p='uploads/'.$type.'/2026/01/'.str_repeat($char,24).'.jpg';$f=$root.'/'.substr($p,8);file_put_contents($f,'sample');touch($f,time()-$days*86400);return $p;}
$old=mk($root,'reports','a',100);$shared=mk($root,'reports','b',100);$fresh=mk($root,'reports','c',1);$live=mk($root,'reports','d',100);$visit=mk($root,'visits','e',100);
$st=$db->prepare("INSERT INTO reports VALUES(?,DATE_SUB(NOW(),INTERVAL ? DAY),?,?)");
foreach([[1,100,$old,'base64'],[2,100,$shared,null],[3,100,$fresh,null],[4,1,$live,null]] as $r)$st->execute($r);
$db->prepare("INSERT INTO protected_refs VALUES(1,?)")->execute([$shared]);
$db->exec("CREATE TABLE api_client_requests_v2 (id INT PRIMARY KEY,path VARCHAR(255),file_path VARCHAR(255) NULL) ENGINE=InnoDB");
// A request URI is not a media owner even if it resembles a file path.
// Other actual ownership columns remain in the reference scan.
$db->prepare("INSERT INTO api_client_requests_v2 VALUES(1,?,?)")->execute([$old,$shared]);

$db->prepare("INSERT INTO official_visits VALUES(1,DATE_SUB(NOW(),INTERVAL 100 DAY),?,NULL)")->execute([$visit]);
$dry=MediaRetention::run($db,$root,true,20);
ok($dry['ok']&&$dry['sections']['reports']['rows']===2,'dry run identifies only eligible records');
ok($dry['sections']['reports']['deferred']===1,'dry run identifies the shared report attachment');
ok($dry['reference_scan']['complete'],'dry run completes ownership scan before declaring files eligible');
ok(is_file($root.'/'.substr($old,8)),'dry run preserves file');
ok((int)$db->query("SELECT COUNT(*) FROM information_schema.tables WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='media_retention_delete_queue'")->fetchColumn()===0,'dry run no DDL');
$rep=MediaRetention::run($db,$root,false,20);
ok($rep['ok']&&$rep['cleared_rows']===3,'apply rows: '.json_encode($rep));
ok($rep['cleared_legacy_payload_bytes']===6,'exact committed legacy payload byte count');
ok($rep['reference_scan']['complete']&&$rep['reference_scan']['field_probes_completed']===$rep['reference_scan']['fields_total'],'complete ownership scan before unlink');
ok($rep['deleted_files']===2&&$rep['deferred_shared']===1,'shared reference protected: '.json_encode($rep));
ok(!is_file($root.'/'.substr($old,8))&&!is_file($root.'/'.substr($visit,8)),'expired files removed');
ok(is_file($root.'/'.substr($shared,8))&&is_file($root.'/'.substr($fresh,8))&&is_file($root.'/'.substr($live,8)),'shared and recent preserved');
ok($db->query("SELECT photo_path FROM official_visits WHERE id=1")->fetchColumn()==='expired:retention','visit tombstone');
ok($db->query("SELECT attachment_path FROM reports WHERE id=3")->fetchColumn()===$fresh,'late file preserved');
ok((int)$db->query("SELECT COUNT(*) FROM media_retention_delete_queue")->fetchColumn()===1,'durable shared queue');
// An unrelated view is not a storage owner. Base-table references are still checked.
$db->exec("CREATE VIEW protected_view AS SELECT file_path FROM protected_refs");
$db->exec("DELETE FROM protected_refs");$db->exec("UPDATE media_retention_delete_queue SET next_attempt_at=NOW()");
$receiptShared=MediaRetention::run($db,$root,false,20,'queue');
ok($receiptShared['ok']&&$receiptShared['deferred_shared']===1&&is_file($root.'/'.substr($shared,8)),'receipt file_path remains protected');
$db->exec("UPDATE api_client_requests_v2 SET file_path=NULL");
$db->exec("UPDATE media_retention_delete_queue SET next_attempt_at=NOW()");
$again=MediaRetention::run($db,$root,false,20,'queue');
ok($again['ok']&&$again['deleted_files']===1&&$again['pending_queue']===0,'retries shared queue after ref removed');
$again=MediaRetention::run($db,$root,false,20,'queue');
ok($again['ok']&&$again['deleted_files']===0,'idempotent repeat');
$staged=mk($root,'reports','f',100);
$st->execute([5,100,$staged,null]);
$stage=MediaRetention::run($db,$root,false,20,'reports',true);
ok($stage['ok']&&$stage['cleared_rows']===1&&$stage['deleted_files']===0&&$stage['pending_queue']===1,'staging and physical delete isolated');
ok(is_file($root.'/'.substr($staged,8)),'stage preserves physical file');
$drain=MediaRetention::run($db,$root,false,20,'queue');
ok($drain['ok']&&$drain['deleted_files']===1&&$drain['pending_queue']===0,'drain staged work');
// A sparse eligible record must not force a full-table scan, nor be lost
// when the first bounded primary-key window contains no eligible rows.
$db->exec("DELETE FROM reports");
$db->exec("UPDATE media_retention_cursor SET last_id=0 WHERE section_name='reports'");
for($i=1;$i<=220;$i++)$st->execute([$i,1,null,null]);
$sparse=mk($root,'reports','1',100);
$st->execute([221,100,$sparse,null]);
$first=MediaRetention::run($db,$root,false,1,'reports',true);
ok($first['ok']&&$first['sections']['reports']['scanned_ids']===100&&$first['sections']['reports']['next_cursor']===100&&$first['cleared_rows']===0,'bounded empty window advances');
$second=MediaRetention::run($db,$root,false,1,'reports',true);
ok($second['ok']&&$second['sections']['reports']['next_cursor']===200&&$second['cleared_rows']===0,'second empty window advances');
$third=MediaRetention::run($db,$root,false,1,'reports',true);
ok($third['ok']&&$third['sections']['reports']['scanned_ids']===21&&$third['cleared_rows']===1,'sparse eligible row eventually staged');
$fourth=MediaRetention::run($db,$root,false,1,'reports',true);
ok($fourth['ok']&&$fourth['sections']['reports']['next_cursor']===0,'end of table resets cursor');
$drain=MediaRetention::run($db,$root,false,20,'queue');
ok($drain['ok']&&$drain['deleted_files']===1,'sparse queued file is deleted only after ownership scan');
// Financial receipt references are protected even after the retention
// source row is cleared. Verify online index creation and idempotent rerun.
$db->exec("CREATE TABLE company_card_payments (id INT PRIMARY KEY,receipt_file_path VARCHAR(512)) ENGINE=InnoDB");
$db->exec("CREATE TABLE company_request_payments (id INT PRIMARY KEY,receipt_file_path TEXT) ENGINE=InnoDB");
$db->exec("CREATE TABLE school_service_inspection_photos (id INT PRIMARY KEY,file_path VARCHAR(512) COLLATE utf8mb4_bin) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
for($i=0;$i<17;$i++)$db->exec("CREATE TABLE extra_reference_$i (id INT PRIMARY KEY,file_path VARCHAR(255)) ENGINE=InnoDB");
$financial=mk($root,'reports','2',100);
$st->execute([222,100,$financial,null]);
$db->prepare("INSERT INTO company_card_payments VALUES(1,?)")->execute([$financial]);
$db->prepare("INSERT INTO company_request_payments VALUES(1,?)")->execute(['/'.$financial]);
$db->prepare("INSERT INTO school_service_inspection_photos VALUES(1,?)")->execute([$financial]);
$db->prepare("INSERT INTO extra_reference_16 VALUES(1,?)")->execute([$financial]);
$ix=MediaRetention::ensureReferenceIndexes($db);
ok($ix['ok']&&$ix['indexes']['company_card_payments']==='created'&&$ix['indexes']['company_request_payments']==='created'&&$ix['indexes']['school_service_inspection_photos']==='created','online financial reference indexes '.json_encode($ix));
$ix2=MediaRetention::ensureReferenceIndexes($db);
ok($ix2['ok']&&$ix2['indexes']['company_card_payments']==='existing'&&$ix2['indexes']['company_request_payments']==='existing'&&$ix2['indexes']['school_service_inspection_photos']==='existing','index maintenance is idempotent');
$db->exec("UPDATE media_retention_cursor SET last_id=221 WHERE section_name='reports'");
$stage=MediaRetention::run($db,$root,false,20,'reports',true);
ok($stage['ok']&&$stage['cleared_rows']===1,'stage financial shared file');
$protect=MediaRetention::run($db,$root,false,20,'queue');
ok($protect['ok']&&$protect['deferred_shared']===1&&is_file($root.'/'.substr($financial,8)),'financial ownership protects file');
$db->exec("DELETE FROM company_card_payments");
$db->exec("UPDATE media_retention_delete_queue SET next_attempt_at=NOW()");
$protect=MediaRetention::run($db,$root,false,20,'queue');
ok($protect['ok']&&$protect['deferred_shared']===1,'leading-slash receipt path remains protected');
$db->exec("DELETE FROM company_request_payments");
$db->exec("UPDATE media_retention_delete_queue SET next_attempt_at=NOW()");
$school=MediaRetention::run($db,$root,false,20,'queue');
ok($school['ok']&&$school['deferred_shared']===1,'school ownership is preserved');
ok($school['reference_scan']['queries']<$school['reference_scan']['fields_total'],'multiple independent probes batched');
$db->exec("DELETE FROM school_service_inspection_photos");
$db->exec("UPDATE media_retention_delete_queue SET next_attempt_at=NOW()");
$late=MediaRetention::run($db,$root,false,20,'queue');
ok($late['ok']&&$late['deferred_shared']===1,'references in later batches remain protected');
$db->exec("DELETE FROM extra_reference_16");
$db->exec("UPDATE media_retention_delete_queue SET next_attempt_at=NOW()");
$drain=MediaRetention::run($db,$root,false,20,'queue');
ok($drain['ok']&&$drain['deleted_files']===1,'removed only after all financial references disappear');
echo "PASS MySQL retention, bounded cursor, exact payload bytes, batched cross-table ownership and indexed school/financial protection\n";
