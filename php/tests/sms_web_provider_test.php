<?php
require __DIR__.'/../lib/Sms.php';
require __DIR__.'/../lib/SmsWebBulk.php';
function checkProvider($label,$ok){if(!$ok)throw new LogicException($label);echo "PASS $label\n";}
checkProvider('matching provider IDs',Sms::webBatchResult((object)['SendSmsResult'=>-1,'pMessageIds'=>(object)['long'=>[101,102]]],2)['ids']===['101','102']);
checkProvider('missing response is not accepted',Sms::webBatchResult((object)[],2)['state']==='unknown');
checkProvider('incomplete ID mapping is unknown',Sms::webBatchResult((object)['SendSmsResult'=>-1,'pMessageIds'=>(object)['long'=>[101]]],2)['state']==='unknown');
checkProvider('zero ID is unknown',Sms::webBatchResult((object)['SendSmsResult'=>-1,'pMessageIds'=>(object)['long'=>[101,0]]],2)['ids']===['101',null]);
checkProvider('provider credit rejection',Sms::webBatchResult((object)['SendSmsResult'=>14],50)['state']==='failed');
// Credit must win over an error/placeholder ID array, but confirmed accepted
// recipients must remain accepted. SOAP code 2 means invalid sender line.
foreach ([null, 0, [0,0], [14,14], ['14','0'], [-1,0]] as $ids) {
    $res=Sms::webBatchResult((object)['SendSmsResult'=>'14','pMessageIds'=>(object)['long'=>$ids]],2);
    $rows=SmsWebBulk::outcomes([['mobile'=>'A'],['mobile'=>'B']],$res);
    checkProvider('credit rejection with SOAP ID placeholders '.json_encode($ids),
        !empty($res['credit_rejected'])&&$res['code']===14&&array_column($rows,'state')===['failed','failed']
        &&array_column($rows,'provider_id')===[null,null]);
}
foreach ([14,-1] as $global) {
    $res=Sms::webBatchResult((object)['SendSmsResult'=>$global,'pMessageIds'=>(object)['long'=>[12345,14]]],2);
    $rows=SmsWebBulk::outcomes([['mobile'=>'A'],['mobile'=>'B']],$res);
    checkProvider('partial provider credit refusal preserves accepted ID '.$global,
        $res['credit_rejected']&&array_column($rows,'state')===['sent','failed']
        &&array_column($rows,'provider_id')===['12345',null]);
}
$res=Sms::webBatchResult((object)['SendSmsResult'=>14,'pMessageIds'=>(object)['long'=>12345]],2);
checkProvider('misaligned accepted ID with credit refusal is unknown and stops campaign',
    $res['state']==='unknown'&&$res['credit_rejected']);
$res=Sms::webBatchResult((object)['SendSmsResult'=>-1,'pMessageIds'=>(object)['long'=>[14,0]]],2);
checkProvider('recipient credit error does not convert an unrelated unknown into failure',
    $res['recipient_states']===['failed','unknown']&&$res['credit_rejected']);
checkProvider('SOAP line error is not REST insufficient-credit code',
    empty(Sms::webBatchResult((object)['SendSmsResult'=>2],1)['credit_rejected']));
checkProvider('provider rate rejection',Sms::webBatchResult((object)['SendSmsResult'=>409],50)['state']==='rate_limited');
checkProvider('provider internal error is ambiguous',Sms::webBatchResult((object)['SendSmsResult'=>15],50)['state']==='unknown');
checkProvider('repository negative success contract',Sms::webBatchResult((object)['SendSmsResult'=>-1],50)['state']==='sent');

