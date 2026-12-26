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
// Run the real terminating JSON writer in isolated PHP subprocesses.
function directResponse($payload,$status,$method){
  $src='require '.var_export(realpath(__DIR__.'/../lib/Http.php'),true).';'.
    '$_SERVER["REQUEST_METHOD"]='.var_export($method,true).';'.
    'Http::directJson('.var_export($payload,true).','.$status.');';
  $process=proc_open([PHP_BINARY,'-r',$src],[['pipe','r'],['pipe','w'],['pipe','w']],$pipes);
  check(is_resource($process),'Direct JSON process started');
  fclose($pipes[0]);
  $stdout=stream_get_contents($pipes[1]);
  $stderr=stream_get_contents($pipes[2]);
  fclose($pipes[1]);fclose($pipes[2]);
  $exit=proc_close($process);
  check($exit===0,'Direct JSON process completed: '.trim($stderr));
  $result=json_decode($stdout,true,512,JSON_THROW_ON_ERROR);
  return $result;
}
$success=['ok'=>true,'rows'=>[['path'=>'/uploads/a.jpg']]];
check(directResponse($success,200,'GET')===$success,'Standalone success payload unchanged');
foreach(['GET','POST'] as $method){
  $response=directResponse(['ok'=>false,'error'=>'busy'],503,$method);
  check($response['error']==='busy'&&$response['ok']===false&&$response['error_code']==='SERVICE_UNAVAILABLE','Standalone error compatibility');
  check(preg_match('/^[a-f0-9]{24}$/D',$response['request_id'])===1,'Opaque standalone request ID');
  check($response['retryable']===false,'Standalone operation is not assumed safe to replay');
}
$root=__DIR__.'/../app/';
$legacyRadio=file_get_contents($root.'radio-api.php');
check(is_string($legacyRadio)&&str_contains($legacyRadio,"require __DIR__ . '/radio-api-v2.php';"),'Legacy radio delegates to canonical response handler');
foreach(['radio-api-v2.php','radio-admin-api.php','station-wizard-api.php','station-capture-report.php','line-station-api-v2.php','api/company-request-support.php','api/admin-attendance-punch.php','api/admin-attendance-report.php','station-missing-line-api.php'] as $path){
  check(str_contains(file_get_contents($root.$path),'Http::directJson('),'Standalone response contract: '.$path);
}
echo "PASS additive API error contract and safe retry advice\n";
