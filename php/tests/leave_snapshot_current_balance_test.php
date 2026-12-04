<?php
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$a=strpos($source,'function gregorian_to_jalali(');$b=strpos($source,'function j_to_ts(',$a);eval(str_replace('__DIR__',var_export(dirname(__DIR__).'/lib',true),substr($source,$a,$b-$a)));
$a=strpos($source,'function _req_policy_date(');$b=strpos($source,'function _req_validate_work_policy(',$a);eval(str_replace('__DIR__',var_export(dirname(__DIR__).'/lib',true),substr($source,$a,$b-$a)));
$a=strpos($source,'function _req_snapshot_annual_balance(');$b=strpos($source,'function _req_balance(',$a);eval(substr($source,$a,$b-$a));
function verifyLeave($condition,$name){if(!$condition)throw new RuntimeException($name);echo "PASS $name\n";}
function dayLeave($from,$to=null,$status='approved'){return ['type'=>'annual','unit'=>'daily','from_jdate'=>$from,'to_jdate'=>$to??$from,'balance_status'=>$status];}
function hourLeave($day,$from,$to,$status='approved'){return ['type'=>'annual','unit'=>'hourly','the_date'=>$day,'from_time'=>$from,'to_time'=>$to,'balance_status'=>$status];}
$snapshot=['through_jdate'=>'1405-06-31','yearly_balance_min'=>600,'yearly_used_min'=>300];$today=_req_policy_date('1405-09-13');
$rows=[dayLeave('1405-06-30','1405-07-02'),dayLeave('1405-09-01'),hourLeave('1405-07-01','08:00','08:01'),dayLeave('1405-09-20'),hourLeave('1405-09-10','08:00','09:00','pending')];
$r=_req_snapshot_annual_balance($snapshot,$rows,1200,$today);
verifyLeave($r['accrued_months']===3&&$r['accrued_min']===3600,'full months after snapshot include current month');
verifyLeave($r['used_after_snapshot_min']===1441,'cutoff crossing apportioned and one minute retained');
verifyLeave($r['approved_future_min']===480&&$r['pending_min']===60,'future approval and pending reserved separately');
verifyLeave($r['remaining_min']===2759&&$r['available_min']===2219,'baseline plus accrual minus actual usage and reservations');
$r=_req_snapshot_annual_balance($snapshot,[dayLeave('1405-09-12','1405-09-14')],0,$today);
verifyLeave($r['used_after_snapshot_min']===960&&$r['approved_future_min']===480,'today/future crossing apportioned');
$negative=$snapshot;$negative['yearly_balance_min']=-600;
verifyLeave(_req_snapshot_annual_balance($negative,[],0,$today)['available_min']===-600,'negative imported balance preserved');
verifyLeave(_req_snapshot_annual_balance($snapshot,[dayLeave('1405-06-01')],1200,_req_policy_date('1405-06-31'))['remaining_min']===600,'covered consumption never subtracted twice');
verifyLeave(_req_snapshot_annual_balance($snapshot,[],1200,_req_policy_date('1406-01-01'))['accrued_months']===7,'Jalali year rollover');
verifyLeave(_req_snapshot_annual_balance($snapshot,[],1200,_req_policy_date('1405-06-01'))===null,'future baseline rejected');

verifyLeave(_req_snapshot_annual_balance($snapshot,$rows,1200,$today)['used_current_year_min']===1741,'current year combines baseline and subsequent consumption');
verifyLeave(_req_snapshot_annual_balance($snapshot,[],1200,_req_policy_date('1406-01-01'))['used_current_year_min']===0,'new year usage excludes prior-year imported usage');

// Exercise the actual response builder with real arithmetic and a synthetic DB.
date_default_timezone_set('Asia/Tehran');
class Db {
  static $snapshot,$rows,$query;
  static function one($sql,$args){return self::$snapshot;}
  static function all($sql,$args){self::$query=$sql;if($args!==[7])throw new RuntimeException('wrong account');return self::$rows;}
}
function _ensure_requests_table(){}
function _ensure_personnel_leave_snapshots(){}
function _req_active_work_policy($uid){return ['id'=>9,'config'=>['annual'=>['month_h'=>20,'month_m'=>1]]];}
function _req_policy_balance(...$args){return ['annual_hourly'=>['left_year_min'=>77]];}
$a=strpos($source,'function _req_balance($uid)');$b=strpos($source,'// مانده مرخصی خودِ کاربر',$a);eval(substr($source,$a,$b-$a));
$now=new DateTimeImmutable('today',new DateTimeZone('Asia/Tehran'));
$prev=$now->modify('-40 days');
[$py,$pm,$pd]=gregorian_to_jalali((int)$prev->format('Y'),(int)$prev->format('m'),(int)$prev->format('d'));
[$ny,$nm,$nd]=gregorian_to_jalali((int)$now->format('Y'),(int)$now->format('m'),(int)$now->format('d'));
$cutoff=sprintf('%04d-%02d-%02d',$py,$pm,$pd);
$todayJ=sprintf('%04d-%02d-%02d',$ny,$nm,$nd);
Db::$snapshot=['through_jdate'=>$cutoff,'period_year'=>$py,'period_month'=>$pm,'monthly_used_min'=>0,'monthly_balance_min'=>600,'monthly_allowed_min'=>600,'yearly_used_min'=>300,'yearly_balance_min'=>600,'yearly_allowed_min'=>900];
Db::$rows=[hourLeave($todayJ,'08:00','08:01'),hourLeave($todayJ,'09:00','09:30','pending')];
$api=_req_balance(7);$expected=600+(($ny-$py)*12+$nm-$pm)*1201-1;
verifyLeave($api['annual_current']['remaining_min']===$expected&&$api['annual_current']['available_min']===$expected-30,'API response carries actual balance and reservations');
verifyLeave($api['balance']['annual_hourly']['left_year_min']===77&&$api['annual_current']['monthly_accrual_min']===1201,'policy limits separate from entitlement and precise monthly minutes');
verifyLeave(str_contains(Db::$query,"status IN ('pending','approved')"),'API SQL excludes rejected and cancelled');
Db::$snapshot=null;verifyLeave(_req_balance(7)['annual_current']===null,'API missing snapshot stays null');
