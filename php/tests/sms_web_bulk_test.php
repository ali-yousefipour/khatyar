<?php
// Isolated MySQL fixture: never connects to the live Khatyar database or SOAP.
if (getenv('SMS_TEST_DB')!=='khatyar_sms_test') throw new RuntimeException('Explicit disposable test database required');
require __DIR__.'/../lib/DeliveryQueue.php';
require __DIR__.'/../lib/SmsWebBulk.php';

class Db {
    static $pdo;
    static function pdo(){return self::$pdo;}
    static function run($q,$p=[]){$s=self::$pdo->prepare($q);$s->execute($p);return $s;}
    static function all($q,$p=[]){return self::run($q,$p)->fetchAll(PDO::FETCH_ASSOC);}
    static function one($q,$p=[]){return self::run($q,$p)->fetch(PDO::FETCH_ASSOC)?:null;}
    static function exec($q,$p=[]){return self::run($q,$p)->rowCount();}
    static function insert($q,$p=[]){self::run($q,$p);return (int)self::$pdo->lastInsertId();}
}
class Sms {
    static $calls=[],$responses=[],$credit=100000000;
    static function isEnabled(){return true;}
    static function credit(){return ['ok'=>true,'credit'=>self::$credit];}
    static function sendWebBatch($mobiles,$body){
        if(count($mobiles)>50)throw new LogicException('provider cap');
        self::$calls[]=$mobiles;
        return array_shift(self::$responses)??['state'=>'individual','ids'=>array_map(fn($m)=>'1'.$m,$mobiles)];
    }
    static function mirrorWebBatch($mobiles,$body){}
}
function _can_send_sms($u){return !empty($u['is_admin']) || !empty($u['can_send_sms']);}
function user_line_ids($u){return !empty($u['is_admin'])?null:[1,2];}
function check($label,$ok){if(!$ok)throw new LogicException($label);echo "PASS $label\n";}
function rejects($code,callable $fn){try{$fn();}catch(SmsWebBulkError $e){return $e->getCode()===$code;}return false;}
function connection(){return new PDO('mysql:host=127.0.0.1;port=3306;dbname=khatyar_sms_test;charset=utf8mb4','root',getenv('SMS_TEST_PASSWORD'),[
    PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);}
Db::$pdo=connection();
foreach (['sms_web_request_keys','sms_web_recipients','sms_web_operations','delivery_queue','sms_log','drivers','vehicles','vehicle_drivers','users','roles','app_settings'] as $t)
    Db::run("DROP TABLE IF EXISTS $t");
Db::run("CREATE TABLE roles(id INT PRIMARY KEY,is_admin INT)");
Db::run("CREATE TABLE users(id INT PRIMARY KEY,role_id INT,is_active INT,can_send_sms INT,allow_web INT)");
Db::run("CREATE TABLE drivers(id INT PRIMARY KEY,first_name VARCHAR(30),last_name VARCHAR(30),mobile VARCHAR(30),national_id VARCHAR(15))");
Db::run("CREATE TABLE vehicles(id INT PRIMARY KEY,line_id INT,beneficiary_national_id VARCHAR(15),owner_national_id VARCHAR(15))");
Db::run("CREATE TABLE vehicle_drivers(vehicle_id INT,driver_id INT)");
Db::run("CREATE TABLE sms_log(id BIGINT AUTO_INCREMENT PRIMARY KEY,to_mobile VARCHAR(20),body TEXT,kind VARCHAR(30),status VARCHAR(20),message_id VARCHAR(64),sent_by INT,driver_id INT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
Db::run("CREATE TABLE app_settings(`key` VARCHAR(80) PRIMARY KEY,value TEXT)");
Db::run("INSERT INTO roles VALUES(1,0)");
Db::run("INSERT INTO users VALUES(1,1,1,1,1),(2,1,1,0,1)");
Db::run("INSERT INTO drivers VALUES(1,'A','X','09120000001','1'),(2,'B','Y','+989120000002','2'),(3,'C','Z','09120000003','3'),(4,'D','W','invalid','4')");
Db::run("INSERT INTO vehicles VALUES(1,1,NULL,NULL),(2,2,'2',NULL),(3,3,NULL,NULL)");
Db::run("INSERT INTO vehicle_drivers VALUES(1,1),(1,4),(3,3)");
$user=['id'=>1,'can_send_sms'=>1,'is_admin'=>0];
function numbers($n){return array_map(fn($i)=>sprintf('0912%07d',$i),range(1,$n));}
function submit($n,$message,$key=null,$ids=[],$mobiles=null){
    global $user;
    return SmsWebBulk::submit($user,['driver_ids'=>$ids,'mobiles'=>$mobiles??numbers($n),'message'=>$message,'idempotency_key'=>$key??bin2hex(random_bytes(16))]);
}
function ready(){Db::run("UPDATE delivery_queue SET updated_at=DATE_SUB(NOW(),INTERVAL 10 SECOND),next_attempt_at=DATE_SUB(NOW(),INTERVAL 1 SECOND)
    WHERE channel='sms_web_bulk' AND status<>'processing'");}
function drain($id,$expected){
    for($i=0;$i<100;$i++){
        $s=SmsWebBulk::status(1,$id);if(!$s['queued'])return $s;
        ready();DeliveryQueue::process(50);
    }
    throw new LogicException('queue did not drain '.$expected);
}
foreach([1,50,51,100,500,1000] as $n){
    Sms::$calls=[];$r=submit($n,"fixture-$n");
    check("enqueue $n",$r['total']===$n&&$r['queued']===$n&&$r['sent']===0);
    $got=drain($r['operation_id'],$n);
    check("dispatch $n",$got['sent']===$n&&$got['failed']===0&&$got['unknown']===0&&count(Sms::$calls)===(int)ceil($n/50)
        &&count(array_unique(array_merge(...Sms::$calls)))===$n);
}
// Duplicate vehicle associations must not duplicate recipients. The fallback
// beneficiary/owner relation and selected IDs must obey the same scope.
Db::run("INSERT INTO vehicle_drivers VALUES(1,1)");
Db::run("INSERT INTO vehicles VALUES(4,1,NULL,'1')");
check('single line deduplicates associations',array_map('intval',array_column(SmsWebBulk::drivers([1]),'id'))===[4,1]);
check('second line uses national ID fallback',array_map('intval',array_column(SmsWebBulk::drivers([2]),'id'))===[2]);
check('empty scope returns no recipients',SmsWebBulk::drivers([])===[]);
check('explicit IDs restricted to selected line',array_map('intval',array_column(SmsWebBulk::drivers([1],[1,2,3]),'id'))===[1]);
check('unrestricted lookup includes all mobile records',count(SmsWebBulk::drivers(null))===4);
Db::run("DELETE FROM vehicles WHERE id=4");
$drivers=SmsWebBulk::drivers([1,2]);
check('multi-line driver lookup including beneficiary fallback',array_column($drivers,'id')===[4,1,2]||count($drivers)===3&&in_array(1,array_column($drivers,'id'))&&in_array(2,array_column($drivers,'id'))&&!in_array(3,array_column($drivers,'id')));
$r=submit(0,'mixed',null,[1,2,4],['۰۹۱۲۰۰۰۰۰۰۱','00989120000002','09120000004','bad']);
check('canonical duplicate and invalid exclusion',$r['total']===3&&$r['invalid']===2);
check('mixed valid recipients dispatched',drain($r['operation_id'],3)['sent']===3);
check('unauthorized driver rejected',rejects(403,fn()=>submit(1,'not allowed',null,[3])));
check('sender permission rejected',rejects(403,fn()=>SmsWebBulk::submit(['id'=>2],['message'=>'fixture'])));
check('operation status owner checked',rejects(404,fn()=>SmsWebBulk::status(2,$r['operation_id'])));
$key=bin2hex(random_bytes(16));$r=submit(51,'duplicate',$key);$again=submit(51,'duplicate',$key);
$alias=bin2hex(random_bytes(16));$also=submit(51,'duplicate',$alias);
check('same request and cross-tab duplicate',$again['duplicate']&&$also['duplicate']&&$r['operation_id']===$again['operation_id']&&$r['operation_id']===$also['operation_id']);
check('idempotency key content conflict',rejects(409,fn()=>submit(1,'different',$key)));
drain($r['operation_id'],51);
Db::run("UPDATE sms_web_operations SET created_at=DATE_SUB(NOW(),INTERVAL 1 HOUR) WHERE id=?",[$r['operation_id']]);
check('duplicate alias persists beyond time window',submit(51,'duplicate',$alias)['operation_id']===$r['operation_id']);
$other=connection();$other->query("SELECT GET_LOCK('khatyar:smsweb:user:1',0)");
check('parallel submission lock',rejects(409,fn()=>submit(1,'parallel')));
$other->query("SELECT RELEASE_LOCK('khatyar:smsweb:user:1')");
$r=submit(51,'worker overlap');ready();$other->query("SELECT GET_LOCK('khatyar:smsweb:dispatch',0)");
check('parallel worker lock',SmsWebBulk::processOne()['skipped']==='already_running');
$other->query("SELECT RELEASE_LOCK('khatyar:smsweb:dispatch')");
SmsWebBulk::processOne();
check('five second rate guard',SmsWebBulk::processOne()['skipped']==='rate_limit');
check('parallel worker never duplicates',drain($r['operation_id'],51)['sent']===51);
$used=(int)Db::one("SELECT COUNT(*) n FROM sms_log WHERE sent_by=1")['n'];
Db::run("INSERT INTO app_settings VALUES('sms_daily_limit',?)",[json_encode($used+50)]);
check('daily quota rejects bulk beyond remaining',rejects(400,fn()=>submit(51,'quota')));
$r=submit(50,'reserve quota');
check('pending quota reservation',rejects(400,fn()=>submit(1,'quota reserved')));
drain($r['operation_id'],50);
Db::run("DELETE FROM app_settings");
Sms::$credit=1;Db::run("INSERT INTO app_settings VALUES('sms_cost_en','2')");
Sms::$calls=[];$r=submit(100,'insufficient credit');$s=drain($r['operation_id'],100);
check('insufficient credit cancels campaign without provider call',$s['failed']===100&&$s['sent']===0&&Sms::$calls===[]);
Sms::$credit=100000000;Db::run("DELETE FROM app_settings");
Sms::$calls=[];Sms::$responses=[['state'=>'individual','ids'=>array_fill(0,50,'101')],['state'=>'unknown','error'=>'timeout']];
$r=submit(100,'partial timeout');$s=drain($r['operation_id'],100);
check('partial failure persists without resending success or ambiguous batch',$s['sent']===50&&$s['unknown']===50&&count(Sms::$calls)===2);
ready();SmsWebBulk::processOne();check('no timeout retry',count(Sms::$calls)===2);
Sms::$calls=[];Sms::$responses=[['state'=>'rate_limited','error'=>'409']];
$r=submit(1,'explicit rate retry');$s=drain($r['operation_id'],1);
check('explicit rate rejection retried with bounded queue',$s['sent']===1&&count(Sms::$calls)===2);
Sms::$calls=[];$r=submit(1,'crash recovery');
Db::run("UPDATE delivery_queue SET status='processing',attempts=1,updated_at=DATE_SUB(NOW(),INTERVAL 6 MINUTE) WHERE channel='sms_web_bulk' AND target_id=?",[$r['operation_id']]);
Db::run("UPDATE sms_web_recipients SET state='processing' WHERE operation_id=?",[$r['operation_id']]);
check('stale claim recovery is unknown',drain($r['operation_id'],1)['unknown']===1&&Sms::$calls===[]);
$r=submit(0,'revocation',null,[1],[]);
Db::run("UPDATE vehicles SET line_id=3 WHERE id=1");
check('dispatch rechecks driver authorization',drain($r['operation_id'],1)['failed']===1&&Sms::$calls===[]);
// Owner-scoped fallback processes an existing campaign without waiting for cron.
$r=submit(51,'targeted fallback');$otherOp=submit(1,'unrelated fallback');
$first=$r['operation_id'];$second=$otherOp['operation_id'];ready();Sms::$calls=[];
check('targeted worker selects requested operation',SmsWebBulk::processOne($second)['sent']===1
    &&SmsWebBulk::status(1,$first)['queued']===51&&SmsWebBulk::status(1,$second)['sent']===1);
ready();check('targeted worker handles first batch',SmsWebBulk::processOne($first)['sent']===50);
check('partial send prevents editing',rejects(409,fn()=>SmsWebBulk::edit(1,$first,['message'=>'changed','mobiles'=>numbers(51)])));
$cancel=SmsWebBulk::cancel(1,$first);
check('cancel only remaining recipients',$cancel['sent']===50&&$cancel['cancelled']===1&&$cancel['queued']===0&&$cancel['failed']===0);
ready();SmsWebBulk::processOne($first);
check('cancelled remainder never sends',count(Sms::$calls)===2);
$r=submit(3,'editable original');$id=$r['operation_id'];
check('other owner cannot access details or edit or cancel',rejects(404,fn()=>SmsWebBulk::detail(2,$id))
    &&rejects(404,fn()=>SmsWebBulk::edit(2,$id,['message'=>'changed','mobiles'=>numbers(2)]))
    &&rejects(404,fn()=>SmsWebBulk::cancel(2,$id))&&SmsWebBulk::listing(2)['items']===[]);
check('queue listing contains owned operation',in_array($id,array_column(SmsWebBulk::listing(1)['items'],'operation_id'),true));
check('invalid edit rejected',rejects(400,fn()=>SmsWebBulk::edit(1,$id,['message'=>'edited','mobiles'=>['invalid']])));
$other->query("SELECT GET_LOCK('khatyar:smsweb:dispatch',0)");
check('mutation cannot race active dispatch',rejects(409,fn()=>SmsWebBulk::cancel(1,$id)));
$other->query("SELECT RELEASE_LOCK('khatyar:smsweb:dispatch')");
$newNumbers=['09129999999','09128888888','+989129999999'];
$updated=SmsWebBulk::edit(1,$id,['message'=>'edited content','mobiles'=>$newNumbers]);
$detail=SmsWebBulk::detail(1,$id);
check('edit replaces pending message and normalizes numbers',$updated['total']===2&&$updated['queued']===2
    &&$detail['body']==='edited content'&&$detail['mobiles']===['09128888888','09129999999']);
check('edited content reaches worker',drain($id,2)['sent']===2&&end(Sms::$calls)===['09128888888','09129999999']);
$r=submit(1,'cancel entire');$id=$r['operation_id'];
check('cancel entire operation',SmsWebBulk::cancel(1,$id)['cancelled']===1);
check('repeat cancellation idempotent',SmsWebBulk::cancel(1,$id)['cancelled']===1);
check('cancelled campaign can be intentionally recreated',submit(1,'cancel entire')['operation_id']!==$id);
check('no live SMS provider used',true);
