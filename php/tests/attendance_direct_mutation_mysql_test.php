<?php
// Disposable integration database only; exercise the actual direct handler in
// a child process with fixture authentication and a real InnoDB transaction.
$dsn=getenv('OPERATIONAL_SCHEMA_TEST_DSN');
if(!$dsn||!str_contains($dsn,'dbname=operational_schema_test;'))throw new RuntimeException('Dedicated MySQL fixture required');
if(($argv[1]??'')==='--child'){
  final class Db{
    static PDO $db;
    static function pdo($retry=false){return self::$db;}
    static function run($sql,$args=[]){$s=self::$db->prepare($sql);$s->execute($args);return $s;}
    static function one($sql,$args=[]){return self::run($sql,$args)->fetch(PDO::FETCH_ASSOC)?:null;}
    static function insert($sql,$args=[]){self::run($sql,$args);return (int)self::$db->lastInsertId();}
  }
  final class Http{
    static function directAccessUser($secret,$reject){return ['id'=>7,'is_admin'=>1];}
    static function body(){return json_decode($GLOBALS['argv'][4]??'{}',true);}
    static function directJson($data,$status){echo json_encode(['status'=>$status,'data'=>$data],JSON_THROW_ON_ERROR);exit;}
  }
  Db::$db=new PDO($dsn,getenv('OPERATIONAL_SCHEMA_TEST_USER'),getenv('OPERATIONAL_SCHEMA_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
  if(Db::$db->query('SELECT DATABASE()')->fetchColumn()!=='operational_schema_test')throw new RuntimeException('Unsafe database');
  require __DIR__.'/../lib/IranCalendar.php';
  $_SERVER['REQUEST_METHOD']=$argv[2];
  $_SERVER['REQUEST_URI']='/api/admin/attendance-punch/'.(int)$argv[3];
  $CONFIG=['jwt_secret'=>'fixture'];
  $src=file_get_contents(__DIR__.'/../app/api/admin-attendance-punch.php');
  $start=strpos($src,'function apj(');
  if($start===false)throw new RuntimeException('Handler anchor missing');
  eval(substr($src,$start));
  exit(2);
}
function punchCheck($ok,$message){if(!$ok)throw new RuntimeException($message);}
function punchCall($method,$id,$body=[]){
  $cmd=escapeshellarg(PHP_BINARY).' '.escapeshellarg(__FILE__).' --child '.escapeshellarg($method).' '.escapeshellarg((string)$id).' '.escapeshellarg(json_encode($body));
  exec($cmd,$out,$exit);
  punchCheck($exit===0,'Direct handler process failed');
  return json_decode(implode("\n",$out),true,512,JSON_THROW_ON_ERROR);
}
$db=Db::pdo();
$db->exec("CREATE TABLE staff_attendance(id BIGINT PRIMARY KEY,user_id INT,check_in DATETIME,check_out DATETIME NULL,method VARCHAR(30),client_check_in DATETIME NULL,client_check_out DATETIME NULL,auto_closed TINYINT DEFAULT 0) ENGINE=InnoDB");
$db->exec("INSERT INTO staff_attendance(id,user_id,check_in,check_out,method) VALUES(101,99,'2026-12-14 08:00:00','2026-12-14 16:00:00','manual'),(102,99,'2026-12-14 08:00:00','2026-12-14 16:00:00','manual')");
$r=punchCall('PUT',101,['check_in'=>'09:00','check_out'=>'17:00']);
punchCheck($r['status']===200,'Edit failed');
punchCheck($db->query("SELECT check_in FROM staff_attendance WHERE id=101")->fetchColumn()==='2026-12-14 09:00:00','Edit did not persist');
$r=punchCall('DELETE',101);
punchCheck($r['status']===200,'Delete failed');
punchCheck((int)$db->query('SELECT COUNT(*) FROM staff_attendance WHERE id=101')->fetchColumn()===0,'Delete did not persist');
$a=$db->query("SELECT action,before_json,after_json FROM attendance_change_audit WHERE punch_id=101 ORDER BY id")->fetchAll(PDO::FETCH_ASSOC);
punchCheck(array_column($a,'action')===['punch_edit','punch_delete'],'Missing durable edit/delete history');
punchCheck(json_decode($a[1]['before_json'],true)['check_in']==='2026-12-14 09:00:00'&&$a[1]['after_json']===null,'Delete snapshot must reflect locked latest state');
$db->exec("CREATE TRIGGER fixture_audit_fail BEFORE INSERT ON attendance_change_audit FOR EACH ROW SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='fixture audit failure'");
try{
  $r=punchCall('DELETE',102);
  punchCheck($r['status']===500,'Audit failure must reject deletion');
  punchCheck((int)$db->query('SELECT COUNT(*) FROM staff_attendance WHERE id=102')->fetchColumn()===1,'Delete survived failed audit');
  $r=punchCall('PUT',102,['check_in'=>'10:00','check_out'=>'18:00']);
  punchCheck($r['status']===500,'Audit failure must reject edit');
  punchCheck($db->query('SELECT check_in FROM staff_attendance WHERE id=102')->fetchColumn()==='2026-12-14 08:00:00','Edit survived failed audit');
}finally{$db->exec('DROP TRIGGER fixture_audit_fail');}
$r=punchCall('PUT',102,['check_in'=>'invalid']);
punchCheck($r['status']===422,'Invalid edit should fail without changing row');
echo "PASS direct attendance: locked edit/delete, audit snapshot, rollback on audit failure and invalid edit\n";
