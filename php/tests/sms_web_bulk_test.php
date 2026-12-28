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
    static $calls=[],$responses=[],$credit=100000000,$creditOk=true,$creditReads=0,$directCalls=[],$directResponses=[];
    static function isEnabled(){return true;}
    static function credit($authoritative=false){
        if(!$authoritative)throw new LogicException('credit check must require provider pCredit');
        self::$creditReads++;
        return ['ok'=>self::$creditOk,'credit'=>self::$credit];
    }
    static function send($mobiles,$body,$kind=null,$uid=null,$guarded=false){
        if(!$guarded)throw new LogicException('manual fallback send not guarded');
        self::$directCalls[]=['mobiles'=>$mobiles,'body'=>$body,'kind'=>$kind];
        return array_shift(self::$directResponses)??['ok'=>true];
    }
    static function sendWebBatch($mobiles,$body){
        if(count($mobiles)>50)throw new LogicException('provider cap');
        self::$calls[]=$mobiles;
        return array_shift(self::$responses)??['state'=>'individual','ids'=>array_map(fn($m)=>'1'.$m,$mobiles)];
    }
    static function mirrorWebBatch($mobiles,$body){
        if ((int)(Db::one("SELECT IS_FREE_LOCK(?) free_lock",[SmsWebBulk::CREDIT_LOCK])['free_lock']??0)!==1)
            throw new LogicException("Optional messenger calls must not hold the SMS dispatch lock");
    }
}
function _can_send_sms($u){return !empty($u['is_admin']) || !empty($u['can_send_sms']);}
function user_line_ids($u){return !empty($u['is_admin'])?null:[1,2];}
function check($label,$ok){if(!$ok)throw new LogicException($label);echo "PASS $label\n";}
function rejects($code,callable $fn){try{$fn();}catch(SmsWebBulkError $e){return $e->getCode()===$code;}return false;}
function connection(){return new PDO('mysql:host=127.0.0.1;port=3306;dbname=khatyar_sms_test;charset=utf8mb4','root',getenv('SMS_TEST_PASSWORD'),[
    PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);}
Db::$pdo=connection();
foreach (['sms_bill_retry_keys','sms_bill_recipients','sms_bill_operations','bills','lines','sms_web_request_keys','sms_web_recipients','sms_web_operations','delivery_queue','sms_log','drivers','vehicles','vehicle_drivers','users','roles','app_settings'] as $t)
    Db::run("DROP TABLE IF EXISTS `$t`");
Db::run("CREATE TABLE roles(id INT PRIMARY KEY,is_admin INT)");
Db::run("CREATE TABLE users(id INT PRIMARY KEY,role_id INT,is_active INT,can_send_sms INT,allow_web INT)");
Db::run("CREATE TABLE drivers(id INT PRIMARY KEY,first_name VARCHAR(30),last_name VARCHAR(30),mobile VARCHAR(30),national_id VARCHAR(15))");
Db::run("CREATE TABLE vehicles(id INT PRIMARY KEY,line_id INT,beneficiary_national_id VARCHAR(15),owner_national_id VARCHAR(15))");
Db::run("CREATE TABLE vehicle_drivers(vehicle_id INT,driver_id INT)");
Db::run("CREATE TABLE sms_log(id BIGINT AUTO_INCREMENT PRIMARY KEY,to_mobile VARCHAR(20),body TEXT,kind VARCHAR(30),status VARCHAR(20),message_id VARCHAR(64),sent_by INT,driver_id INT,created_at DATETIME DEFAULT CURRENT_TIMESTAMP)");
Db::run("CREATE TABLE app_settings(`key` VARCHAR(80) PRIMARY KEY,value TEXT)");
Db::run("INSERT INTO app_settings VALUES('sms_cost_en','2'),('sms_cost_fa','3')");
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
Db::run("DELETE FROM app_settings WHERE `key`='sms_daily_limit'");
// Preflight must reject before ANY durable operation/recipient/request-key is created.
function creditTableCounts(){return array_map(fn($t)=>(int)Db::one("SELECT COUNT(*) n FROM $t")['n'],
    ['sms_web_operations','sms_web_request_keys','sms_web_recipients','delivery_queue','sms_log']);}
Sms::$credit=199;Sms::$calls=[];$counts=creditTableCounts();$key=bin2hex(random_bytes(16));
check('insufficient credit rejects entire campaign before any enqueue or log',rejects(402,fn()=>submit(100,'insufficient credit',$key))
    &&creditTableCounts()===$counts&&Sms::$calls===[]);
Sms::$credit=0;
check('zero balance blocks before enqueue',rejects(402,fn()=>submit(1,'zero credit'))&&creditTableCounts()===$counts);
Sms::$credit=100000000;Sms::$creditOk=false;
check('provider outage blocks without side effects',rejects(424,fn()=>submit(1,'unknown balance'))&&creditTableCounts()===$counts);
Sms::$creditOk=true;
Db::run("UPDATE app_settings SET value='0' WHERE `key`='sms_cost_en'");
check('unset tariff blocks before enqueue',rejects(422,fn()=>submit(1,'missing tariff'))&&creditTableCounts()===$counts);
Db::run("UPDATE app_settings SET value='2' WHERE `key`='sms_cost_en'");
Sms::$credit=200;$r=submit(100,'insufficient credit',$key);
check('same rejected idempotency key works after recharge',$r['total']===100&&$r['queued']===100);
Sms::$credit=1;$reads=Sms::$creditReads;
check('accepted idempotent retry requires no second reservation',submit(100,'insufficient credit',$key)['duplicate']&&Sms::$creditReads===$reads);
$s=drain($r['operation_id'],100);
check('credit drop after enqueue cancels all outstanding recipients without provider call',$s['failed']===100&&$s['sent']===0&&Sms::$calls===[]);
Sms::$credit=200;$r=submit(100,'credit drops after first batch');ready();
SmsWebBulk::processOne($r['operation_id']);
Sms::$credit=99;$s=drain($r['operation_id'],100);
check('mid-campaign credit drop stops all remaining batches without resending accepted recipients',
    $s['sent']===50&&$s['failed']===50&&count(Sms::$calls)===1);
// Web operations across different users share the same reserved balance.
Sms::$credit=12;$r=submit(3,'reserve credit');$reserveId=$r['operation_id'];
Db::run("INSERT INTO delivery_queue(channel,target_type,target_id,to_value,title,status,attempts,max_attempts,next_attempt_at)
    SELECT channel,target_type,target_id,to_value,title,status,attempts,max_attempts,next_attempt_at
    FROM delivery_queue WHERE channel='sms_web_bulk' AND target_id=? ORDER BY id LIMIT 1",[$reserveId]);
$otherUser=['id'=>2,'can_send_sms'=>1,'is_admin'=>0];
$submitOther=fn($n)=>SmsWebBulk::submit($otherUser,['mobiles'=>numbers($n),'message'=>'other sender','idempotency_key'=>bin2hex(random_bytes(16))]);
check('other sender cannot double-spend active reservation',rejects(402,fn()=>$submitOther(4)));
$r2=$submitOther(3);
check('duplicate queue rows do not inflate reserved credit',$r2['queued']===3);
$other->query("SELECT GET_LOCK('khatyar:smsweb:dispatch',0)");
check('admission cannot race dispatch or direct campaign credit check',rejects(409,fn()=>submit(1,'credit lock')));
$other->query("SELECT RELEASE_LOCK('khatyar:smsweb:dispatch')");
$old=SmsWebBulk::detail(1,$reserveId);
check('more expensive edit rejected and old operation untouched',
    rejects(402,fn()=>SmsWebBulk::edit(1,$reserveId,['message'=>'سلام','mobiles'=>numbers(3)]))
    &&SmsWebBulk::detail(1,$reserveId)['body']===$old['body']);
check('same-cost edit replaces own reservation',SmsWebBulk::edit(1,$reserveId,['message'=>'same cost','mobiles'=>numbers(3)])['queued']===3);
SmsWebBulk::cancel(2,$r2['operation_id']);
check('cancellation releases reservation',SmsWebBulk::edit(1,$reserveId,['message'=>'سلام','mobiles'=>numbers(3)])['queued']===3);
SmsWebBulk::cancel(1,$reserveId);
// Actual personalized text lengths and extra recipients must all be affordable.
$items=[['mobile'=>'09120000001','message'=>str_repeat('a',161)],['mobile'=>'09120000002','message'=>'سلام'],['mobile'=>'09120000003','message'=>'اضافی','extra'=>true]];
Sms::$credit=9;Sms::$directCalls=[];
check('direct campaign rejected before any provider call including extra recipient',rejects(402,fn()=>SmsWebBulk::sendCampaign($items,'bill_bulk_fixture',1))
    &&Sms::$directCalls===[]);
Sms::$credit=10;$direct=SmsWebBulk::sendCampaign($items,'bill_bulk_fixture',1);
check('personalized campaign exact amount sends all messages',$direct['sent']===2&&$direct['extra_sent']===1&&count(Sms::$directCalls)===3);
Sms::$directCalls=[];Sms::$directResponses=[['ok'=>false,'credit_rejected'=>true,'error'=>'credit']];
$direct=SmsWebBulk::sendCampaign($items,'bill_bulk_fixture',1);
check('provider credit rejection stops every remaining direct message',$direct['credit_stopped']&&$direct['failed']===2
    &&$direct['extra_failed']===1&&count(Sms::$directCalls)===1);
Sms::$credit=2;$r=submit(1,'pending before sample');
check('sample cannot spend another reserved web message',rejects(402,fn()=>SmsWebBulk::sendChecked(['09120000001'],'sample','test',1)));
SmsWebBulk::cancel(1,$r['operation_id']);
Sms::$credit=1;
check('single sample blocked when insufficient',rejects(402,fn()=>SmsWebBulk::sendChecked(['09120000001'],'sample','test',1)));
// Legacy rows previously queued by the workspace may not bypass the new guard.
Sms::$credit=2;Sms::$directCalls=[];
DeliveryQueue::enqueue('sms','09120000001','','fallback',['kind'=>'bill_bulk_fixture','sent_by'=>1],'sms');
$legacyId=(int)Db::one("SELECT MAX(id) id FROM delivery_queue WHERE channel='sms'")['id'];
$legacyIgnored=submit(1,'legacy queue ignored');
check('legacy queued SMS does not reserve new-send balance',$legacyIgnored['queued']===1);
SmsWebBulk::cancel(1,$legacyIgnored['operation_id']);
Sms::$credit=1;DeliveryQueue::process(50);
check('legacy retry credit shortage cancels without provider call',Db::one("SELECT status FROM delivery_queue WHERE id=?",[$legacyId])['status']==='cancelled'
    &&Sms::$directCalls===[]);
// A provider can reject credit despite a passing authoritative preflight.
Sms::$credit=100000000;Sms::$calls=[];Sms::$responses=[
    ['state'=>'individual','ids'=>array_fill(0,50,'12345')],
    ['state'=>'individual','ids'=>array_merge(['23456'],array_fill(0,49,null)),
        'recipient_states'=>array_merge(['sent'],array_fill(0,49,'failed')),
        'credit_rejected'=>true,'code'=>14,'error'=>'provider credit fixture'],
];
$r=submit(120,'provider rejects mid-campaign');$s=drain($r['operation_id'],120);
check('runtime credit rejection retains 51 accepted and stops remaining 69',
    $s['sent']===51&&$s['failed']===69&&$s['unknown']===0&&count(Sms::$calls)===2
    &&$s['errors'][0]['error']==='provider credit fixture');
ready();SmsWebBulk::processOne();check('provider rejected remainder never retries',count(Sms::$calls)===2);
Sms::$credit=100000000;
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
    &&rejects(404,fn()=>SmsWebBulk::cancel(2,$id))
    &&!in_array($id,array_column(SmsWebBulk::listing(2)['items'],'operation_id'),true));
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
$recreated=submit(1,'cancel entire');
check('cancelled campaign can be intentionally recreated',$recreated['operation_id']!==$id);
SmsWebBulk::cancel(1,$recreated['operation_id']);
// Retry the same operation without resending successes, ambiguous responses,
// or user-cancelled rows. Use fresh durable jobs, not the old failed job.
Sms::$credit=100000000;Sms::$calls=[];Sms::$responses=[];
$r=submit(51,'mixed retry fixture');$id=$r['operation_id'];ready();
$ids=array_fill(0,50,'123456');$ids[1]=null;$ids[2]=null;$ids[3]=null;
$states=array_fill(0,50,'sent');$states[1]='failed';$states[2]='unknown';$states[3]='failed';
Sms::$responses=[['state'=>'individual','ids'=>$ids,'recipient_states'=>$states,'error'=>'mixed fixture']];
SmsWebBulk::processOne($id);$stat=SmsWebBulk::cancel(1,$id);
check('mixed terminal states and retryable count',$stat['sent']===47&&$stat['failed']===2&&$stat['unknown']===1&&$stat['cancelled']===1&&$stat['retryable']===2);
$listed=array_values(array_filter(SmsWebBulk::listing(1)['items'],fn($item)=>$item['operation_id']===$id))[0];
check('retryable count is owner-scoped in listing',$listed['retryable']===2);
$retry=['idempotency_key'=>bin2hex(random_bytes(16)),'expected_attempted'=>$stat['attempted']];
$retryCall=fn($body=null)=>SmsWebBulk::retryFailed($user,$id,$body??$retry);
check('retry owner denied',rejects(404,fn()=>SmsWebBulk::retryFailed($otherUser,$id,$retry)));
check('invalid retry key denied',rejects(400,fn()=>$retryCall(['idempotency_key'=>'bad','expected_attempted'=>$stat['attempted']])));
$counts=creditTableCounts();Sms::$credit=1;
check('retry insufficient credit leaves all durable state unchanged',rejects(402,$retryCall)&&creditTableCounts()===$counts&&SmsWebBulk::status(1,$id)['retryable']===2);
Sms::$credit=100000000;$used=(int)Db::one("SELECT COUNT(*) n FROM sms_log WHERE sent_by=1")['n'];
Db::run("INSERT INTO app_settings VALUES('sms_daily_limit',?)",[json_encode($used)]);
check('retry respects daily quota',rejects(400,$retryCall)&&creditTableCounts()===$counts);
Db::run("DELETE FROM app_settings WHERE `key`='sms_daily_limit'");
$other->query("SELECT GET_LOCK('khatyar:smsweb:dispatch',0)");
check('retry cannot race active dispatch',rejects(409,$retryCall));$other->query("SELECT RELEASE_LOCK('khatyar:smsweb:dispatch')");
$beforeLogs=(int)Db::one("SELECT COUNT(*) n FROM sms_log WHERE body='mixed retry fixture'")['n'];
$requeued=$retryCall();
check('explicit retry preserves original operation total and history',$requeued['operation_id']===$id&&$requeued['requeued']===2
    &&$requeued['queued']===2&&$requeued['total']===51&&$requeued['sent']===47&&$requeued['unknown']===1&&$requeued['cancelled']===1
    &&$requeued['retryable']===0&&$requeued['attempted']===$stat['attempted']);
check('same retry request key does not enqueue twice',$retryCall()['duplicate']&&SmsWebBulk::status(1,$id)['queued']===2);
check('new retry while operation active denied',rejects(409,fn()=>$retryCall(['idempotency_key'=>bin2hex(random_bytes(16)),'expected_attempted'=>$stat['attempted']])));
$jobs=Db::all("SELECT to_value,status,attempts FROM delivery_queue WHERE channel='sms_web_bulk' AND target_id=? ORDER BY id",[$id]);
check('retry creates fresh batch without resetting original attempts',count($jobs)===3&&(int)$jobs[2]['to_value']===2&&$jobs[2]['status']==='pending'&&(int)$jobs[2]['attempts']===0);
$done=drain($id,51);
check('retry dispatches only the two definitively failed recipients',$done['sent']===49&&$done['unknown']===1&&$done['cancelled']===1&&$done['failed']===0
    &&count(Sms::$calls)===2&&Sms::$calls[1]===['09120000002','09120000004']);
check('retry records new attempts while preserving audit log',(int)Db::one("SELECT COUNT(*) n FROM sms_log WHERE body='mixed retry fixture'")['n']===$beforeLogs+2);
check('late duplicate retry stays idempotent after completion',$retryCall()['duplicate']&&count(Sms::$calls)===2);
check('stale second tab cannot requeue with old attempt count',rejects(409,fn()=>$retryCall(['idempotency_key'=>bin2hex(random_bytes(16)),'expected_attempted'=>$stat['attempted']])));
// An unauthorized driver must not be converted into a freely editable manual number.
Db::run("UPDATE vehicles SET line_id=1 WHERE id=1");
$restricted=submit(0,'retry permission fixture',null,[1],[]);
Sms::$responses=[['state'=>'failed','error'=>'provider rejected']];
$restrictedId=$restricted['operation_id'];$restrictedStat=drain($restrictedId,1);
Db::run("UPDATE vehicles SET line_id=3 WHERE id=1");
$restrictedKey=['idempotency_key'=>bin2hex(random_bytes(16)),'expected_attempted'=>$restrictedStat['attempted']];
check('retry revalidates driver scope',rejects(409,fn()=>SmsWebBulk::retryFailed($user,$restrictedId,$restrictedKey))
    &&SmsWebBulk::status(1,$restrictedId)['failed']===1);
Db::run("UPDATE vehicles SET line_id=1 WHERE id=1");
check('retry of restored driver retains association',SmsWebBulk::retryFailed($user,$restrictedId,$restrictedKey)['requeued']===1);
check('restored recipient sends after retry',drain($restrictedId,1)['sent']===1);
// Newly queued (never attempted) jobs must not cause a synthetic five-second
// cooldown. Actual provider attempts still enforce at least five seconds.
ready();$fast=submit(51,'pace fixture');$fastId=$fast['operation_id'];
$first=SmsWebBulk::processOne($fastId);
check('new queue entry does not falsely throttle first batch',$first['sent']===50&&$first['retry_after_ms']===SmsWebBulk::PACE_MS);
$hold=SmsWebBulk::processOne($fastId);
check('provider pacing remains enforced after actual attempts',$hold['skipped']==='rate_limit'&&$hold['retry_after_ms']>=5000);
check('paced remaining recipient drains',drain($fastId,51)['sent']===51);
Sms::$credit=100000000;Sms::$calls=[];$duplicate=submit(51,'duplicate queue row');$duplicateId=$duplicate['operation_id'];
Db::run("INSERT INTO delivery_queue(channel,target_type,target_id,to_value,title,status,attempts,max_attempts,next_attempt_at)
    SELECT channel,target_type,target_id,to_value,title,status,attempts,max_attempts,next_attempt_at
    FROM delivery_queue WHERE channel='sms_web_bulk' AND target_id=? ORDER BY id LIMIT 1",[$duplicateId]);
ready();SmsWebBulk::processOne($duplicateId);ready();SmsWebBulk::processOne($duplicateId);ready();
$dedupWorker=SmsWebBulk::processOne($duplicateId);
$duplicateJobs=Db::all("SELECT status FROM delivery_queue WHERE channel='sms_web_bulk' AND target_id=? ORDER BY id",[$duplicateId]);
check('duplicate queue row is cancelled without resending a completed batch',$dedupWorker['skipped']==='claim_lost'
    &&count(Sms::$calls)===2&&count($duplicateJobs)===3&&$duplicateJobs[2]['status']==='cancelled');
check('duplicate queue campaign still completes exactly once',drain($duplicateId,51)['sent']===51&&count(Sms::$calls)===2);
// Bill campaigns retain one personalized SMS per bill, even when two bills
// share a phone. Registration and progress have no 5,000-recipient ceiling.
Db::run("CREATE TABLE `lines`(id INT PRIMARY KEY,code VARCHAR(20))");
Db::run("INSERT INTO `lines` VALUES(1,'1'),(2,'2'),(3,'3')");
Db::run("CREATE TABLE bills(id INT PRIMARY KEY,bill_id VARCHAR(40),pay_id VARCHAR(40),person_title VARCHAR(80),
    phone VARCHAR(20),amount BIGINT,plate VARCHAR(40),line_text VARCHAR(80),status VARCHAR(60))");
for ($start=1;$start<=5001;$start+=100) {
    $values=[];$args=[];
    for ($i=$start;$i<=min(5001,$start+99);$i++) {
        $values[]='(?,?,?,?,?,?,?,?,?)';
        foreach ([$i,'B'.$i,'P'.$i,'راننده',$i===5001?'09120000001':sprintf('0912%07d',$i),1000,'الف','1 - خط',null] as $v) $args[]=$v;
    }
    Db::run('INSERT INTO bills VALUES '.implode(',',$values),$args);
}
Sms::$credit=100000000;Sms::$calls=[];$billKey=bin2hex(random_bytes(16));
$bill=SmsBillBulk::submit($user,['idempotency_key'=>$billKey,'extra_numbers'=>[]],'1=1',[],'Bill {bill_id}');
$billId=$bill['operation_id'];
check('bill campaign registers all 5001 bills including a shared phone',$bill['total']===5001&&$bill['queued']===5001
    &&(int)Db::one('SELECT COUNT(*) n FROM sms_bill_recipients WHERE operation_id=?',[$billId])['n']===5001);
check('shared phone keeps two distinct personalized messages',(int)Db::one("SELECT COUNT(DISTINCT body) n
    FROM sms_bill_recipients WHERE operation_id=? AND mobile='09120000001'",[$billId])['n']===2);
check('bill request key prevents duplicate registration',SmsBillBulk::submit($user,['idempotency_key'=>$billKey,'extra_numbers'=>[]],'1=1',[],'Bill {bill_id}')['duplicate']);
check('bill operation is owner scoped',rejects(404,fn()=>SmsBillBulk::status(2,$billId)));
ready();$billWork=SmsWebBulk::processOne($billId,'sms_bill_operation');$billStatus=SmsBillBulk::status(1,$billId);
check('bill progress follows committed recipient results',$billWork['processed']===5&&$billStatus['sent']===5
    &&$billStatus['queued']===4996&&$billStatus['total']===5001&&count(Sms::$calls)===5);
check('bill messages use their own bill IDs',Sms::$calls[0]===['09120000001']
    &&(int)Db::one("SELECT COUNT(DISTINCT body) n FROM sms_log WHERE kind=?",['bill_bulk_'.$billId])['n']===5);
Sms::$calls=[];$small=SmsBillBulk::submit($user,['idempotency_key'=>bin2hex(random_bytes(16)),'extra_numbers'=>[]],
    'id IN (?,?)',[1,2],'Retry {bill_id}');$smallId=$small['operation_id'];
Sms::$responses=[['state'=>'failed','error'=>'provider rejected'],['state'=>'unknown','error'=>'ambiguous response']];
ready();SmsWebBulk::processOne($smallId,'sms_bill_operation');$failed=SmsBillBulk::status(1,$smallId);
check('bill failures distinguish retryable from unknown',$failed['failed']===1&&$failed['unknown']===1
    &&$failed['retryable']===1&&$failed['queued']===0);
$billRetry=['idempotency_key'=>bin2hex(random_bytes(16)),'expected_attempted'=>$failed['attempted']];
$retryBill=SmsBillBulk::retryFailed($user,$smallId,$billRetry);
check('bill retry queues only definite failure',$retryBill['requeued']===1&&$retryBill['queued']===1
    &&SmsBillBulk::retryFailed($user,$smallId,$billRetry)['duplicate']);
ready();SmsWebBulk::processOne($smallId,'sms_bill_operation');$fixed=SmsBillBulk::status(1,$smallId);
check('bill retry preserves unknown and sends only failed bill',$fixed['sent']===1&&$fixed['unknown']===1
    &&$fixed['queued']===0&&count(Sms::$calls)===3&&Sms::$calls[2]===['09120000001']);
$paid=SmsBillBulk::submit($user,['idempotency_key'=>bin2hex(random_bytes(16)),'extra_numbers'=>[]],
    'id=?',[3],'Paid {bill_id}');
Sms::$responses=[['state'=>'failed','error'=>'provider rejected']];ready();
SmsWebBulk::processOne($paid['operation_id'],'sms_bill_operation');
$paidStatus=SmsBillBulk::status(1,$paid['operation_id']);
Db::run("UPDATE bills SET status='پرداخت شده' WHERE id=3");
$paidRetry=SmsBillBulk::retryFailed($user,$paid['operation_id'],[
    'idempotency_key'=>bin2hex(random_bytes(16)),'expected_attempted'=>$paidStatus['attempted']]);
check('paid bill is excluded from manual retry',$paidRetry['requeued']===0&&$paidRetry['skipped_recipients']===1
    &&$paidRetry['cancelled']===1&&$paidRetry['queued']===0&&count(Sms::$calls)===4);
check('no live SMS provider used',true);
