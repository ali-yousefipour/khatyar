<?php
declare(strict_types=1);
const ADMIN=3;
class Http { static function error($message,$status){throw new RuntimeException($message,$status);} }
class Db {
  static $active=false;
  static function one($sql,$args){
    if(!str_contains($sql,'WHERE id=? AND is_active=1')||$args!==[7])throw new RuntimeException('unscoped report lookup');
    return self::$active?['id'=>7]:null;
  }
}
function route($method,$path,$callback,...$unused){$GLOBALS['handler']=$callback;}
function attendance_report_owned_by_entry_date(...$args){$GLOBALS['report_calls']++;return ['days'=>[['fixture'=>true]]];}
$_GET=['user_id'=>7,'from'=>'1405-06-01','to'=>'1405-06-31'];$GLOBALS['report_calls']=0;
$canonical=file_get_contents(__DIR__.'/../app/index.php');
$legacyRegistry=file_get_contents(__DIR__.'/../lib/routes.php');
$registration="route('GET', '/api/admin/attendance-report',";
if(substr_count($canonical,$registration)!==1||str_contains($legacyRegistry,$registration))throw new RuntimeException('attendance report must have exactly one canonical route');
foreach(['app/index.php'] as $path){
  $s=file_get_contents(__DIR__.'/../'.$path);$a=strpos($s,"route('GET', '/api/admin/attendance-report',");$b=strpos($s,"\nroute(",$a+1);
  $handler=substr($s,$a,$b-$a);
  // Isolate route dispatch from filesystem loading; preserve the actual guard and callback.
  $handler=preg_replace('/^  require_once .*;\R/m','',$handler);
  eval($handler);Db::$active=false;$before=$GLOBALS['report_calls'];
  try{($GLOBALS['handler'])([],[],[]);throw new RuntimeException('inactive account reached report');}
  catch(RuntimeException $e){if($e->getCode()!==404)throw $e;}
  if($before!==$GLOBALS['report_calls'])throw new RuntimeException('inactive account reached frozen/live report');
  Db::$active=true;if(!($GLOBALS['handler'])([],[],[])['days'])throw new RuntimeException('active report unavailable');
}
$root=dirname(__DIR__);
$legacyAttendance=file_get_contents($root.'/app/api/admin-attendance-report.php');
$guard=strpos($legacyAttendance,"if(!Db::one('SELECT id FROM users WHERE id=? AND is_active=1',");
if($guard===false||$guard>strpos($legacyAttendance,'$report = _frozen_attendance_report('))throw new RuntimeException('standalone legacy attendance snapshot bypass');
foreach(['app/api/personnel-vehicle-assets.php'=>'pva','app/api/personnel-vehicle-assets-safe.php'=>'pvas'] as $path=>$prefix){
  $s=file_get_contents($root.'/'.$path);
  if(substr_count($s,'JOIN users u ON u.id=a.user_id AND u.is_active=1')!==2)throw new RuntimeException('vehicle list/export inactive subject: '.$path);
  if(!str_contains($s,'JOIN users owner ON owner.id=a.user_id AND owner.is_active=1'))throw new RuntimeException('vehicle detail bypass: '.$path);
}
$s=file_get_contents($root.'/lib/UserFullReport.php');
if(!str_contains($s,"\$conditions=['u.is_active=1'];\$params=[];"))throw new RuntimeException('user preview/export must always scope active subjects');
$s=file_get_contents($root.'/app/api/admin-users-export-fast.php');
if(!str_contains($s,'WHERE u.is_active=1 ORDER BY u.id'))throw new RuntimeException('legacy export bypass');
$s=file_get_contents($root.'/lib/routes.php');
if(!str_contains($s,"return _work_only_active_users(\$v['rows']);"))throw new RuntimeException('reuse cache can expose disabled account');
if(!str_contains($s,'AND (s.user_id IS NULL OR u.is_active=1)'))throw new RuntimeException('leave report inactive subject');
$joins=['presence_checks pc JOIN users us ON us.id=pc.user_id','requests r JOIN users us ON us.id=r.user_id','mission_daily_progress m JOIN users us ON us.id=m.user_id','mission_visit_sessions v JOIN users us ON us.id=v.user_id','mission_score_daily s JOIN users us ON us.id=s.user_id','mission_score_adjustments a JOIN users us ON us.id=a.user_id','mission_badges mb JOIN users us ON us.id=mb.user_id'];
foreach($joins as $join){
  if(!str_contains($s,$join.' AND us.is_active=1'))throw new RuntimeException('staff report missing active scope: '.$join);
  if(substr_count($s,$join)!==substr_count($s,$join.' AND us.is_active=1'))throw new RuntimeException('staff report bypass: '.$join);
}
$payroll=file_get_contents($root.'/lib/Payroll.php');
if(substr_count($payroll,'(r.user_id IS NULL OR EXISTS (SELECT 1 FROM users report_user WHERE report_user.id=r.user_id AND report_user.is_active=1))')!==2)throw new RuntimeException('payroll count/list/detail must share active scope without guessing unlinked identity');
$ui=file_get_contents($root.'/app/assets/users-full-report-config.js');
if(str_contains($ui,"active.value='all'")||str_contains($ui,"['0','فقط غیرفعال']"))throw new RuntimeException('report UI restores inactive users');
echo "PASS inactive report subjects: direct/frozen attendance guard, active access, vehicle list/detail/export, user exports, cached work and leave scope\n";
