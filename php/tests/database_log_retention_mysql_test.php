<?php
require_once __DIR__.'/../lib/DatabaseLogRetention.php';
$db=new PDO(getenv('LOG_RETENTION_TEST_DSN'),getenv('LOG_RETENTION_TEST_USER'),getenv('LOG_RETENTION_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
function check($condition,$message){if(!$condition)throw new RuntimeException($message);}
function countRows($db,$table){return (int)$db->query("SELECT COUNT(*) FROM $table")->fetchColumn();}
$key=chr(96).'key'.chr(96);
$db->exec("CREATE TABLE app_settings($key VARCHAR(191) PRIMARY KEY,value JSON NOT NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE database_log_retention_runs(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,started_at DATETIME NOT NULL,finished_at DATETIME NULL,status ENUM('running','success','failed','busy') NOT NULL,table_name VARCHAR(64) NULL,deleted_rows BIGINT UNSIGNED NOT NULL DEFAULT 0,duration_ms INT UNSIGNED NULL,error_code VARCHAR(64) NULL,backup_verified TINYINT(1) NOT NULL DEFAULT 0,runner VARCHAR(16) NOT NULL DEFAULT 'cli',KEY idx_retention_runs_time(started_at)) ENGINE=InnoDB");
foreach(['location_pings'=>'captured_at','vpn_events'=>'created_at','station_exits'=>'exited_at'] as $table=>$date){
    $db->exec("CREATE TABLE $table(id BIGINT PRIMARY KEY,$date DATETIME NOT NULL) ENGINE=InnoDB");
    $db->exec("INSERT INTO $table VALUES (1,NOW()-INTERVAL 31 DAY),(2,NOW()-INTERVAL 29 DAY),(3,NOW()-INTERVAL 60 DAY)");
}
$db->exec("CREATE TABLE user_activity(id BIGINT PRIMARY KEY,at DATETIME NOT NULL,kind VARCHAR(40)) ENGINE=InnoDB");
$db->exec("INSERT INTO user_activity VALUES(1,NOW()-INTERVAL 31 DAY,'gps_off'),(2,NOW()-INTERVAL 8 DAY,'heartbeat'),(3,NOW()-INTERVAL 8 DAY,'gps_on'),(4,NOW()-INTERVAL 2 DAY,'heartbeat')");
$db->exec("CREATE TABLE mobile_device_health(id BIGINT PRIMARY KEY,user_id BIGINT NOT NULL,device_key VARCHAR(191) NOT NULL,captured_at DATETIME NOT NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE mobile_device_health_latest(user_id BIGINT NOT NULL,device_key VARCHAR(191) NOT NULL,health_id BIGINT,PRIMARY KEY(user_id,device_key)) ENGINE=InnoDB");
$db->exec("INSERT INTO mobile_device_health VALUES(1,1,'test',NOW()-INTERVAL 10 DAY),(2,1,'test',NOW()-INTERVAL 9 DAY),(3,2,'other',NOW()-INTERVAL 1 DAY)");
$db->exec("INSERT INTO mobile_device_health_latest VALUES(1,'test',2)");
$db->exec("CREATE TABLE activity_logs(id BIGINT PRIMARY KEY,created_at DATETIME NOT NULL,event VARCHAR(40),meta LONGTEXT) ENGINE=InnoDB");
$s=$db->prepare("INSERT INTO activity_logs VALUES (?,NOW()-INTERVAL 31 DAY,?,?)");
$s->execute([1,'api_action','{"route":"/api/activity/telemetry"}']);
$s->execute([2,'api_action','{"route":"/api/my/checkin"}']);
$s->execute([3,'security_event','{"route":"/api/locations"}']);
$s->execute([4,'api_action','invalid json']);
$db->exec("CREATE TABLE notifications(id BIGINT PRIMARY KEY,created_at DATETIME NOT NULL,data LONGTEXT,is_read TINYINT) ENGINE=InnoDB");
$s=$db->prepare("INSERT INTO notifications VALUES (?,NOW()-INTERVAL ? DAY,?,?)");
$s->execute([1,31,'{"type":"gps_off"}',0]);
$s->execute([2,31,'{"type":"station_exit"}',1]);
$s->execute([3,31,'{"type":"presence_check"}',1]);
$s->execute([4,31,'{"type":"payroll"}',1]);
$s->execute([5,29,'{"type":"vpn_on"}',1]);
$s->execute([6,31,'invalid json',1]);
$inventory=DatabaseLogRetention::inventory($db);
check($inventory['ok']&&$inventory['approximate']&&$inventory['physical_space_reclaimed']===null&&$inventory['totals']['table_count']>=7,'metadata inventory');
$db->exec("CREATE TABLE staff_attendance(id BIGINT PRIMARY KEY) ENGINE=InnoDB");
$db->exec("INSERT INTO staff_attendance VALUES(1)");
$db->exec("CREATE TABLE api_client_requests_v2(id BIGINT PRIMARY KEY,client_uuid VARCHAR(191),method VARCHAR(10),path VARCHAR(255),status_code INT,created_at DATETIME,completed_at DATETIME NULL) ENGINE=InnoDB");
$uuid='q_'.base_convert((string)((time()-40*86400)*1000),10,36).'_abc';
$recent='q_'.base_convert((string)(time()*1000),10,36).'_abc';
$s=$db->prepare("INSERT INTO api_client_requests_v2 VALUES(?,?, 'POST',?,?,NOW()-INTERVAL 40 DAY,NOW()-INTERVAL 40 DAY)");
$s->execute([1,$uuid,'/api/locations',200]);
$s->execute([2,$uuid,'/api/my/checkin',200]);
$s->execute([3,$recent,'/api/locations',200]);
$s->execute([4,$uuid,'/api/locations',102]);
$s->execute([5,'legacy-unknown','/api/locations',200]);
$s->execute([6,strtoupper($uuid),'/api/locations',200]);
$preview=DatabaseLogRetention::run($db,false,2,4);
check($preview['ok']&&$preview['deleted_rows']===0&&$preview['tables']['location_pings']['eligible']===2,'preview '.json_encode($preview));
check(countRows($db,'app_settings')===0&&countRows($db,'location_pings')===3,'preview must not mutate');
$r=DatabaseLogRetention::run($db,true,1,1,'location_pings');
check($r['ok']&&$r['deleted_rows']===1&&countRows($db,'location_pings')===2,'first page');
$r=DatabaseLogRetention::run($db,true,2,4);
check($r['ok']&&$r['tables']['location_pings']['deleted']===1,'resume '.json_encode($r));
foreach(['location_pings','vpn_events','station_exits'] as $t)check(countRows($db,$t)===1,'30-day cap '.$t);
check($db->query("SELECT GROUP_CONCAT(id ORDER BY id) FROM user_activity")->fetchColumn()==='3,4','activity and heartbeat policy');
check($db->query("SELECT GROUP_CONCAT(id ORDER BY id) FROM mobile_device_health")->fetchColumn()==='2,3','retain latest device reference');
check($db->query("SELECT GROUP_CONCAT(id ORDER BY id) FROM activity_logs")->fetchColumn()==='2,3,4','retain business/security/unknown audit rows');
check($db->query("SELECT GROUP_CONCAT(id ORDER BY id) FROM notifications")->fetchColumn()==='3,4,5,6','only old field notices removed; preserve presence, payroll, fresh and unknown');
check(countRows($db,'staff_attendance')===1&&countRows($db,'api_client_requests_v2')===6,'preserve business data and replay receipts');
$r=DatabaseLogRetention::run($db,true,10,2);
check($r['ok']&&$r['deleted_rows']===0,'idempotence');
$r=DatabaseLogRetention::run($db,true,10,2,'api_client_requests_v2',true);
check($r['ok']&&$r['deleted_rows']===1,'verified receipt expiry '.json_encode($r));
check($db->query("SELECT GROUP_CONCAT(id ORDER BY id) FROM api_client_requests_v2")->fetchColumn()==='2,3,4,5,6','protect recent, uncertain, legacy and business receipts');
$db->exec("CREATE TABLE offline_sync_logs(id BIGINT PRIMARY KEY,client_uuid VARCHAR(191),source_path VARCHAR(191),status VARCHAR(20),created_at DATETIME,processed_at DATETIME NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE offline_sync_audit(id BIGINT PRIMARY KEY,offline_sync_id BIGINT NOT NULL,INDEX(offline_sync_id)) ENGINE=InnoDB");
$s=$db->prepare("INSERT INTO offline_sync_logs VALUES(?,?,?,?,NOW()-INTERVAL 40 DAY,NOW()-INTERVAL 40 DAY)");
$s->execute([1,$uuid,'/locations','processed']);
$s->execute([2,$uuid,'/my/checkin','processed']);
$s->execute([3,$uuid,'/locations','failed']);
$s->execute([4,$uuid,'/api/locations','processed']);
$db->exec("INSERT INTO offline_sync_audit VALUES(1,4)");
$r=DatabaseLogRetention::run($db,true,10,2,'offline_sync_logs');
check($r['ok']&&$r['deleted_rows']===0&&countRows($db,'offline_sync_logs')===4,'offline guard');
$r=DatabaseLogRetention::run($db,true,10,2,'offline_sync_logs',true);
check($r['ok']&&$r['deleted_rows']===1,'offline receipt purge '.json_encode($r));
check($db->query("SELECT GROUP_CONCAT(id ORDER BY id) FROM offline_sync_logs")->fetchColumn()==='2,3,4','preserve business, failed and audited items');
$db->exec("CREATE TABLE retention_fk_fixture(id BIGINT PRIMARY KEY,ref BIGINT,FOREIGN KEY(ref) REFERENCES location_pings(id) ON DELETE CASCADE) ENGINE=InnoDB");
$r=DatabaseLogRetention::run($db,true,10,2,'location_pings');
check(!$r['ok']&&$r['tables']['location_pings']['error']==='referenced_table','fail closed on cascade');
check(countRows($db,'database_log_retention_runs')>=8,'retention audit history missing');
check((int)$db->query("SELECT COUNT(*) FROM database_log_retention_runs WHERE status IN ('success','failed') AND finished_at IS NOT NULL")->fetchColumn()>=8,'retention audit completion status missing');

// Synthetic manifest exercises the verifier; it is NOT production restore evidence.
$dir=sys_get_temp_dir().'/khatyar-retention-test-'.bin2hex(random_bytes(8));
mkdir($dir,0700);
$dumpName='khatyar-20261129T000000Z-12345678.sql.gz';
$dump=$dir.'/'.$dumpName;$manifest=$dir.'/verified.json';
try {
    file_put_contents($dump,'synthetic backup fixture');chmod($dump,0600);
    $identity=(string)$db->query("SELECT CONCAT_WS(':',@@hostname,@@port,@@server_id,DATABASE())")->fetchColumn();
    $m=['format'=>'khatyar-mysql-verified-backup-v1','restore_verified'=>true,'verified_at_epoch'=>time(),'backup_bytes'=>filesize($dump),'base_table_count'=>1,'rows_verified'=>1,'source_identity_sha256'=>hash('sha256',$identity),'restore_identity_sha256'=>hash('sha256','separate fixture'),'backup_sha256'=>hash_file('sha256',$dump),'backup_file'=>$dumpName];
    file_put_contents($manifest,json_encode($m));chmod($manifest,0600);
    check(DatabaseLogRetention::verifyBackup($db,$manifest)['restore_verified']===true,'valid private manifest');
    $m['verified_at_epoch']=time()-90000;file_put_contents($manifest,json_encode($m));
    $failed=false;try{DatabaseLogRetention::verifyBackup($db,$manifest);}catch(RuntimeException $e){$failed=$e->getMessage()==='backup_manifest_invalid_or_stale';}
    check($failed,'stale manifest rejected');
    $m['verified_at_epoch']=time();file_put_contents($manifest,json_encode($m));
    file_put_contents($dump,'tampered backup fixture');clearstatcache(true,$dump);
    $failed=false;try{DatabaseLogRetention::verifyBackup($db,$manifest);}catch(RuntimeException $e){$failed=$e->getMessage()==='backup_integrity_mismatch';}
    check($failed,'tampered backup rejected');
} finally {unlink($manifest);unlink($dump);rmdir($dir);}
echo "PASS bounded preview, cursor resume, 30/7-day policies, latest health, audit/attendance/receipt preservation and FK safety\n";

require __DIR__.'/compact_telemetry_receipts_mysql_test.php';
