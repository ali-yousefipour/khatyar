<?php
require __DIR__.'/../lib/Sms.php';
function checkProvider($label,$ok){if(!$ok)throw new LogicException($label);echo "PASS $label\n";}
checkProvider('matching provider IDs',Sms::webBatchResult((object)['SendSmsResult'=>-1,'pMessageIds'=>(object)['long'=>[101,102]]],2)['ids']===['101','102']);
checkProvider('missing response is not accepted',Sms::webBatchResult((object)[],2)['state']==='unknown');
checkProvider('incomplete ID mapping is unknown',Sms::webBatchResult((object)['SendSmsResult'=>-1,'pMessageIds'=>(object)['long'=>[101]]],2)['state']==='unknown');
checkProvider('zero ID is unknown',Sms::webBatchResult((object)['SendSmsResult'=>-1,'pMessageIds'=>(object)['long'=>[101,0]]],2)['ids']===['101',null]);
checkProvider('provider credit rejection',Sms::webBatchResult((object)['SendSmsResult'=>14],50)['state']==='failed');
checkProvider('provider rate rejection',Sms::webBatchResult((object)['SendSmsResult'=>409],50)['state']==='rate_limited');
checkProvider('provider internal error is ambiguous',Sms::webBatchResult((object)['SendSmsResult'=>15],50)['state']==='unknown');
checkProvider('repository negative success contract',Sms::webBatchResult((object)['SendSmsResult'=>-1],50)['state']==='sent');
