<?php
require_once __DIR__.'/../lib/Http.php';
function check($condition,$label){if(!$condition)throw new RuntimeException($label);}
$id='fixture-request';
foreach([400=>'BAD_REQUEST',401=>'UNAUTHENTICATED',403=>'FORBIDDEN',404=>'NOT_FOUND',409=>'CONFLICT',422=>'VALIDATION_ERROR',429=>'RATE_LIMITED',500=>'INTERNAL_ERROR',502=>'BAD_GATEWAY',503=>'SERVICE_UNAVAILABLE',504=>'GATEWAY_TIMEOUT'] as $status=>$code){
  $legacy=['error'=>'خطا','detail'=>'legacy'];
  $read=Http::normalizeError($legacy,$status,'GET',$id);
  check($read['error']===$legacy['error']&&$read['detail']==='legacy','Preserve legacy body');
  check($read['error_code']===$code&&$read['request_id']===$id,'Code and correlation '.$status);
  check($read['retryable']===in_array($status,[429,502,503,504],true),'Read retry '.$status);
  check(Http::normalizeError($legacy,$status,'POST',$id)['retryable']===false,'Never advertise replay of writes');
}
$custom=['ok'=>false,'error'=>'invalid JPEG','error_code'=>'invalid_jpeg','request_id'=>'existing'];
$out=Http::normalizeError($custom,422,'POST',$id);
check($out['error_code']==='invalid_jpeg'&&$out['request_id']==='existing'&&$out['ok']===false,'Domain codes retained');
check(Http::normalizeError(['ok'=>true],200,'GET',$id)===['ok'=>true],'Success unchanged');
check(Http::normalizeError(['items'=>[]],404,'GET',$id)===['items'=>[]],'Non-error legacy schema unchanged');
echo "PASS additive API error contract and safe retry advice\n";
