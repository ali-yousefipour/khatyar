<?php
require_once __DIR__.'/../lib/Db.php';
function assertCapacity($ok,$message){if(!$ok)throw new RuntimeException($message);}
function driverException($code,$message='driver exception'){
    $e=new PDOException($message);
    $e->errorInfo=['HY000',$code,$message];
    return $e;
}
foreach ([1040,1203] as $code) assertCapacity(Db::isCapacityError(driverException($code)), "capacity code $code");
assertCapacity(Db::isCapacityError(new PDOException('SQLSTATE[HY000] [1203] connection limit')), 'constructor error without errorInfo');
assertCapacity(Db::isCapacityError(driverException(1226,'User exceeded max_user_connections')), 'resource-specific simultaneous limit');
foreach ([1045,1205,1213,2006,2013,1062] as $code) assertCapacity(!Db::isCapacityError(driverException($code)), "not connection capacity $code");
assertCapacity(!Db::isCapacityError(driverException(1226,'max_connections_per_hour')), 'hourly quota is not retryable capacity');
assertCapacity(!Db::isCapacityError(new RuntimeException('too many connections')), 'non-PDO error not capacity');
assertCapacity(Db::capacityResponse(driverException(1040)), 'capacity response');
assertCapacity(!Db::capacityResponse(driverException(2006)), 'no unsafe retry signal after connection loss');
$db=file_get_contents(__DIR__.'/../lib/Db.php');
assertCapacity(strpos($db,'PDO::ATTR_PERSISTENT => false')!==false,'no persistent connections');
assertCapacity(strpos($db,'$attempt >= 1')!==false,'bounded retry');
assertCapacity(strpos($db,'throw self::$capacityFailure')!==false,'request-local failure guard');
$entry=file_get_contents(__DIR__.'/../app/index.php');
assertCapacity(strpos($entry,'Db::pdo(false)')!==false,'health must not retry');
foreach(['radio-api.php','radio-api-v2.php','radio-admin-api.php'] as $path){
  $s=file_get_contents(__DIR__.'/../app/'.$path);
  assertCapacity(strpos($s,'Db::installApiExceptionHandler')!==false,'JSON error handling: '.$path);
}
assertCapacity(preg_match('/^[a-f0-9]{24}$/D',Db::requestAuditId())===1,'opaque correlation ID');
assertCapacity(Db::requestAuditId()===Db::requestAuditId(),'same request correlation ID');
assertCapacity(Db::auditOperation('/api/checklist/durable?token=secret')==='checklist','fixed route label');
$diag=file_get_contents(__DIR__.'/../../.github/workflows/diagnose-production-api.yml');
foreach(['Threads_connected','Threads_running','Max_used_connections','Aborted_connects','Slow_queries','Innodb_row_lock_time'] as $metric)assertCapacity(str_contains($diag,$metric),'missing diagnostic '.$metric);
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$mediaStart=strpos($routes,"route('GET', '/api/media'");
$mediaBlock=substr($routes,$mediaStart,800);
assertCapacity(strpos($mediaBlock,'Db::releaseIdle();')!==false && strpos($mediaBlock,'Db::releaseIdle();')<strpos($mediaBlock,'Media::serve($rel);'),'media releases connection before streaming');
foreach([1040,1203,1205,1213,2002,2003,2006,2013,3024] as $code)
  assertCapacity(Db::isTransientReadError(driverException($code)),'transient read code '.$code);
foreach([1045,1054,1062,1064,1146] as $code)
  assertCapacity(!Db::isTransientReadError(driverException($code)),'nontransient error '.$code);
assertCapacity(!Db::isTransientReadError(new RuntimeException('timeout')),'non PDO timeout');
$dispatch=strpos($entry,'foreach ($routes as $r)');
$parse=strpos($entry,'$body = Http::body(false);');
$auth=strpos($entry,'$tok = Http::bearer();',$dispatch);
$reserve=strpos($entry,'Http::reserveClientRequest($body,$user)',$dispatch);
assertCapacity($dispatch!==false&&$auth!==false&&$parse!==false&&$reserve!==false&&$dispatch<$auth&&$auth<$parse&&$parse<$reserve,'route/auth before body and receipt');
assertCapacity(str_contains($entry,'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS'),'CORS method parity');
assertCapacity(str_contains($routes,"JSON_EXTRACT(CASE WHEN JSON_VALID(data) THEN data ELSE '{}' END,'$.type')"),'dashboard malformed JSON guard');
assertCapacity(str_contains($routes,'count($lineIds)>8) throw $e;'),'bounded visit fallback');
echo "PASS capacity classification, retry bounds and API entry points\n";
