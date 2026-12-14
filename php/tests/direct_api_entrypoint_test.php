<?php
require_once __DIR__.'/../lib/Http.php';
function check($ok,$label){if(!$ok)throw new RuntimeException($label);}
final class Jwt {
  public static $payload;
  public static function verify($token,$secret){return self::$payload;}
  public static function isAccessPayload($payload){return is_array($payload)&&($payload['t']??'a')==='a';}
}
final class Db {
  public static $row;
  public static $maintenance;
  public static array $calls=[];
  public static $schemaMarker=null;
  public static function run($sql,$args=[]){self::$calls[]=[$sql,$args];}
  public static function one($sql,$args=[]){
    self::$calls[]=[$sql,$args];
    if(str_contains($sql,'app_settings')&&$args===['operational_schema_station_capture_v1'])return self::$schemaMarker;
    return str_contains($sql,'maintenance_mode')?self::$maintenance:self::$row;
  }
}
$_SERVER['HTTP_AUTHORIZATION']='Bearer fixture';
$base=['id'=>7,'role_id'=>5,'role_title'=>'بازرس','is_active'=>1,'allow_android'=>1,'allow_web'=>1,'must_change_pw'=>0,'is_admin'=>0,'__direct_session_uid'=>7,'__direct_session_device'=>'phone','__direct_session_revoked'=>null];
$payload=['sub'=>7,'dt'=>'android','device_id'=>'phone','t'=>'a'];
function attempt($payload,$row,$status,$maintenance=null){
  Jwt::$payload=$payload;Db::$row=$row;Db::$maintenance=$maintenance;Db::$calls=[];
  try{
    $user=Http::directAccessUser('fixture',static function($m,$s){throw new RuntimeException($m,$s);});
    check($status===200,'Expected rejection');
    check(!array_key_exists('__direct_session_uid',$user),'Private session fields stripped');
  }catch(RuntimeException $e){check($e->getCode()===$status,'Unexpected result: '.$e->getMessage());}
}
attempt($payload,$base,200);
check(Db::$calls[0][1]===['android','phone',7]&&str_contains(Db::$calls[0][0],'s.device_id=?'),'Exact device query');
attempt(array_replace($payload,['t'=>'r']),$base,401);check(!Db::$calls,'Refresh rejected before SQL');
attempt(array_replace($payload,['t'=>'sc']),$base,401);check(!Db::$calls,'Scoped token rejected before SQL');
attempt(array_replace($payload,['dt'=>'other']),$base,403);check(!Db::$calls,'Unknown device rejected before SQL');
attempt($payload,null,401);
attempt($payload,array_replace($base,['is_active'=>0]),401);
attempt($payload,array_replace($base,['allow_android'=>0]),403);
attempt($payload,array_replace($base,['__direct_session_uid'=>null]),401);
attempt($payload,array_replace($base,['__direct_session_device'=>'other']),401);
attempt($payload,array_replace($base,['__direct_session_revoked'=>'2026-12-14']),401);
attempt($payload,array_replace($base,['must_change_pw'=>1]),403);
attempt($payload,$base,503,['value'=>'{"enabled":true}']);
$root=__DIR__.'/../app/';
$direct=['station-wizard-api.php','station-capture-report.php','line-station-api-v2.php','station-missing-line-api.php','api/my/sms-quota-v2.php','api/company-request-support.php'];
foreach($direct as $path){
  $s=file_get_contents($root.$path);
  check(str_contains($s,'Http::directAccessUser('),'Direct session guard: '.$path);
  check(str_contains($s,'Db::installApiExceptionHandler(false)'),'Controlled JSON exception handler: '.$path);
}
Db::$calls=[];Db::$schemaMarker=['value'=>'true'];Http::requireStationCaptureSchema();
check(count(Db::$calls)===1,'Station readiness uses one verified marker lookup');
Db::$calls=[];Db::$schemaMarker=null;Http::requireStationCaptureSchema();
check(count(Db::$calls)===6,'Station readiness rolling verification checks all five tables');
foreach(Db::$calls as [$sql,$args])check(str_starts_with($sql,'SELECT '),'Station runtime readiness read-only');
foreach(['station-wizard-api.php','line-station-api-v2.php'] as $path){
  $src=file_get_contents($root.$path);
  check(str_contains($src,'Http::requireStationCaptureSchema()'),'Station schema readiness: '.$path);
  check(!preg_match('/CREATE TABLE|ALTER TABLE|INSERT IGNORE INTO station_sign_types/i',$src),'No request-time station DDL or seed: '.$path);
}
$legacy=file_get_contents($root.'api/admin-attendance-report.php');
check(str_contains($legacy,'Http::directAccessUser('),'Legacy report enforces device session');
check(strpos($legacy,'Http::directAccessUser(')<strpos($legacy,'require_once "$ROOT/lib/routes.php"'),'Legacy report authenticates before route loading');
check(!str_contains($legacy,"aar_error('خطای داخلی: "),'Legacy report must not expose exception details');
$station=file_get_contents($root.'line-station-api-v2.php');
check(!str_contains($station,'catch(Throwable $e){return null;}'),'No unrestricted scope on database failure');
check(str_contains($station,"SELECT id,line_id FROM line_station_locations WHERE id=?"),'Station history target authorization');
check(str_contains($station,'WHERE (s.id=? OR (s.station_code IS NOT NULL'),'History scope applied to both alternatives');
$missing=file_get_contents($root.'station-missing-line-api.php');
check(strpos($missing,"Http::directAccessUser(")<strpos($missing,"INSERT INTO `lines`"),'Authentication before missing line insert');
check(str_contains($missing,"!==\x27POST\x27"),'POST-only missing line creation');
$ht=file_get_contents($root.'.htaccess');
check(str_contains($ht,'RewriteRule ^api/radio-api\\.php$ radio-api-v2.php'),'Radio compatibility alias');
check(str_contains($ht,'RewriteRule ^ index.php [QSA,L]'),'Canonical fallback');
check(!preg_match('~^RewriteRule [^\n]*attendance-report[^\n]*\.php~m',$ht),'Attendance report routed canonically');
echo "PASS direct API access, revocation, token purpose, scope and rewrite compatibility\n";