// The GetCredit WSDL has a distinct pCredit field. Never treat an operation
// code or a malformed/failed response as a real balance in the workspace.
$balance=Sms::authoritativeCreditResponse((object)['GetCreditResult'=>-1,'pCredit'=>'1250']);
checkProvider('authoritative provider credit is read from pCredit',$balance===['ok'=>true,'credit'=>1250.0]);
$capacity=Sms::capacityFromCredit($balance,200,100);
checkProvider('independent floor counts for saved Persian and English tariffs',$capacity['credit']===1250.0&&$capacity['count_fa']===6&&$capacity['count_en']===12&&$capacity['currency']==='ریال'&&$capacity['status']==='ok'&&is_int($capacity['checked_at']));
$zero=Sms::capacityFromCredit(Sms::authoritativeCreditResponse((object)['GetCreditResult'=>0,'pCredit'=>0]),200,100);
checkProvider('real zero is a valid provider balance',$zero['ok']&&$zero['credit']===0.0&&$zero['count_fa']===0&&$zero['count_en']===0);
$missing=Sms::capacityFromCredit($balance,0,-10);
checkProvider('unconfigured tariffs produce unknown counts rather than guessed counts',$missing['credit']===1250.0&&$missing['count_fa']===null&&$missing['count_en']===null);
foreach([(object)['GetCreditResult'=>14],(object)['GetCreditResult'=>18,'pCredit'=>0],(object)['pCredit'=>'invalid'],(object)['pCredit'=>-1],(object)['pCredit'=>INF],(object)[]] as $i=>$resp){
    $invalid=Sms::capacityFromCredit(Sms::authoritativeCreditResponse($resp),200,100);
    checkProvider('unavailable provider response '.$i.' never becomes a real zero or an estimate',!$invalid['ok']&&$invalid['status']==='unavailable'&&$invalid['credit']===null&&$invalid['count_fa']===null&&$invalid['count_en']===null&&$invalid['checked_at']===null);
}
$disabled=Sms::capacityFromCredit(['ok'=>false,'status'=>'disabled','error'=>'private provider error'],200,100);
checkProvider('disabled provider and internal errors are safely distinguished',$disabled['status']==='disabled'&&$disabled['credit']===null&&!array_key_exists('error',$disabled));

function rejectsCredit(int $code,callable $fn): bool {
    try {$fn();} catch(SmsWebBulkError $e){return $e->getCode()===$code;}
    return false;
}
checkProvider('English segment boundaries',SmsWebBulk::parts(str_repeat('a',160))===1&&SmsWebBulk::parts(str_repeat('a',161))===2);
checkProvider('Persian segment boundaries',SmsWebBulk::parts(str_repeat('ا',70))===1&&SmsWebBulk::parts(str_repeat('ا',71))===2);
checkProvider('escape pairs cannot split across segment boundary',SmsWebBulk::parts(str_repeat('^',153))===3&&SmsWebBulk::parts(str_repeat('^',80))===1);
checkProvider('supplementary Unicode characters consume two UTF-16 units',SmsWebBulk::parts(str_repeat('😀',35))===1&&SmsWebBulk::parts(str_repeat('😀',67))===3);
checkProvider('non-GSM ASCII switches to Unicode',SmsWebBulk::parts(str_repeat('a',70).chr(96))===2);
$messages=[['message'=>str_repeat('a',161),'count'=>2],['message'=>str_repeat('ا',71)],['message'=>'اضافی','extra'=>true]];
checkProvider('cost includes every rendered text and each recipient',SmsWebBulk::estimatedCost($messages,300,100)===1300.0);
checkProvider('missing relevant positive tariff blocks estimate',rejectsCredit(422,fn()=>SmsWebBulk::estimatedCost([['message'=>'سلام']],0,100)));
checkProvider('unused missing tariff does not block other language',SmsWebBulk::estimatedCost([['message'=>'hello']],0,100)===100.0);
SmsWebBulk::assertCredit(['ok'=>true,'credit'=>1400],1300,100);
checkProvider('exact available credit passes',true);
checkProvider('one rial short or zero balance blocked',rejectsCredit(402,fn()=>SmsWebBulk::assertCredit(['ok'=>true,'credit'=>1399],1300,100))
    &&rejectsCredit(402,fn()=>SmsWebBulk::assertCredit(['ok'=>true,'credit'=>0],1)));
foreach ([['ok'=>false,'credit'=>999999],['ok'=>true,'credit'=>null],['ok'=>true,'credit'=>-1],['ok'=>true,'credit'=>INF]] as $bad)
    checkProvider('unverified credit cannot authorize send',rejectsCredit(424,fn()=>SmsWebBulk::assertCredit($bad,1)));
checkProvider('old manual queue rows are protected, automated SMS remains unchanged',
    SmsWebBulk::guardedLegacyPayload(['kind'=>'bill_bulk_20261221','sent_by'=>1])
    &&SmsWebBulk::guardedLegacyPayload(['kind'=>'exp_insurance','sent_by'=>1])
    &&SmsWebBulk::guardedLegacyPayload(['credit_guarded'=>true])
    &&!SmsWebBulk::guardedLegacyPayload(['kind'=>'exp_insurance','sent_by'=>null])
    &&!SmsWebBulk::guardedLegacyPayload(['kind'=>'login_otp','sent_by'=>1]));

