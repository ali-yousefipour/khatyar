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
$legacyRadio=file_get_contents(__DIR__.'/../app/radio-api.php');
assertCapacity(is_string($legacyRadio)&&str_contains($legacyRadio,"require __DIR__ . '/radio-api-v2.php';"),'legacy radio entry delegates to canonical API');
foreach(['radio-api-v2.php','radio-admin-api.php'] as $path){
  $s=file_get_contents(__DIR__.'/../app/'.$path);
  assertCapacity(is_string($s)&&strpos($s,'Db::installApiExceptionHandler')!==false,'JSON error handling: '.$path);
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
$dispatch=strpos($entry,'if($resolved!==null){');
$parse=strpos($entry,'$body = Http::body(false);');
$auth=strpos($entry,'$tok = Http::bearer();',$dispatch);
$reserve=strpos($entry,'Http::reserveClientRequest($body,$user)',$dispatch);
assertCapacity($dispatch!==false&&$auth!==false&&$parse!==false&&$reserve!==false&&$dispatch<$auth&&$auth<$parse&&$parse<$reserve,'route/auth before body and receipt');
assertCapacity(str_contains($entry,'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS'),'CORS method parity');
assertCapacity(str_contains($routes,"JSON_EXTRACT(CASE WHEN JSON_VALID(data) THEN data ELSE '{}' END,'$.type')"),'dashboard malformed JSON guard');
assertCapacity(str_contains($routes,'count($lineIds)>8) throw $e;'),'bounded visit fallback');
// Exercise the real authentication dispatch with deterministic DB fixtures.
final class AuthFixtureDb {
  public static array $calls=[];
  public static ?array $row=null;
  public static function one($sql,$params){
    self::$calls[]=[$sql,$params];
    return self::$row;
  }
}
final class AuthFixtureHttp {
  public static function error($message,$code){throw new RuntimeException($message,$code);}
}
$authStart=strpos($entry,'    // Read the user and exact session');
$authEnd=strpos($entry,'    // A compulsory password reset',$authStart);
assertCapacity($authStart!==false&&$authEnd!==false,'auth extraction anchors');
$authCode=str_replace(['Db::one','Http::error'],['AuthFixtureDb::one','AuthFixtureHttp::error'],substr($entry,$authStart,$authEnd-$authStart));
$authRun=static function(array $payload,?array $row,int $status,array $params)use($authCode){
  AuthFixtureDb::$row=$row;AuthFixtureDb::$calls=[];$user=null;
  try{eval($authCode);$actual=200;}catch(RuntimeException $e){$actual=$e->getCode();}
  assertCapacity($actual===$status,'auth status parity');
  assertCapacity(count(AuthFixtureDb::$calls)===($params?1:0),'auth query count');
  if($params){
    [$sql,$args]=AuthFixtureDb::$calls[0];
    assertCapacity($args===$params,'auth parameter order');
    assertCapacity(str_contains($sql,'LEFT JOIN user_sessions s ON s.user_id=u.id AND s.device_type=?'),'session join scope');
    assertCapacity(str_contains($sql,'s.device_id=?')=== (count($params)===3),'exact device predicate');
  }
  if($actual===200)assertCapacity(!array_key_exists('__auth_session_user_id',$user)&&!array_key_exists('__auth_session_device_id',$user)&&!array_key_exists('__auth_session_revoked_at',$user),'private aliases removed');
};
$baseUser=['id'=>7,'is_active'=>1,'allow_web'=>1,'allow_android'=>1,'role_title'=>'بازرس','__auth_session_user_id'=>7,'__auth_session_device_id'=>'phone','__auth_session_revoked_at'=>null];
$payload=['sub'=>7,'dt'=>'android','device_id'=>'phone'];
$authRun($payload,$baseUser,200,['android','phone',7]);
$authRun($payload,null,401,['android','phone',7]);
$authRun($payload,array_replace($baseUser,['is_active'=>0]),401,['android','phone',7]);
$authRun($payload,array_replace($baseUser,['allow_android'=>0]),403,['android','phone',7]);
$authRun($payload,array_replace($baseUser,['__auth_session_user_id'=>null,'__auth_session_device_id'=>null]),401,['android','phone',7]);
$authRun($payload,array_replace($baseUser,['__auth_session_revoked_at'=>'2026-12-14']),401,['android','phone',7]);
$authRun($payload,array_replace($baseUser,['__auth_session_device_id'=>'other']),401,['android','phone',7]);
$authRun(['sub'=>7,'dt'=>'other'],null,403,[]);
$authRun(['sub'=>7,'dt'=>'web'],array_replace($baseUser,['role_title'=>'مدیر کل']),200,['web',7]);
$authRun(['sub'=>7,'dt'=>'web'],$baseUser,401,['web',7]);
echo "PASS capacity classification, retry bounds and API entry points\n";
