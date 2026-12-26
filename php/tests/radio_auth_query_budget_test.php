<?php
declare(strict_types=1);
require __DIR__.'/../lib/Jwt.php';
function check($ok,$message){if(!$ok)throw new RuntimeException($message);}
class Denied extends RuntimeException{}
function re($message,$status=400){throw new Denied($message,$status);}
function radio_error($message,$status=400){re($message,$status);}
class Http {static $token;static function bearer(){return self::$token;}}
class Db {
  static array $calls=[];
  static bool $active=true,$allowed=true,$session=true,$revoked=false,$password=false;
  static function one($sql,$args=[]){
    self::$calls[]=[$sql,$args];
    check(str_contains($sql,'LEFT JOIN user_sessions'),'single joined authentication read');
    check($args===['android','radio-fixture-device',7],'exact signed user, device and platform');
    return ['id'=>7,'is_active'=>self::$active,'allow_android'=>self::$allowed,'allow_web'=>1,'must_change_pw'=>self::$password,
      'role_title'=>'بازرس','level'=>6,'first_name'=>'Test','last_name'=>'User','username'=>'fixture',
      '__radio_session_uid'=>self::$session?7:null,'__radio_session_device'=>'radio-fixture-device','__radio_session_revoked'=>self::$revoked?'2026-01-01':null];
  }
}
$CONFIG=['jwt_secret'=>'radio-fixture-test-secret-not-production'];
$legacy=file_get_contents(__DIR__.'/../app/radio-api.php');
check(is_string($legacy)&&str_contains($legacy,"require __DIR__ . '/radio-api-v2.php';"),'legacy entry delegates to canonical radio API');
$file='radio-api-v2.php';$fn='au';
$srcPath=__DIR__.'/../app/'.$file;
$src=is_file($srcPath)?file_get_contents($srcPath):false;
check(is_string($src),'canonical auth source missing');
$start=strpos($src,'function '.$fn.'(){');$end=$start===false?false:strpos($src,"\n}",$start);
check($start!==false&&$end!==false,'canonical auth function missing');eval(substr($src,$start,$end+2-$start));
  $claims=['sub'=>7,'dt'=>'android','device_id'=>'radio-fixture-device'];
  foreach(['r','media','sc'] as $purpose){
    Db::$calls=[];Http::$token=Jwt::sign($claims+['t'=>$purpose],$CONFIG['jwt_secret'],60);
    try{$fn();throw new LogicException('invalid purpose accepted');}catch(Denied $e){check($e->getCode()===401&&Db::$calls===[],'wrong-purpose token rejected before SQL');}
  }
  Http::$token=Jwt::sign($claims+['t'=>'a'],$CONFIG['jwt_secret'],60);
  foreach(['active'=>401,'allowed'=>403,'session'=>401,'revoked'=>401,'password'=>403] as $field=>$status){
    $old=Db::${$field};Db::${$field}=!$old;Db::$calls=[];
    try{$fn();throw new LogicException('denial missed: '.$field);}catch(Denied $e){check($e->getCode()===$status&&count(Db::$calls)===1,'correct denial and query budget: '.$field);}
    finally{Db::${$field}=$old;}
  }
  Db::$calls=[];$u=$fn();check($u['id']===7&&count(Db::$calls)===1,'valid session uses one read');
  check(!isset($u['__radio_session_uid'],$u['__radio_session_device'],$u['__radio_session_revoked']),'session aliases removed');
echo "PASS radio authentication: one query per valid/denied session, signed device scope, revoked session and token purpose\n";
