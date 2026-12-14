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

$hireRows=[dayLeave('1405-07-01'),hourLeave('1405-08-15','08:00','08:01'),dayLeave('1405-09-01'),dayLeave('1405-09-20'),hourLeave('1405-09-10','08:00','09:00','pending')];
$hire=_req_snapshot_annual_balance($snapshot,$hireRows,1200,$today,'1405-08-15');
verifyLeave($hire['accrued_months']===2&&$hire['accrued_min']===2400,'monthly credits begin in the employment start month after the baseline');
verifyLeave($hire['base_balance_min']===0&&$hire['used_after_snapshot_min']===481,'pre-employment imported balance and requests are excluded');
verifyLeave($hire['remaining_min']===1919&&$hire['available_min']===1379&&$hire['used_current_year_min']===481,'current remaining includes only actual post-hire usage through today');
verifyLeave($hire['employment_start_date']==='1405-08-15'&&$hire['service_months']===2,'current calculation reports canonical start date and service months');
$futureHire=_req_snapshot_annual_balance($snapshot,[],1200,$today,'1405-10-01');
verifyLeave($futureHire['base_balance_min']===0&&$futureHire['accrued_months']===0&&$futureHire['status']==='not_started','future employment earns no leave before starting');
$missingHire=_req_snapshot_annual_balance($snapshot,[],1200,$today,'');
verifyLeave($missingHire['base_balance_min']===600&&$missingHire['accrued_min']===0&&$missingHire['status']==='missing_employment_start','missing employment date preserves verified baseline and blocks guessed accrual');
$ended=_req_snapshot_annual_balance($snapshot,[dayLeave('1405-09-01')],1200,$today,'1405-05-01','1405-08-15');
verifyLeave($ended['accrued_months']===2&&$ended['used_after_snapshot_min']===0,'employment end caps credits and post-employment requests');

// Exercise the actual response builder with real arithmetic and a synthetic DB.
date_default_timezone_set('Asia/Tehran');
class Db {
  static $snapshot,$rows,$query,$userQuery,$profiles=[],$snapshots=[],$reportRows=[];
  static function one($sql,$args){if(str_contains($sql,'FROM users')){self::$userQuery=$sql;return ['employment_start_date'=>'1404-01-01'];}return self::$snapshot;}
  static function all($sql,$args){self::$query=$sql;if(str_contains($sql,'FROM users u LEFT JOIN work_policies'))return self::$profiles;if(str_contains($sql,'FROM personnel_leave_snapshots WHERE user_id'))return self::$snapshots;if(str_contains($sql,'FROM requests WHERE user_id IN('))return self::$reportRows;if($args!==[7])throw new RuntimeException('wrong account');return self::$rows;}
}
function _ensure_requests_table(){}
function _ensure_personnel_leave_snapshots(){}
function _ensure_work_policies(){}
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
verifyLeave(str_contains(Db::$userQuery,'seniority_start')&&$api['annual_current']['employment_start_date']==='1404-01-01','personal leave balance uses the canonical employment start date');
verifyLeave(str_contains(Db::$query,"status IN ('pending','approved')"),'API SQL excludes rejected and cancelled');
Db::$profiles=[['id'=>7,'employment_start_date'=>'1404-01-01','leave_policy_id'=>9,'leave_policy_config'=>['annual'=>['month_h'=>20,'month_m'=>1]]]];
Db::$snapshots=[['id'=>3,'user_id'=>7,'period_year'=>$py,'period_month'=>$pm,'through_jdate'=>$cutoff,'yearly_balance_min'=>600,'yearly_used_min'=>300]];Db::$reportRows=[];
$reportRows=_personnel_leave_report_current_balances([['snapshot_id'=>9,'user_id'=>7,'yearly_balance_min'=>111]]);$report=$reportRows[0];
verifyLeave($report['current_annual_status']==='ready'&&$report['current_annual_as_of']===$todayJ,'leave report emits an as-of-today calculation from the latest linked snapshot');
verifyLeave($report['current_annual_remaining_min']===$expected+1&&$report['current_annual_used_min']===300,'leave report uses employment-aware current usage and remaining totals');
Db::$profiles=[['id'=>7,'employment_start_date'=>'','leave_policy_id'=>9,'leave_policy_config'=>['annual'=>['month_h'=>20,'month_m'=>1]]]];
$report=_personnel_leave_report_current_balances([['snapshot_id'=>9,'user_id'=>7]])[0];
verifyLeave($report['current_annual_status']==='missing_employment_start'&&$report['current_annual_accrued_min']===0,'leave report surfaces missing employment start and avoids guessed credits');
Db::$profiles=[['id'=>7,'employment_start_date'=>'1404-01-01','leave_policy_id'=>9,'leave_policy_config'=>['annual'=>['month_h'=>20,'month_m'=>1]]]];Db::$snapshots[]=['id'=>4,'user_id'=>7,'through_jdate'=>$cutoff,'period_year'=>$py,'period_month'=>$pm,'yearly_balance_min'=>700,'yearly_used_min'=>200];
$report=_personnel_leave_report_current_balances([['snapshot_id'=>9,'user_id'=>7]])[0];
verifyLeave($report['current_annual_status']==='ambiguous_current_snapshot','report refuses to choose between duplicate current period snapshots');
$panel=file_get_contents(__DIR__.'/../tools/panel_source.jsx');
foreach(['مصرف سال جاری تا امروز','ماندهٔ جاری تا','current_annual_employment_start_date','درخواست‌های استحقاقی اثرگذار بر ماندهٔ جاری'] as $label)verifyLeave(str_contains($panel,$label),'leave report UI exposes '.$label);
$reportStart=strpos($source,"route('GET', '/api/admin/personnel-leave-report'");$reportEnd=strpos('// مانده مرخصی/ماموریت/اضافه‌کار', $reportStart);$reportRoute=substr($source,$reportStart,$reportEnd-$reportStart);
verifyLeave(str_contains($reportRoute,'ShiftCalc::jMonthDays($requestYear,$requestMonth)')&&substr_count($reportRoute,'$requestThrough')>=4,'leave request details and current reservations stop at current Jalali month end');
verifyLeave(str_contains($panel,'درخواست‌های ثبت‌شده تا پایان ماه جاری')&&str_contains($panel,'درخواست‌های استحقاقی اثرگذار بر ماندهٔ جاری تا پایان ماه جاری'),'leave request detail labels identify current month end');
Db::$snapshot=null;verifyLeave(_req_balance(7)['annual_current']===null,'API missing snapshot stays null');
