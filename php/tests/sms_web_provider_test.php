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