// Isolated alert fixture: no live SOAP, push, user database or cron.
class Db {
    public static $settings=[],$people=[],$locks=[],$logs=[];
    public static function one($sql,$params=[]){
        if(str_contains($sql,'GET_LOCK')) {
            if(!empty(self::$locks[$params[0]]))return ['acquired'=>0];
            self::$locks[$params[0]]=true;return ['acquired'=>1];
        }
        if(str_contains($sql,'RELEASE_LOCK')){unset(self::$locks[$params[0]]);return ['released'=>1];}
        $key=$params[0]??(str_contains($sql,"'sms_username'")?'sms_username':null);
        return array_key_exists($key,self::$settings)?['value'=>json_encode(self::$settings[$key])]:null;
    }
    public static function all($sql,$params=[]){
        if(!str_contains($sql,'FROM users'))throw new LogicException($sql);
        return array_values(array_filter(self::$people,fn($u)=>$u['is_active']&&(!$params||in_array($u['id'],$params,true))));
    }
    public static function run($sql,$params=[]){
        if(str_contains($sql,'INSERT INTO app_settings'))self::$settings[$params[0]]=json_decode($params[1],true,512,JSON_THROW_ON_ERROR);
        elseif(str_contains($sql,'INSERT INTO sms_log'))self::$logs[]=$params;
        else throw new LogicException($sql);
        return true;
    }
}
Db::$settings=['sms_enabled'=>true,'sms_username'=>'fixture','sms_password'=>'fixture','sms_cost_fa'=>100,'sms_cost_en'=>100];
Db::$people=[['id'=>1,'first_name'=>'A','last_name'=>'X','username'=>'a','phone'=>'09120000001','is_active'=>1],
    ['id'=>2,'first_name'=>'B','last_name'=>'Y','username'=>'b','phone'=>'+989120000001','is_active'=>1],
    ['id'=>3,'first_name'=>'C','last_name'=>'Z','username'=>'c','phone'=>'09120000003','is_active'=>1],
    ['id'=>4,'first_name'=>'D','last_name'=>'W','username'=>'d','phone'=>'invalid','is_active'=>1],
    ['id'=>5,'first_name'=>'E','last_name'=>'W','username'=>'e','phone'=>'09120000005','is_active'=>0]];
$cfg=['enabled'=>true,'threshold_toman'=>1000000,'user_ids'=>[1,2,3],'message'=>SmsCreditAlert::DEFAULT_MESSAGE.' موجودی: {balance} تومان'];
$creditReads=0;$sendCalls=[];$fallbackCalls=[];$balance=10000000;$creditOk=true;
$reader=function()use(&$creditReads,&$balance,&$creditOk){$creditReads++;return ['ok'=>$creditOk,'credit'=>$balance];};
$sender=function($mobiles,$message)use(&$sendCalls){$sendCalls[]=[$mobiles,$message];return ['state'=>'individual','ids'=>array_fill(0,count($mobiles),'12345')];};
$fallback=function($ids,$message)use(&$fallbackCalls){$fallbackCalls[]=[$ids,$message];};
$run=fn($now)=>SmsCreditAlert::process($reader,$sender,$fallback,$now);
checkProvider('alert defaults to disabled with a 1 million toman threshold',SmsCreditAlert::settings()['config']['threshold_toman']===1000000&&$run(1000)['status']==='disabled'&&$creditReads===0);
foreach([[],[4],[5]] as $badIds) {
    try{SmsCreditAlert::save(array_replace($cfg,['user_ids'=>$badIds]));throw new LogicException('invalid selection accepted');}
    catch(InvalidArgumentException $e){checkProvider('alert rejects empty/inactive/invalid recipients '.json_encode($badIds),true);}
}
SmsCreditAlert::save($cfg);
checkProvider('exact threshold in rial is not low',$run(1000)['status']==='normal'&&$creditReads===1&&count($sendCalls)===0);
checkProvider('existing cron invocations throttle new provider calls',$run(1001)['status']==='throttled'&&$creditReads===1);
$balance=9999999;SmsCreditAlert::observe(['ok'=>true,'credit'=>$balance],1002,hash('sha256','fixture'));
checkProvider('observation never sends an SMS inline',count($sendCalls)===0);
$r=$run(1003);
checkProvider('real balance crossing alerts only unique phones and includes toman not rial',
    $r['status']==='sent'&&$r['accepted']===2&&count($sendCalls)===1&&$sendCalls[0][0]===['09120000001','09120000003']
    &&str_contains($sendCalls[0][1],'۱,۰۰۰,۰۰۰')&&str_contains($sendCalls[0][1],'۹۹۹,۹۹۹'));
