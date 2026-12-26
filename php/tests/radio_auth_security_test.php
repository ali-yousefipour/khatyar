<?php
declare(strict_types=1);
require __DIR__.'/../lib/Jwt.php';
function check($ok,$message){if(!$ok)throw new RuntimeException($message);}
class Denied extends RuntimeException{}
function e($m,$s=400){throw new Denied($m,$s);}
function radio_error($m,$s=400){e($m,$s);}
function re($m,$s=400){e($m,$s);}
class Http{static $token;static function bearer(){return self::$token;}}
class Db{static $count=0;static $revoked=false;static $allowed=true;static $password=false;static function one($sql,$args){self::$count++;if(str_contains($sql,'LEFT JOIN user_sessions')){check($args===['web','device-test',1],'exact joined signed device');return ['id'=>1,'is_active'=>1,'allow_web'=>self::$allowed,'allow_android'=>1,'must_change_pw'=>self::$password,'first_name'=>'Test','role_title'=>'admin','__radio_session_uid'=>1,'__radio_session_device'=>'device-test','__radio_session_revoked'=>self::$revoked?'2026-01-01':null];}if(str_contains($sql,'user_sessions')){check(count($args)===3&&$args[2]==='device-test','exact signed device');return ['device_id'=>$args[2],'revoked_at'=>self::$revoked?'2026-01-01':null];}return ['id'=>1,'is_active'=>1,'allow_web'=>self::$allowed,'allow_android'=>1,'must_change_pw'=>self::$password,'first_name'=>'Test','role_title'=>'admin'];}}
$CONFIG=['jwt_secret'=>'synthetic-test-secret-not-production'];
$legacy=file_get_contents(__DIR__.'/../app/radio-api.php');
check(is_string($legacy)&&str_contains($legacy,"require __DIR__ . '/radio-api-v2.php';"),'legacy radio entry delegates to canonical API');
foreach(['radio-admin-api.php'=>'load_user','radio-api-v2.php'=>'au'] as $file=>$fn){
 $path=__DIR__.'/../app/'.$file;
 $src=is_file($path)?file_get_contents($path):false;
 check(is_string($src),'auth source file missing: '.$file);
 $start=strpos($src,'function '.$fn.'(){');
 check($start!==false,'auth function missing: '.$file.'::'.$fn);
 $end=strpos($src,"\n}",$start);
 check($end!==false,'auth function terminator missing: '.$file.'::'.$fn);
 eval(substr($src,$start,$end-$start+2));
 $claims=['sub'=>1,'dt'=>'web','device_id'=>'device-test','web_idle'=>Jwt::webIdleStart(1,'device-test',$CONFIG['jwt_secret'])];foreach(['r','media','sc'] as $kind){Db::$count=0;Http::$token=Jwt::sign($claims+['t'=>$kind],$CONFIG['jwt_secret'],60);try{$fn();throw new RuntimeException('non-access token accepted');}catch(Denied $e){check($e->getCode()===401&&Db::$count===0,'reject token purpose before DB');}}
 Http::$token=Jwt::sign($claims+['t'=>'a'],$CONFIG['jwt_secret'],60);Db::$revoked=true;try{$fn();throw new RuntimeException('revoked session accepted');}catch(Denied $e){check($e->getCode()===401,'revoked session rejected');}Db::$revoked=false;Db::$allowed=false;try{$fn();throw new RuntimeException('disabled device accepted');}catch(Denied $e){check($e->getCode()===403,'disabled device rejected');}Db::$allowed=true;Db::$password=true;try{$fn();throw new RuntimeException('password reset bypass');}catch(Denied $e){check($e->getCode()===403,'password policy');}Db::$password=false;check($fn()['id']===1,'valid access accepted');
}
check(Jwt::verify([], $CONFIG['jwt_secret'])===null,'nonstring');check(Jwt::verify(str_repeat('a',8193),$CONFIG['jwt_secret'])===null,'oversized');
echo "PASS radio token purpose, device revocation, password policy and malformed JWT\n";
