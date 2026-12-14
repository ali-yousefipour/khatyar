<?php
// Run only against the dedicated disposable MySQL service in CI.
$dsn=getenv('OPERATIONAL_SCHEMA_TEST_DSN');
if(!$dsn||!str_contains($dsn,'dbname=operational_schema_test;'))throw new RuntimeException('Dedicated test database required');
final class Db {
  static PDO $connection;
  static array $queries=[];
  static function pdo(){return self::$connection;}
  static function run($sql,$args=[]){self::$queries[]=$sql;$st=self::$connection->prepare($sql);$st->execute($args);return $st;}
  static function one($sql,$args=[]){$r=self::run($sql,$args)->fetch(PDO::FETCH_ASSOC);return $r===false?null:$r;}
  static function insert($sql,$args=[]){self::run($sql,$args);return (int)self::$connection->lastInsertId();}
  static function releaseIdle(){return true;}
}
function checkSchema($ok,$message){if(!$ok)throw new RuntimeException($message);}
Db::$connection=new PDO($dsn,getenv('OPERATIONAL_SCHEMA_TEST_USER'),getenv('OPERATIONAL_SCHEMA_TEST_PASS'),[
  PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false
]);
checkSchema(Db::pdo()->query('SELECT DATABASE()')->fetchColumn()==='operational_schema_test','unexpected test database');
$src=file_get_contents(__DIR__.'/../lib/routes.php');
$names=['_kh_operational_schema_contract','_kh_operational_schema_key','_kh_operational_schema_verified','_kh_operational_schema_verify','_kh_operational_schema_require','_kh_operational_migration_authorized','_kh_migrate_operational_schemas','_ensure_reports_index','_kh_migrate_reports','_v191_mission_tables','_kh_migrate_mission','_v195_scoring_tables','_kh_migrate_scoring','_v217_visit_schema','_kh_migrate_visit','_v197_badge_tables','_kh_migrate_badges','_v182_health_tables','_kh_migrate_health','_v183_visit_tables','_kh_migrate_legacy_visit','_ensure_role_work_rules','_kh_migrate_work_rules','_ensure_temp_line_drivers','_kh_migrate_temp_drivers','_kh_migrate_location_monitoring','_kh_migrate_station_capture','_kh_migrate_attendance_audit','_attendance_change_audit_schema'];
foreach($names as $name){
  $start=strpos($src,'function '.$name.'(');
  $end=$start===false?false:strpos($src,"\n}",$start);
  checkSchema($start!==false&&$end!==false,'missing function '.$name);
  eval(substr($src,$start,$end+2-$start));
}
Db::pdo()->exec("CREATE TABLE app_settings (`key` VARCHAR(191) PRIMARY KEY,value TEXT)");
Db::pdo()->exec("CREATE TABLE `lines` (id INT PRIMARY KEY,station_name VARCHAR(190) NULL)");
Db::pdo()->exec("CREATE TABLE geofences (id INT PRIMARY KEY)");
Db::run("INSERT INTO `lines`(id,station_name) VALUES(77,'custom station')");
Db::pdo()->exec("CREATE TABLE reports (id INT AUTO_INCREMENT PRIMARY KEY,sender_id INT,created_at DATETIME)");
Db::pdo()->exec("CREATE TABLE report_archives (report_id INT,user_id INT,PRIMARY KEY(report_id,user_id))");
Db::pdo()->exec("CREATE TABLE user_station_state (user_id INT PRIMARY KEY,geofence_id INT NULL,line_id INT NULL,updated_at DATETIME NULL)");
Db::pdo()->exec("CREATE TABLE user_net_state (user_id INT PRIMARY KEY,vpn_on TINYINT NOT NULL DEFAULT 0,last_ip VARCHAR(64) NULL,updated_at DATETIME NULL)");
Db::pdo()->exec("CREATE TABLE vpn_events (id INT AUTO_INCREMENT PRIMARY KEY,user_id INT,state TINYINT,ip VARCHAR(64))");
Db::run("INSERT INTO user_station_state(user_id,geofence_id) VALUES(99,12)");
Db::$queries=[];
try{_kh_migrate_operational_schemas();throw new RuntimeException('unauthorized migration ran');}catch(LogicException $e){}
checkSchema(Db::$queries===[],'unauthorized migration touched database');
try{_v191_mission_tables();throw new RuntimeException('missing schema accepted');}catch(PDOException $e){}
checkSchema(!array_filter(Db::$queries,fn($s)=>!preg_match('/^SELECT\b/i',$s)),'request attempted DDL or writes');
foreach(['_ensure_role_work_rules','_ensure_temp_line_drivers'] as $guard){
  Db::$queries=[];
  try{$guard();throw new RuntimeException('missing schema accepted: '.$guard);}catch(PDOException $e){}
  checkSchema(!array_filter(Db::$queries,fn($s)=>!preg_match('/^SELECT\b/i',$s)),'request attempted DDL or writes: '.$guard);
}
define('KHATYAR_OPERATIONAL_SCHEMA_DEPLOY',true);
_kh_migrate_operational_schemas();
foreach(['reports','mission','scoring','visit','badges','health','legacy_visit','temp_drivers','work_rules','location_monitoring','station_capture','attendance_audit'] as $g)checkSchema(_kh_operational_schema_verified($g),'missing verified marker '.$g);
checkSchema((int)Db::one('SELECT COUNT(*) n FROM mission_templates')['n']===5,'default mission templates missing');
checkSchema((int)Db::one('SELECT COUNT(*) n FROM mission_metric_catalog')['n']===8,'default metric catalog missing');
checkSchema((int)Db::one('SELECT COUNT(*) n FROM score_rules')['n']===11,'default rules missing');
checkSchema((int)Db::one('SELECT geofence_id FROM user_station_state WHERE user_id=99')['geofence_id']===12,'existing monitoring state lost');
checkSchema((int)Db::one('SELECT outside_count FROM user_station_state WHERE user_id=99')['outside_count']===0,'legacy station default missing');
checkSchema((int)Db::one('SELECT COUNT(*) n FROM role_work_rules')['n']===7,'default role rules missing');
checkSchema((int)Db::one('SELECT COUNT(*) n FROM station_sign_types')['n']===4,'station defaults missing');
checkSchema(Db::one("SELECT station_name FROM `lines` WHERE id=77")['station_name']==='custom station','legacy station name lost');
Db::run("INSERT INTO attendance_change_audit(user_id,jdate,punch_id,action,actor_id) VALUES(99,'1405-09-23',12,'punch_edit',7)");
Db::run("UPDATE station_sign_types SET title='custom sign',is_active=0 WHERE code='simple'");
Db::run("UPDATE role_work_rules SET duty_minutes=444 WHERE role_key='operator'");
Db::run("INSERT INTO temp_line_drivers(driver_id,line_id) VALUES(123,456)");
Db::run("UPDATE mission_templates SET title='custom' WHERE role_key='line_supervisor'");
Db::run("UPDATE score_rules SET base_points=17 WHERE rule_key='gps_off'");
Db::$queries=[];
_kh_migrate_operational_schemas();
checkSchema(!array_filter(Db::$queries,fn($s)=>preg_match('/^(CREATE|ALTER)\b/i',$s)),'repeat migration executed DDL');
checkSchema((int)Db::one("SELECT COUNT(*) n FROM attendance_change_audit WHERE punch_id=12")['n']===1,'existing attendance audit lost');
checkSchema(Db::one("SELECT title,is_active FROM station_sign_types WHERE code='simple'")['title']==='custom sign'&&(int)Db::one("SELECT is_active FROM station_sign_types WHERE code='simple'")['is_active']===0,'custom sign policy overwritten');
checkSchema(Db::one("SELECT title FROM mission_templates WHERE role_key='line_supervisor'")['title']==='custom','existing mission configuration overwritten');
checkSchema((float)Db::one("SELECT base_points FROM score_rules WHERE rule_key='gps_off'")['base_points']===17.0,'existing score rules overwritten');
checkSchema((int)Db::one("SELECT duty_minutes FROM role_work_rules WHERE role_key='operator'")['duty_minutes']===444,'custom work rule overwritten');
checkSchema((int)Db::one('SELECT COUNT(*) n FROM temp_line_drivers WHERE driver_id=123 AND line_id=456')['n']===1,'temporary driver lost');
// Emulate rolling deployment before badges marker is written: existing schema
// is read-only verified instead of issuing DDL or blocking a healthy route.
Db::run("DELETE FROM app_settings WHERE `key` IN ('operational_schema_badges_v1','operational_schema_work_rules_v1','operational_schema_temp_drivers_v1','operational_schema_location_monitoring_v1','operational_schema_station_capture_v1','operational_schema_attendance_audit_v1')");
Db::$queries=[];
_ensure_reports_index();_v191_mission_tables();_v195_scoring_tables();_v217_visit_schema();_v197_badge_tables();_v182_health_tables();_v183_visit_tables();_ensure_role_work_rules();_ensure_temp_line_drivers();_kh_operational_schema_require('location_monitoring');_kh_operational_schema_require('station_capture');_attendance_change_audit_schema();
checkSchema(!array_filter(Db::$queries,fn($s)=>!preg_match('/^SELECT\b/i',$s)),'runtime attempted write');
$count=count(Db::$queries);
_ensure_reports_index();_v191_mission_tables();_v195_scoring_tables();_v217_visit_schema();_v197_badge_tables();_v182_health_tables();_v183_visit_tables();_ensure_role_work_rules();_ensure_temp_line_drivers();_kh_operational_schema_require('location_monitoring');_kh_operational_schema_require('station_capture');_attendance_change_audit_schema();
checkSchema(count(Db::$queries)===$count,'repeated readiness checks within same request');
echo "PASS operational schema: deployment-only DDL, fresh install, repeat migration, preserved rules, read-only rolling verification\n";

require __DIR__.'/attendance_direct_mutation_mysql_test.php';