checkProvider('same low sample cannot send again',$run(1004)['status']==='throttled'&&count($sendCalls)===1);
$balance=9000000;$run(1603);checkProvider('new periodic low sample does not repeat notification',count($sendCalls)===1&&$creditReads===2);
$creditOk=false;$balance=0;$run(2203);checkProvider('provider failure does not reset the low latch or send false warning',
    Db::$settings[SmsCreditAlert::STATE]['attempted']===true&&count($sendCalls)===1);
$creditOk=true;$balance=10000000;$run(2803);
checkProvider('confirmed recharge at threshold re-arms',Db::$settings[SmsCreditAlert::STATE]['attempted']===false);
$balance=5000000;$run(3403);checkProvider('second low cycle sends once',count($sendCalls)===2);
$balance=12000000;$run(4003);$balance=0;$r=$run(4603);
checkProvider('zero balance sends only fallback notifications and no paid request',$r['status']==='fallback'&&$r['reason']==='insufficient'&&$r['fallback']===3&&count($sendCalls)===2);
$run(5203);checkProvider('fallback is also once per low cycle',count($fallbackCalls)===1&&count($sendCalls)===2);
$balance=15000000;$run(5803);$balance=9000000;
Db::$locks[SmsCreditAlert::DISPATCH_LOCK]=true;
checkProvider('dispatch contention cannot consume or claim an alert',$run(6403)['status']==='busy'&&count($sendCalls)===2);
unset(Db::$locks[SmsCreditAlert::DISPATCH_LOCK]);
$rejectSender=function($m,$b)use(&$sendCalls){$sendCalls[]=[$m,$b];return ['state'=>'failed','code'=>14,'credit_rejected'=>true];};
$r=SmsCreditAlert::process($reader,$rejectSender,$fallback,6403);
checkProvider('provider refusal after cost check triggers fallback for all selected users',$r['status']==='fallback'&&$r['failed']===2&&$r['fallback']===3);
$run(7003);checkProvider('explicit refusal is never automatically re-sent',count($sendCalls)===3&&count($fallbackCalls)===2);
$balance=11000000;$run(7603);$balance=9000000;
Db::$settings['sms_cost_fa']=0;$r=$run(8203);
checkProvider('missing tariff cannot authorize a paid alert but fallback remains available',$r['reason']==='tariff_unavailable'&&count($sendCalls)===3&&$r['fallback']===3);
Db::$settings['sms_cost_fa']=100;
SmsCreditAlert::save(array_replace($cfg,['enabled'=>false]));$readBefore=$creditReads;
checkProvider('disabled alert does not poll or send',$run(8803)['status']==='disabled'&&$creditReads===$readBefore);
checkProvider('alert state is internal and account key is not returned',!array_key_exists('account',SmsCreditAlert::settings()['state']));
checkProvider('all named locks released',Db::$locks===[]);

// Reactivation plus a confirmed recharge starts a fresh episode, while
// stale concurrent observations and crash claims must not cause duplicates.
SmsCreditAlert::save($cfg);
$balance=11000000;$run(9403);$balance=9000000;
$ambiguous=function($m,$b)use(&$sendCalls){$sendCalls[]=[$m,$b];return ['state'=>'unknown'];};
$r=SmsCreditAlert::process($reader,$ambiguous,$fallback,10003);
checkProvider('ambiguous SMS response is persisted as unknown without retry',$r['status']==='unknown'&&$r['unknown']===2&&$r['fallback']===3);
$attemptCount=count($sendCalls);$run(10603);
checkProvider('unknown result is terminal during same low episode',count($sendCalls)===$attemptCount);
SmsCreditAlert::observe(['ok'=>true,'credit'=>11000000],10001,hash('sha256','fixture'));
checkProvider('older concurrent high balance cannot rearm a newer low episode',Db::$settings[SmsCreditAlert::STATE]['attempted']===true);
$balance=11000000;$run(11203);$balance=9000000;
$s=Db::$settings[SmsCreditAlert::STATE];$s['low']=true;$s['attempted']=true;$s['last_result']=['status'=>'claimed'];Db::$settings[SmsCreditAlert::STATE]=$s;
$run(11803);checkProvider('persisted pre-send crash claim prevents duplicate SMS',count($sendCalls)===$attemptCount);
