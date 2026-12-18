<?php
// Dedicated ephemeral MySQL service; never execute against an application DB.
$dsn=getenv('OPERATIONAL_SCHEMA_TEST_DSN');
if(!$dsn||!str_contains($dsn,'dbname=operational_schema_test;')||!str_contains($dsn,'host=127.0.0.1;'))throw new RuntimeException('Dedicated test MySQL required');
final class Db {
  static PDO $pdo;
  static array $calls=[];
  static function one($sql,$args=[]){self::$calls[]=$sql;$q=self::$pdo->prepare($sql);$q->execute($args);return $q->fetch(PDO::FETCH_ASSOC)?:null;}
  static function all($sql,$args=[]){self::$calls[]=$sql;$q=self::$pdo->prepare($sql);$q->execute($args);return $q->fetchAll(PDO::FETCH_ASSOC);}
}
function check($ok,$message){if(!$ok)throw new RuntimeException($message);}
function route($method,$path,$callback){$GLOBALS['handlers'][$path]=$callback;}
function _req_setting($key,$default=null){return $default;}
function _ensure_reports_index(){}
function expiry_notification_settings($uid){return ['types'=>[]];}
function expiry_alerts($u,$cfg=null){return [];}
function _v191_subordinate_count($uid){return 0;}
Db::$pdo=new PDO($dsn,getenv('OPERATIONAL_SCHEMA_TEST_USER'),getenv('OPERATIONAL_SCHEMA_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
Db::$pdo->exec('CREATE DATABASE operational_query_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
Db::$pdo->exec('USE operational_query_test');
$ddl=[
"CREATE TABLE reports(id INT PRIMARY KEY,sender_id INT,deleted_at DATETIME NULL,created_at DATETIME,subject TEXT,body TEXT)",
"CREATE TABLE report_routes(id INT PRIMARY KEY,report_id INT,to_user_id INT,KEY recipient_report(to_user_id,report_id),KEY report_id_id(report_id,id))",
"CREATE TABLE report_archives(report_id INT,user_id INT,PRIMARY KEY(report_id,user_id))",
"CREATE TABLE report_reads LIKE report_archives","CREATE TABLE report_deletions LIKE report_archives",
"CREATE TABLE message_recipients(user_id INT,read_at DATETIME NULL)",
"CREATE TABLE notifications(id INT PRIMARY KEY,user_id INT,is_read INT,data TEXT,created_at DATETIME,title TEXT,body TEXT)",
"CREATE TABLE attendances(id INT PRIMARY KEY,user_id INT,line_id INT,driver_id INT,created_at DATETIME)",
"CREATE TABLE checklist_submissions(id INT PRIMARY KEY,user_id INT,driver_id INT,vehicle_id INT NULL,created_at DATETIME)",
"CREATE TABLE notices(id INT PRIMARY KEY,user_id INT,created_at DATETIME,body TEXT)",
"CREATE TABLE vehicles(id INT PRIMARY KEY,line_id INT,tech_inspection_expire VARCHAR(20),insurance_expire VARCHAR(20))",
"CREATE TABLE drivers(id INT PRIMARY KEY,national_id VARCHAR(20),taxi_lic_status VARCHAR(40),op_lic_status VARCHAR(40))",
"CREATE TABLE vehicle_drivers(driver_id INT,vehicle_id INT)",
"CREATE TABLE bills(id INT PRIMARY KEY,driver_id INT NULL,national_id VARCHAR(20) NULL,status VARCHAR(40) NULL)",
"CREATE TABLE mission_visit_sessions(user_id INT,line_id INT,started_at DATETIME,status VARCHAR(40),validated INT)",
"CREATE TABLE user_lines(user_id INT,line_id INT)",
"CREATE TABLE subordinate_daily_reviews(reviewer_id INT,subject_user_id INT,review_date DATE)",
"CREATE TABLE users(id INT PRIMARY KEY,first_name VARCHAR(80),last_name VARCHAR(80),photo_path VARCHAR(255) NULL,photo MEDIUMTEXT NULL,role_id INT NULL)",
"CREATE TABLE roles(id INT PRIMARY KEY,title VARCHAR(80),level INT)",
"CREATE TABLE user_net_state(user_id INT PRIMARY KEY,ip_country VARCHAR(8) NULL,vpn_on TINYINT NULL,battery_level INT NULL,battery_charging TINYINT NULL,last_ip VARCHAR(45) NULL)",
"CREATE TABLE location_pings(id BIGINT AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,lat DOUBLE NOT NULL,lng DOUBLE NOT NULL,captured_at DATETIME NOT NULL,synced_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,received_at DATETIME NULL,mocked TINYINT NOT NULL DEFAULT 0,via_gsm TINYINT NOT NULL DEFAULT 0,accuracy_m DOUBLE NULL,provider VARCHAR(20) NULL,KEY idx_ping(user_id,captured_at)) ENGINE=InnoDB"
];
foreach($ddl as $sql)Db::$pdo->exec($sql);
foreach([
"INSERT INTO reports VALUES(1,7,NULL,NOW(),'پایان شیفت',''),(2,8,NULL,NOW(),'',''),(3,8,NULL,NOW(),'',''),(4,8,NULL,NOW(),'',''),(5,8,NOW(),NOW(),'',''),(6,8,NULL,NOW(),'',''),(7,8,NULL,NOW(),'','')",
"INSERT INTO report_routes VALUES(1,1,7),(2,1,8),(3,2,7),(4,2,7),(5,3,7),(6,4,7),(7,5,7),(8,6,7),(9,7,8)",
"INSERT INTO report_archives VALUES(3,7),(2,8)","INSERT INTO report_deletions VALUES(4,7)","INSERT INTO report_reads VALUES(6,7)",
"INSERT INTO message_recipients VALUES(7,NULL),(7,NOW()),(8,NULL)",
"INSERT INTO notifications VALUES(1,7,0,'{\"type\":\"gps_off\"}',NOW(),'',''),(2,7,1,'{\"type\":\"vpn_on\"}',NOW(),'',''),(3,7,0,'invalid',NOW(),'',''),(4,8,0,'{\"type\":\"gps_off\"}',NOW(),'','')",
"INSERT INTO attendances VALUES(1,7,1,1,NOW()),(2,7,1,1,NOW()),(3,7,2,2,NOW()),(4,7,1,3,DATE_SUB(CURDATE(),INTERVAL 1 SECOND)),(5,8,2,3,NOW())",
"INSERT INTO checklist_submissions VALUES(1,7,1,NULL,NOW()),(2,7,2,2,NOW()),(3,8,3,3,NOW())",
"INSERT INTO notices VALUES(1,7,NOW(),'منقض بدهکار'),(2,7,NOW(),'اعتبار'),(3,7,NOW(),NULL),(4,8,NOW(),'آبونمان'),(5,7,DATE_SUB(CURDATE(),INTERVAL 1 SECOND),'بدهکار')",
"INSERT INTO vehicles VALUES(1,1,'',''),(2,2,'',''),(3,2,'','')",
"INSERT INTO drivers VALUES(1,'001','منقض',''),(2,'002','',''),(3,NULL,'','')",
"INSERT INTO vehicle_drivers VALUES(1,1),(2,2),(3,3)",
"INSERT INTO bills VALUES(1,1,'001',NULL),(2,NULL,'002','بدهکار'),(3,3,NULL,'پرداخت شده'),(4,1,'001','بدهکار')",
"INSERT INTO mission_visit_sessions VALUES(7,1,NOW(),'submitted',1),(7,1,NOW(),'submitted',0),(7,2,NOW(),'draft',1),(8,2,NOW(),'submitted',1),(7,3,DATE_SUB(CURDATE(),INTERVAL 1 SECOND),'submitted',1)",
"INSERT INTO user_lines VALUES(7,1),(7,2)",
"INSERT INTO subordinate_daily_reviews VALUES(7,8,CURDATE())"
] as $sql)Db::$pdo->exec($sql);
$src=file_get_contents(__DIR__.'/../lib/routes.php');
foreach([
 ['function _notification_visibility_scope(',"route('GET', '/api/my/notifications'"],
 ['function _my_inbox_report_count(',"// شناسه‌های جایگزین ثبت حضور"],
 ['function _v191_mission_line_counters(','function _v191_pct(']
] as [$start,$end]){
 $a=strpos($src,$start);$b=strpos($src,$end,$a);
 check($a!==false&&$b!==false&&$b>$a,'source extraction');eval(substr($src,$a,$b-$a));
}
$liveStart=strpos($src,'function _live_location_sql(');
$liveEnd=strpos($src,"route('GET', '/api/locations/live'",$liveStart);
check($liveStart!==false&&$liveEnd!==false&&$liveEnd>$liveStart,'live location source extraction');
eval(substr($src,$liveStart,$liveEnd-$liveStart));
$old="SELECT COUNT(*) n FROM reports r JOIN (SELECT rr.report_id,rr.to_user_id FROM report_routes rr JOIN (SELECT report_id,MAX(id) mx FROM report_routes GROUP BY report_id) lm ON lm.report_id=rr.report_id AND lm.mx=rr.id) lr ON lr.report_id=r.id WHERE lr.to_user_id=? AND r.deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM report_archives ra WHERE ra.report_id=r.id AND ra.user_id=?) AND NOT EXISTS(SELECT 1 FROM report_deletions rd WHERE rd.report_id=r.id AND rd.user_id=?)";
foreach([7,8,99] as $uid){
 foreach([false,true] as $unread){
   $sql=$old;$args=[$uid,$uid,$uid];
   if($unread){$sql.=" AND NOT EXISTS(SELECT 1 FROM report_reads rd WHERE rd.report_id=r.id AND rd.user_id=?)";$args[]=$uid;}
   check(_my_inbox_report_count($uid,$unread)===(int)Db::one($sql,$args)['n'],'latest recipient/archive/delete/read parity');
 }
}
Db::$calls=[];$dashboard=$handlers['/api/my/dashboard']([],[],['id'=>7]);
check($dashboard===['today'=>3,'checklists'=>2,'notices'=>3,'reports'=>1,'unread'=>2,'unread_messages'=>1,'inbox_reports'=>2,'field_alerts_total'=>2,'field_alerts_unread'=>1],'dashboard exact counts');
check(count(Db::$calls)===4,'dashboard counter query budget');
check($handlers['/api/my/unread-counts']([],[],['id'=>7])===['messages'=>1,'reports'=>1,'total'=>2],'unread parity');
$counters=_v191_mission_line_counters([1,2]);
check($counters[1]['current_present_count']===1&&$counters[2]['current_present_count']===2,'duplicate attendance/day scope');
foreach([1,2] as $id){
 $oldDebt=Db::one("SELECT COUNT(DISTINCT a.driver_id) n FROM attendances a JOIN drivers d ON d.id=a.driver_id WHERE a.line_id=? AND a.created_at>=CURDATE() AND a.created_at<DATE_ADD(CURDATE(),INTERVAL 1 DAY) AND EXISTS(SELECT 1 FROM bills b WHERE (b.driver_id=d.id OR b.national_id=d.national_id) AND (b.status IS NULL OR b.status NOT LIKE '%پرداخت%'))",[$id]);
 check($counters[$id]['debt_count']===(int)$oldDebt['n'],'debt matching parity');
}
$metrics=_v191_actual_metrics(['id'=>7]);
check($metrics['counts']['expired_notice_percent']===2&&$metrics['counts']['subscription_debt_notice_percent']===1&&$metrics['raw']['notices']===3&&$metrics['raw']['visited_lines']===1&&$metrics['raw']['validated_lines']===2,'aggregate mission count parity');
Db::$pdo->exec("INSERT INTO users VALUES(1,'A','One',NULL,NULL,NULL),(2,'B','Two',NULL,NULL,NULL)");
Db::$pdo->exec("INSERT INTO location_pings(id,user_id,lat,lng,captured_at,synced_at) VALUES
  (1,1,36.1000,59.1000,'2026-12-18 10:00:00','2026-12-18 10:00:01'),
  (2,1,36.2000,59.2000,'2026-12-18 09:59:00','2026-12-18 10:00:02'),
  (3,1,36.3000,59.3000,'2026-12-18 10:00:00','2026-12-18 10:00:03'),
  (4,2,36.4000,59.4000,'2026-12-18 10:00:00','2026-12-18 10:00:04')");
Db::$pdo->exec('CREATE TABLE test_digits(d TINYINT PRIMARY KEY) ENGINE=MEMORY');
Db::$pdo->exec('INSERT INTO test_digits VALUES(0),(1),(2),(3),(4),(5),(6),(7),(8),(9)');
Db::$pdo->exec("INSERT INTO location_pings(user_id,lat,lng,captured_at,synced_at)
  SELECT 100+FLOOR(n/1000),36.0,59.0,DATE_ADD('2026-01-01 00:00:00',INTERVAL n SECOND),NOW()
  FROM (SELECT a.d+10*b.d+100*c.d+1000*d.d+10000*e.d AS n
    FROM test_digits a CROSS JOIN test_digits b CROSS JOIN test_digits c CROSS JOIN test_digits d CROSS JOIN test_digits e) synthetic_rows");
$analyze=Db::$pdo->query('ANALYZE TABLE location_pings');
$analyze->fetchAll(PDO::FETCH_ASSOC);
$analyze->closeCursor();
$liveSql=_live_location_sql(false);
$liveRows=Db::all($liveSql);
check(count($liveRows)===2,'live map returns only users with location points');
$liveByUser=[];foreach($liveRows as $row)$liveByUser[(int)$row['user_id']]=$row;
check(abs((float)$liveByUser[1]['lat']-36.3)<0.00001,'latest captured time wins over a later-arriving offline point; ties choose the greatest id');
check(abs((float)$liveByUser[2]['lat']-36.4)<0.00001,'latest point for each user');
$livePlan=Db::$pdo->query('EXPLAIN '.$liveSql)->fetchAll(PDO::FETCH_ASSOC);
check(!array_filter($livePlan,static fn($row)=>str_contains(strtoupper((string)($row['select_type']??'')),'SUBQUERY')),'live map must not repeat a dependent subquery per user');
$looseScan=array_filter($livePlan,static fn($row)=>($row['table']??'')==='location_pings'&&str_contains((string)($row['Extra']??''),'Using index for group-by'));
check(count($looseScan)>0,'live map must use the composite ping index for one maximum capture time per user: '.json_encode($livePlan));
require_once __DIR__.'/../lib/OperationalQueryIndexes.php';
check(OperationalQueryIndexes::hasPrefix([['user_id','created_at','id']],['user_id','created_at']),'existing prefix');
check(!OperationalQueryIndexes::hasPrefix([['user_id',null,'created_at']],['user_id','created_at']),'prefix/partial index rejected');
$r=OperationalQueryIndexes::install(Db::$pdo,2);
check($r['idx_att_line_created_driver']==='created_verified'&&$r['idx_notifications_user_read']==='created_verified','online index installation');
$r=OperationalQueryIndexes::install(Db::$pdo,0);
check($r['idx_att_line_created_driver']==='present'&&$r['idx_notifications_user_read']==='present'&&$r['idx_notifications_user_created']==='deferred_budget','idempotent index budget');
$audit=OperationalQueryIndexes::explain(Db::$pdo);
check($audit['status']==='complete'&&count($audit['plans'])===8,'all eight bounded plan probes');
foreach($audit['plans'] as $name=>$plan){
  check($plan['status']==='explained','valid EXPLAIN '.$name);
  check(isset($plan['access_type'])&&is_int($plan['estimated_rows']),'plan estimates '.$name);
}
check($audit['plans']['idx_att_line_created_driver']['target_prefix_present'],'installed attendance prefix');
check($audit['plans']['idx_notifications_user_read']['target_prefix_present'],'installed unread prefix');
check(!$audit['plans']['idx_notifications_user_created']['target_prefix_present'],'missing date index reported');
check(!$audit['plans']['idx_notifications_user_created']['target_prefix_selected'],'missing date index never claimed selected');
echo "PASS real MySQL: scoped inbox parity, dashboard counts and query budget, mission aggregates, online index install and idempotency\n";
