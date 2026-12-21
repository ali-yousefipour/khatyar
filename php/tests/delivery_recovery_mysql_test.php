<?php
// Real MySQL, disposable CI database only.
if(PHP_SAPI!=='cli'||!getenv('DELIVERY_TEST_DSN'))throw new RuntimeException('test DSN required');
class Http { static function error($message,$code=400){throw new RuntimeException($message,$code);} }
class Db {
  static PDO $db;
  static bool $failReceipt=false;
  static bool $failReportAttachment=false;
  static string $lastSql='';
  static array $lastParams=[];
  static function pdo(){return self::$db;}
  static function run($sql,$params=[]){
    if(self::$failReportAttachment&&str_contains($sql,'INSERT INTO report_attachments'))throw new RuntimeException('injected report attachment failure');
    if(self::$failReceipt&&str_contains($sql,'INSERT INTO checklist_action_receipts'))throw new RuntimeException('injected receipt failure');
    self::$lastSql=$sql;self::$lastParams=$params;
    $s=self::$db->prepare($sql);$s->execute($params);return $s;
  }
  static function one($sql,$params=[]){return self::run($sql,$params)->fetch()?:null;}
  static function all($sql,$params=[]){return self::run($sql,$params)->fetchAll();}
  static function insert($sql,$params=[]){self::run($sql,$params);return (int)self::$db->lastInsertId();}
}
class KhatyarUploadedJpeg { function __construct(private string $path){} function file(){return ['tmp_name'=>$this->path];} function __toString(){return 'data:image/jpeg;multipart';} }
class Media {
  static int $saves=0;static array $deleted=[];
  static function saveBase64($v,$folder,$width,$quality){return 'checklist-fixture-'.(++self::$saves).'.jpg';}
  static function delete($p){self::$deleted[]=$p;}
  static function fullPath($p){return $GLOBALS['proofFixture'];}
  static function makeThumbnail($p,$folder){return null;}
}
function must($v,$message){if(!$v)throw new RuntimeException($message);}
function _driver_photo_guard($id){}
function _req_setting($key,$default){return $default;}
function _ensure_reports_index(){}
function _app_en_digits($s){return $s;}
$db=Db::$db=new PDO(getenv('DELIVERY_TEST_DSN'),getenv('DELIVERY_TEST_USER'),getenv('DELIVERY_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$db->exec("CREATE TABLE users(id INT PRIMARY KEY,first_name VARCHAR(20),last_name VARCHAR(20)) ENGINE=InnoDB");
$db->exec("INSERT INTO users VALUES(7,'A','A'),(8,'B','B')");
$db->exec("CREATE TABLE app_settings(`key` VARCHAR(191) PRIMARY KEY,value JSON NOT NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE checklist_submissions(id INT AUTO_INCREMENT PRIMARY KEY,template_id INT,driver_id INT,vehicle_id INT,user_id INT,answers JSON,photo_path VARCHAR(255),created_at DATETIME DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB");
$db->exec(file_get_contents(__DIR__.'/../migrations/20261130_checklist_action_receipts.sql'));
$db->exec(file_get_contents(__DIR__.'/../migrations/20261130_image_operation_receipts_v1.sql'));
$db->exec(file_get_contents(__DIR__.'/../migrations/20261121_attendance_action_receipts.sql'));
$db->exec("CREATE TABLE staff_attendance(id INT PRIMARY KEY,user_id INT,check_in DATETIME,check_out DATETIME NULL,line_id INT,method VARCHAR(20),KEY(user_id,check_in)) ENGINE=InnoDB");
$db->exec("INSERT INTO staff_attendance VALUES(91,7,NOW()-INTERVAL 3 HOUR,NOW()-INTERVAL 2 HOUR,1,'gps'),(92,8,NOW()-INTERVAL 3 HOUR,NULL,1,'gps'),(93,7,NOW()-INTERVAL 1 HOUR,NULL,1,'gps')");
$db->exec("CREATE TABLE api_client_requests_v2(request_hash CHAR(64) PRIMARY KEY,response_json JSON,status_code SMALLINT) ENGINE=InnoDB");
$db->exec("CREATE TABLE presence_checks(id INT PRIMARY KEY,user_id INT,request_id VARCHAR(128),selfie_path VARCHAR(255),vehicles_photo_path VARCHAR(255),UNIQUE KEY(user_id,request_id)) ENGINE=InnoDB");
$db->exec("INSERT INTO presence_checks VALUES(1,7,'challenge_1','a.jpg','b.jpg'),(2,7,'partial_1','a.jpg',NULL),(3,8,'challenge_1','x.jpg','y.jpg')");
$source=file_get_contents(__DIR__.'/../lib/routes.php');
function extractCode($source,$from,$to){$a=strpos($source,$from);$b=strpos($source,$to,$a);must($a!==false&&$b!==false&&$b>$a,'code boundaries');return substr($source,$a,$b-$a);}
eval(extractCode($source,'function _attendance_receipts_ready(): bool {','// ثبت ورود'));
eval(extractCode($source,'function _attendance_checkout_target(', "route('POST', '/api/my/checkout'"));
eval(extractCode($source,'function _image_operation_receipt(',"route('POST', '/api/checklist',"));
$entry='checkin_legacy_0001';$exit='checkout_legacy_0001';
function oldReceipt($uid,$action,$uuid,$reply){
  $hash=hash('sha256',json_encode(['scoped-v1','user:'.$uid,$uuid,'POST','/api/my/'.$action],JSON_THROW_ON_ERROR));
  Db::run('INSERT INTO api_client_requests_v2 VALUES(?,?,200)',[$hash,json_encode(['result'=>$reply])]);
}
oldReceipt(7,'checkin',$entry,['ok'=>true,'id'=>91]);
oldReceipt(7,'checkout',$exit,['ok'=>true,'attendance_id'=>91,'check_out'=>'2026-11-30 09:00:00']);
oldReceipt(7,'checkin','foreign_owned_01',['ok'=>true,'id'=>92]);
must(_delivery_receipt(7,'checkin',$entry)['receipt']['id']===91,'legacy scoped checkin recovered');
must(_delivery_receipt(7,'checkout',$exit)['found'],'legacy scoped checkout recovered');
must(_delivery_receipt(7,'checkin',$entry)['receipt']['session_closed']===true,'historical entry never becomes an open session');
must(_delivery_receipt(7,'checkout','lost_checkout_001',91)['receipt']['already_closed'],'explicit closed session reconciled without receipt');
must(!_delivery_receipt(8,'checkout','lost_checkout_001',91)['found'],'cross-account session never reconciled');
must(!_delivery_receipt(7,'checkout','lost_checkout_001',93)['found'],'open session cannot be falsely acknowledged');
must(!_delivery_receipt(7,'checkout','lost_checkout_001',93,$entry)['found'],'explicit and linked targets must agree');
must(_delivery_receipt(7,'checkout','lost_checkout_001',0,$entry)['receipt']['attendance_id']===91,'linked closed session recovered');

must(!_delivery_receipt(8,'checkin',$entry)['found'],'cross-account denied');
must(!_delivery_receipt(7,'checkin','foreign_owned_01')['found'],'receipt cannot reference another account');
must((int)_attendance_checkout_target(7,['checkin_client_uuid'=>$entry])['id']===91,'missing linked receipt recovered by exact scoped legacy proof');
try{_attendance_checkout_target(7,['checkin_client_uuid'=>'unknown_entry_123']);throw new LogicException('guessed missing session');}catch(RuntimeException $e){must($e->getCode()===409,'missing link must conflict');}
must(_delivery_receipt(7,'presence','challenge_1')['receipt']['id']===1,'complete challenge receipt');
must(_delivery_receipt(8,'presence','challenge_1')['receipt']['id']===3,'challenge namespace per user');
must(!_delivery_receipt(7,'presence','partial_1')['found'],'partial image pair not acknowledged');
must(!_delivery_receipt(7,'presence','CHALLENGE_1')['found'],'challenge identity exact');
$body=['client_uuid'=>'q_checklist_001','template_id'=>1,'driver_id'=>2,'answers'=>['brake'=>'ok'],'photo_data'=>'data:image/jpeg;base64,fixture'];
$first=_submit_checklist([],$body,['id'=>7],true);
must($first['ok']&&$first['id']>0,'checklist commit');
$again=_submit_checklist([],$body,['id'=>7],true);
must($again['id']===$first['id']&&$again['duplicate']&&Media::$saves===1,'lost response replay avoids duplicate file and row');
must(_delivery_receipt(7,'checklist',$body['client_uuid'])['receipt']['id']===$first['id'],'checklist reconciliation');
must(!_delivery_receipt(8,'checklist',$body['client_uuid'])['found'],'checklist receipt owner scoped');
$body['client_uuid']='q_checklist_002';Db::$failReceipt=true;
try{_submit_checklist([],$body,['id'=>7],true);throw new LogicException('missing receipt failure');}catch(RuntimeException $e){must($e->getMessage()==='injected receipt failure','unexpected failure');}
must((int)$db->query('SELECT COUNT(*) FROM checklist_submissions')->fetchColumn()===1,'receipt failure rolls back business row');
must(count(Media::$deleted)===1&&!$db->inTransaction(),'rollback releases transaction and removes failed file');
Db::$failReceipt=false;must(_submit_checklist([],$body,['id'=>7],true)['ok'],'retry after rollback safe');
// New evidence protocol: strong owner/UUID/hash receipt in the same transaction.
$GLOBALS['proofFixture']=tempnam(sys_get_temp_dir(),'kh-proof-');
file_put_contents($GLOBALS['proofFixture'],'synthetic image bytes');
register_shutdown_function(static fn()=>@unlink($GLOBALS['proofFixture']));
$hash=hash_file('sha256',$GLOBALS['proofFixture']);
$proofBody=['client_uuid'=>'proof_checklist_001','template_id'=>1,'driver_id'=>2,'answers'=>[],'photo_data'=>new KhatyarUploadedJpeg($GLOBALS['proofFixture']),'image_receipt_version'=>1,'image_sha256'=>$hash];
$proof=_submit_checklist([],$proofBody,['id'=>7],true);
must($proof['image_sha256']===$hash&&$proof['stored_sha256']===$hash&&$proof['owner_user_id']===7&&$proof['operation_uuid']===$proofBody['client_uuid'],'strong receipt');
$repeat=_submit_checklist([],$proofBody,['id'=>7],true);
must($repeat['id']===$proof['id']&&$repeat['duplicate'],'response-loss replay');
must(_image_operation_receipt(8,'/checklist/durable',$proofBody['client_uuid'])===null,'proof owner isolated');
must((int)$db->query('SELECT COUNT(*) FROM image_operation_receipts_v1')->fetchColumn()===1,'one strong receipt');
must((int)$db->query('SELECT COUNT(*) FROM checklist_submissions')->fetchColumn()===3,'one new business record');
try{_submit_checklist([],array_replace($proofBody,['image_sha256'=>str_repeat('0',64)]),['id'=>7],true);throw new LogicException('invalid hash accepted');}catch(RuntimeException $e){must($e->getCode()===422,'mismatched image hash rejected');}
echo "PASS AUD-A-01 strong receipt, owner, hash and lost response replay\n";
// Actual inbox SQL: prove that recipient-first filtering does not resurrect
// historical owners, deleted, archived or individually hidden reports.
$db->exec("CREATE TABLE reports(id INT PRIMARY KEY,sender_id INT,subject VARCHAR(100),body TEXT,status VARCHAR(20),priority VARCHAR(20),created_at DATETIME,attachment_name VARCHAR(100),deleted_at DATETIME NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE report_routes(id INT PRIMARY KEY,report_id INT,to_user_id INT,action VARCHAR(20),KEY idx_rr_recipient_report(to_user_id,report_id),KEY idx_rr_report_id(report_id,id)) ENGINE=InnoDB");
$db->exec("CREATE TABLE report_attachments(report_id INT,KEY(report_id)) ENGINE=InnoDB");
$db->exec("CREATE TABLE report_archives(report_id INT,user_id INT,PRIMARY KEY(report_id,user_id)) ENGINE=InnoDB");
$db->exec("CREATE TABLE report_deletions(report_id INT,user_id INT,PRIMARY KEY(report_id,user_id)) ENGINE=InnoDB");
for($i=1;$i<=5;$i++)Db::run("INSERT INTO reports VALUES(?,8,'s','b','sent','normal',NOW(),NULL,?)",[$i,$i===5?date('Y-m-d H:i:s'):null]);
$db->exec("INSERT INTO report_routes VALUES(1,1,7,'send'),(2,1,8,'forward'),(3,2,7,'send'),(4,3,7,'send'),(5,4,7,'send'),(6,5,7,'send')");
$db->exec("INSERT INTO report_archives VALUES(3,7)");
$db->exec("INSERT INTO report_deletions VALUES(4,7)");
$inbox=extractCode($source,"route('GET', '/api/my/inbox-reports', ","\n});");
$handler=eval('return '.substr($inbox,strlen("route('GET', '/api/my/inbox-reports', "))."\n};");
$rows=$handler([],[],['id'=>7]);must(array_map('intval',array_column($rows,'id'))===[2],'inbox preserves latest owner and exclusion rules');
$plan=Db::all('EXPLAIN FORMAT=JSON '.Db::$lastSql,Db::$lastParams);
must(count($plan)===1,'real MySQL execution plan available');
echo "PASS MySQL: authenticated legacy receipts, exact presence, durable checklist rollback/replay and inbox ownership/exclusions\n";

// Exercise the actual report writer after the pre-existing inbox test.
$db->exec("ALTER TABLE reports MODIFY id INT AUTO_INCREMENT, ADD COLUMN confidential_history TINYINT DEFAULT 0, ADD COLUMN attachment_path VARCHAR(255) NULL");
$db->exec("ALTER TABLE report_routes MODIFY id INT AUTO_INCREMENT, ADD COLUMN actor_id INT NULL");
$db->exec("ALTER TABLE report_attachments ADD COLUMN file_name VARCHAR(255), ADD COLUMN file_path VARCHAR(255), ADD COLUMN thumbnail_path VARCHAR(255), ADD COLUMN mime_type VARCHAR(100)");
$db->exec("ALTER TABLE users ADD COLUMN is_active TINYINT DEFAULT 1");
$db->exec("CREATE TABLE report_cc(report_id INT,to_user_id INT,added_by INT,PRIMARY KEY(report_id,to_user_id)) ENGINE=InnoDB");
$db->exec("CREATE TABLE report_audit(report_id INT,actor_id INT,action VARCHAR(20),note TEXT,meta JSON) ENGINE=InnoDB");
if(!function_exists('_app_client_time')){function _app_client_time($b){return date('Y-m-d H:i:s');}}
function enforce_attachment($section,$name,$value){}
function _user_managers($uid){return [8];}
class Push { static function send(...$args){} }
eval(extractCode($source,'function _report_image_receipts_ready(): bool {',"route('POST', '/api/reports',"));
$reportBody=['client_uuid'=>'proof_report_001','image_receipt_version'=>1,'subject'=>'test','body'=>'body','attachments'=>[['name'=>'one.jpg','data'=>new KhatyarUploadedJpeg($GLOBALS['proofFixture'])],['name'=>'two.jpg','data'=>new KhatyarUploadedJpeg($GLOBALS['proofFixture'])]],'image_sha256'=>hash('sha256',hex2bin($hash).hex2bin($hash)),'to_user_id'=>8];
$report=_submit_durable_report($reportBody,['id'=>7]);
must($report['ok']&&$report['endpoint']==='/reports'&&$report['image_sha256']===$reportBody['image_sha256'],'report receipt');
$again=_submit_durable_report($reportBody,['id'=>7]);
must($again['duplicate']&&$again['id']===$report['id'],'report lost-response replay');
must((int)$db->query('SELECT COUNT(*) FROM reports')->fetchColumn()===6,'one new report');
must((int)$db->query('SELECT COUNT(*) FROM report_attachments')->fetchColumn()===2,'exactly two attachments');
must((int)$db->query('SELECT COUNT(*) FROM report_routes WHERE report_id='.(int)$report['id'])->fetchColumn()===1,'one routing row');
must(_image_operation_receipt(8,'/reports',$reportBody['client_uuid'])===null,'owner isolation');
$reportBody['client_uuid']='proof_report_002';Db::$failReportAttachment=true;
try{_submit_durable_report($reportBody,['id'=>7]);throw new LogicException('partial report accepted');}catch(RuntimeException $e){must($e->getMessage()==='injected report attachment failure','expected failure');}
must((int)$db->query('SELECT COUNT(*) FROM reports')->fetchColumn()===6,'rollback report on attachment failure');
must(_image_operation_receipt(7,'/reports',$reportBody['client_uuid'])===null,'no false receipt');
Db::$failReportAttachment=false;
must(_submit_durable_report($reportBody,['id'=>7])['ok'],'retry after rollback');
echo "PASS AUD-A-02 atomic report and attachments, routing, owner isolation, lost response, rollback\n";

// Assert schema constraints rather than assuming CREATE TABLE IF NOT EXISTS was sufficient.
$pk=$db->query("SELECT GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='image_operation_receipts_v1' AND INDEX_NAME='PRIMARY' AND NON_UNIQUE=0")->fetchColumn();
must($pk==='user_id,endpoint,operation_uuid','receipt key mismatch');
must(_report_image_receipts_ready(),'all report transaction tables must be InnoDB');
$gate=file_get_contents(__DIR__.'/../../.github/workflows/deploy-php.yml');
must(str_contains($gate,'report_image_transaction_schema')&&str_contains($gate,'imagePk')&&str_contains($gate,'imageEngine'),'schema verification deployment gate');
echo "PASS AUD-I-01 composite receipt key and report transaction schema\n";

if(getenv('GITHUB_ACTIONS')==='true' && getenv('DELIVERY_TEST_DSN')==='mysql:host=127.0.0.1;port=3306;dbname=delivery_test;charset=utf8mb4'){
    require __DIR__.'/attendance_parallel_mysql_test.php';
}
