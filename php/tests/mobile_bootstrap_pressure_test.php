<?php
$src=file_get_contents(__DIR__.'/../app/index.php');
$a=strpos($src,'function kh_mobile_bootstrap(');
$b=strpos($src,"\nif(count(\$mobileBootstrapHandlers)",$a);
if($a===false||$b===false)throw new RuntimeException('Missing bootstrap helper');
eval(substr($src,$a,$b-$a));
final class Db{
  static int $calls=0;
  static function isTransientReadError($e){return $e instanceof PDOException;}
  static function all($sql,$args){
    self::$calls++;
    if(str_contains($sql,'FROM user_shifts'))return [['shift_id'=>2,'id'=>2,'from_jdate'=>'1405-09-01','to_jdate'=>'1405-09-15','type'=>'simple']];
    if(str_contains($sql,'FROM substitute_assignments'))return [];
    throw new RuntimeException('unexpected query');
  }
  static function one($sql,$args){self::$calls++;return ['can_view'=>1,'can_create'=>0,'can_edit'=>1,'can_delete'=>0,'can_import'=>0,'can_report'=>1];}
}
function check($ok,$label){if(!$ok)throw new RuntimeException($label);}
$keys=['app_config','app_items','school_access','lines','shift_schedule','checkin_config','profile'];
$handlers=[];$calls=[];
foreach($keys as $key)$handlers[$key]=static function($p,$b,$u)use($key,&$calls){
  check($u['id']===7,'owner scope');
  if($key==='shift_schedule')check($_GET['scope']==='current-month','calendar scope');
  $calls[]=$key;return ['key'=>$key];
};
$_GET=['original'=>'yes'];
$r=kh_mobile_bootstrap($handlers,['id'=>7]);
check(array_keys($r['data'])===$keys&&!isset($r['complete'])&&$_GET===['original'=>'yes'],'legacy unchanged');
$handlers['shift_schedule']=static function(){throw new PDOException('fixture outage');};
$r=kh_mobile_bootstrap($handlers,['id'=>7],true);
check($r['complete']===false&&array_keys($r['data'])===['app_config','app_items','school_access','lines','checkin_config'],'partial required sections');
check((array)$r['unavailable']===['shift_schedule'=>'temporary_unavailable','profile'=>'temporary_unavailable'],'skip more work after transient failure');
check($_GET===['original'=>'yes'],'query restored');
try{kh_mobile_bootstrap($handlers,['id'=>7]);throw new LogicException('Legacy must fail closed');}catch(PDOException $e){}
$handlers['app_items']=static function(){throw new PDOException('permissions unavailable');};
try{kh_mobile_bootstrap($handlers,['id'=>7],true);throw new LogicException('Permission failure must not return partial');}catch(PDOException $e){}
require_once __DIR__.'/../lib/WorkReportReadScope.php';
require_once __DIR__.'/../lib/LeaveSubstituteCoverage.php';
Db::$calls=0;
WorkReportReadScope::run(static function(){
  for($day=1;$day<=30;$day++){
    $date=sprintf('1405-09-%02d',$day);
    $shift=LeaveSubstituteCoverage::ownShift(7,$date);
    check(($shift!==null)===($day<=15),'effective dated permanent assignment');
    check(LeaveSubstituteCoverage::composite(7,$date)===null,'no invented composite');
  }
});
check(Db::$calls===2,'30 days: one own assignment query plus one composite query');
LeaveSubstituteCoverage::ownShift(7,'1405-09-01');
check(Db::$calls===3,'read scope cleared after request');
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
function route($m,$p,$fn){$GLOBALS['accessHandler']=$fn;}
function _ssv_role_is_admin($u){return !empty($u['is_admin']);}
$a=strpos($routes,"route('GET','/api/school-service/access'");
$b=strpos($routes,"\nroute(",$a+1);
eval(substr($routes,$a,$b-$a));
Db::$calls=0;
$r=$GLOBALS['accessHandler']([],[],['role_id'=>7]);
check($r===['allowed'=>true,'can_create'=>false,'can_edit'=>true,'can_delete'=>false,'can_import'=>false,'can_report'=>true]&&Db::$calls===1,'single read-only permission query');
$r=$GLOBALS['accessHandler']([],[],['role_id'=>7,'is_admin'=>1]);
check(!in_array(false,$r,true)&&Db::$calls===1,'admin permission parity, no schema maintenance');
echo "PASS mobile bootstrap: partial and legacy contracts, fail-closed authorization, 30-day scoped queries, read-only permissions\n";
