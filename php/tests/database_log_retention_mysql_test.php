<?php
require_once __DIR__.'/../lib/DatabaseLogRetention.php';
$db=new PDO(getenv('LOG_RETENTION_TEST_DSN'),getenv('LOG_RETENTION_TEST_USER'),getenv('LOG_RETENTION_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
function check($condition,$message){if(!$condition)throw new RuntimeException($message);}
function countRows($db,$table){return (int)$db->query("SELECT COUNT(*) FROM $table")->fetchColumn();}
$key=chr(96).'key'.chr(96);
$db->exec("CREATE TABLE app_settings($key VARCHAR(191) PRIMARY KEY,value JSON NOT NULL) ENGINE=InnoDB");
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
$db->exec("CREATE TABLE staff_attendance(id BIGINT PRIMARY KEY) ENGINE=InnoDB");
$db->exec("INSERT INTO staff_attendance VALUES(1)");
$db->exec("CREATE TABLE api_client_requests_v2(id BIGINT PRIMARY KEY) ENGINE=InnoDB");
$db->exec("INSERT INTO api_client_requests_v2 VALUES(1)");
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
check(countRows($db,'staff_attendance')===1&&countRows($db,'api_client_requests_v2')===1,'preserve business data and replay receipts');
$r=DatabaseLogRetention::run($db,true,10,2);
check($r['ok']&&$r['deleted_rows']===0,'idempotence');
$db->exec("CREATE TABLE retention_fk_fixture(id BIGINT PRIMARY KEY,ref BIGINT,FOREIGN KEY(ref) REFERENCES location_pings(id) ON DELETE CASCADE) ENGINE=InnoDB");
$r=DatabaseLogRetention::run($db,true,10,2,'location_pings');
check(!$r['ok']&&$r['tables']['location_pings']['error']==='referenced_table','fail closed on cascade');
echo "PASS bounded preview, cursor resume, 30/7-day policies, latest health, audit/attendance/receipt preservation and FK safety\n";
