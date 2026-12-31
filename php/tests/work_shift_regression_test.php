<?php
date_default_timezone_set('Asia/Tehran');
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function gregorian_to_jalali(');
$end=strpos($source,'function j_to_ts(',$start);
eval(substr($source,$start,$end-$start));
require_once (getenv('SHIFT_CALC_SOURCE')?:__DIR__.'/../lib/ShiftCalc.php');
function same($label,$expected,$actual){
  if($actual!==$expected)throw new RuntimeException($label.': '.json_encode($actual));
  echo "PASS $label\n";
}
$date='1405-07-25';
[$year,$month,$day]=jalali_to_gregorian(1405,7,25);
$base=sprintf('%04d-%02d-%02d ',$year,$month,$day);
$shift=['type'=>'advanced','daily_ot_cap'=>120,'night_calc'=>1];
$segments=[['s'=>'09:00','e'=>'17:00']];
$sessions=[['in'=>strtotime($base.'10:00'),'out'=>strtotime($base.'18:00')]];
$unassigned=ShiftCalc::dayWork(null,$date,null,$sessions,false);
same('unassigned calculation cannot create overtime',0,$unassigned['overtime']);
same('unassigned calculation has no expected duty',0,$unassigned['expected']);
same('unassigned calculation retains actual presence',480,$unassigned['worked']);
foreach([['ot_end'=>60],['ot_end'=>60,'ot_begin'=>0],['ot_end'=>60,'ot_begin'=>null]] as $config){
  $result=ShiftCalc::dayWork($shift,$date,['segments'=>$segments,'day_config'=>$config+['duty_min'=>480]],$sessions,false);
  same('end window independent of begin configuration',60,$result['overtime']);
}
$result=ShiftCalc::dayWork($shift,$date,['segments'=>$segments,'day_config'=>['ot_begin'=>60,'duty_min'=>480]],[['in'=>strtotime($base.'08:00'),'out'=>strtotime($base.'16:00')]],false);
same('begin-only window',60,$result['overtime']);
$result=ShiftCalc::dayWork($shift+['unused'=>0],$date,['segments'=>$segments,'day_config'=>['ot_end'=>60,'daily_ot'=>20,'duty_min'=>480]],$sessions,false);
same('configured daily cap still applies',20,$result['overtime']);
$result=ShiftCalc::dayWork($shift,$date,['segments'=>$segments,'day_config'=>['duty_min'=>480]],$sessions,false);
same('no windows retains base calculation',0,$result['overtime']);
$result=ShiftCalc::dayWork($shift,$date,['segments'=>[['s'=>'09:00','e'=>'12:00'],['s'=>'13:00','e'=>'17:00']],'day_config'=>['ot_begin'=>120,'ot_end'=>120,'duty_min'=>420]],[['in'=>strtotime($base.'12:15'),'out'=>strtotime($base.'12:45')]],false);
same('overlapping begin/end windows count actual time once',30,$result['overtime']);
$dayRow=['segments'=>[],'day_config'=>['type'=>'floating','traffic_start'=>'09:00','traffic_end'=>'17:00']];
same('floating calendar rejects outside traffic',false,ShiftCalc::checkThreshold($shift,$date,$dayRow,strtotime($base.'20:00'),'in')['ok']);
same('floating calendar accepts inside traffic',true,ShiftCalc::checkThreshold($shift,$date,$dayRow,strtotime($base.'10:00'),'in')['ok']);
$dayRow['day_config']['traffic_start']='22:00';$dayRow['day_config']['traffic_end']='06:00';
same('overnight traffic accepts after midnight',true,ShiftCalc::checkThreshold($shift,$date,$dayRow,strtotime($base.'02:00'),'out')['ok']);
same('overnight traffic rejects daytime',false,ShiftCalc::checkThreshold($shift,$date,$dayRow,strtotime($base.'10:00'),'in')['ok']);
same('unrestricted floating stays unrestricted',true,ShiftCalc::checkThreshold(['type'=>'floating'],$date,null,strtotime($base.'20:00'),'in')['ok']);
// Automatic Friday work must include the entire valid attendance interval, not 8h.
foreach ([['1405-07-10','09:00','21:00',720],['1405-07-17','10:00','21:00',660]] as $case) {
  [$jy,$jm,$jd]=array_map('intval',explode('-',$case[0]));
  [$gy,$gm,$gd]=jalali_to_gregorian($jy,$jm,$jd);
  $datePrefix=sprintf('%04d-%02d-%02d ',$gy,$gm,$gd);
  $friday=ShiftCalc::dayWork(['type'=>'auto','auto_expected_min'=>453,'auto_ot_cap_min'=>27],$case[0],null,
    [['in'=>strtotime($datePrefix.$case[1]),'out'=>strtotime($datePrefix.$case[2])]],false);
  same('automatic Friday full worked '.$case[0],$case[3],$friday['friday_work']);
  same('automatic Friday full overtime '.$case[0],$case[3],$friday['friday_overtime']);
  same('automatic Friday total overtime '.$case[0],$case[3],$friday['total_overtime']);
  same('automatic Friday no duty '.$case[0],0,$friday['expected']);
}
class Db {
  static $substitute=true;
  static $explicit=null;
  static $byUser=[];
  static $dayRow=null;
  static $auto=['from_jdate'=>'1404-01-01','to_jdate'=>'1404-01-31'];
  static $attendance=[];
  static $activityLogs=[];
  static $approvedRequests=[];
  static $failApprovedRequests=false;
  static $liveStaff=[];
  static $liveAttendance=[];
  static $batchRequestReads=0;
  static function all($query,$params=[]){
    if(str_contains($query,'FROM users u LEFT JOIN roles r ON r.id=u.role_id'))return self::$liveStaff;
    if(str_contains($query,'FROM staff_attendance a')&&str_contains($query,'line_description'))return self::$liveAttendance;
    if(str_contains($query,'FROM requests')&&str_contains($query,'user_id IN (')){
      self::$batchRequestReads++;
      $ids=array_slice($params,0,-8);
      $types=str_contains($query,"'unpaid','mission'")?['annual','sick','unpaid','mission']:['annual','sick','unpaid'];
      return array_values(array_filter(self::$approvedRequests,static fn($r)=>
        in_array((int)($r['user_id']??0),$ids,true)&&($r['status']??'')==='approved'
        &&in_array($r['type']??'',$types,true)));
    }
    // Model the legacy dashboard's SQL string comparisons: a slash date
    // compares after an otherwise equal hyphen date.
    if(str_contains($query,'SELECT DISTINCT user_id FROM requests')){
      return array_values(array_filter(self::$approvedRequests,static fn($r)=>
        ($r['status']??'')==='approved'&&in_array($r['type']??'',['annual','sick','mission'],true)
        &&strcmp($r['from_jdate']??$r['the_date']??'',$params[0])<=0
        &&strcmp($r['to_jdate']??$r['the_date']??$r['from_jdate']??'',$params[1])>=0));
    }
    if(str_contains($query,'SELECT DISTINCT user_id,from_jdate')){
      return array_values(array_filter(self::$approvedRequests,static fn($r)=>
        ($r['status']??'')==='approved'&&in_array($r['type']??'',['annual','sick','unpaid'],true)
        &&strcmp(str_replace('/','-',$r['the_date']??$r['from_jdate']??''),$params[0])<=0
        &&strcmp(str_replace('/','-',$r['to_jdate']??$r['the_date']??$r['from_jdate']??''),$params[1])>=0));
    }
    if(str_contains($query,'FROM staff_attendance')){
      $batch=str_contains($query,'check_in>=? AND check_in<?');
      if($batch)[, $start,$end]=$params;else [, $end,$start]=$params;
      return array_values(array_filter(self::$attendance,static fn($row)=>
        $row['check_in']<$end && ($batch||str_contains($query,'check_in >= ?')
          ? $row['check_in']>=$start : $row['check_out']>$start)));
    }
    if(str_contains($query,'FROM user_shifts us JOIN users uu'))return [['user_id'=>1,'shift_id'=>4,'name'=>'Fixture','role'=>'Fixture']];
    if(str_contains($query,'JOIN requests rq ON rq.id=sa.request_id'))return [];
    if(str_contains($query,'FROM shift_days'))return self::$dayRow&&isset(self::$dayRow['jdate'])?[self::$dayRow]:[];
    if(str_contains($query,'FROM requests')){
      if(self::$failApprovedRequests)throw new RuntimeException('fixture approved request read failure');
      return array_values(array_filter(self::$approvedRequests,static function($request)use($query,$params){
        if((int)($request['user_id']??0)!==(int)($params[0]??0)||($request['status']??'')!=='approved')return false;
        return str_contains($query,"type='mission'")?($request['type']??'')==='mission':in_array($request['type']??'',['annual','sick','unpaid'],true);
      }));
    }
    if(str_contains($query,'FROM user_activity')||str_contains($query,'FROM internet_work_waivers'))return [];
    if(isset(self::$byUser[$params[0]??0]))return self::$byUser[$params[0]];
    return self::$explicit?[self::$explicit]:[];
  }
  static function run($query,$params=[]){if(str_contains($query,'INSERT INTO activity_logs'))self::$activityLogs[]=$params;}
  static function one($query,$params=[]){
    if(str_contains($query,'FROM shift_days'))return self::$dayRow;
    if(str_contains($query,'FROM users WHERE id=? AND is_active=1'))return ['id'=>1,'name'=>'Fixture','pcode'=>1,'device_model'=>null,'work_policy_id'=>null];
    if(str_contains($query,'substitute_assignments'))return self::$substitute?['absent_user_id'=>2,'request_id'=>3]:null;
    if(str_contains($query,'shift_id=0'))return self::$auto;
    return null;
  }
}
function _auto_shift_for_user($userId){return array_merge(['type'=>'auto','title'=>'automatic','id'=>0,'_settings_configured'=>true,'auto_shift_enabled'=>1,'checkin_any_time'=>1,'allowed_checkin_from'=>null,'allowed_checkin_to'=>null],$GLOBALS['autoGate']??[]);}
require_once __DIR__.'/../lib/IranCalendar.php';
require_once __DIR__.'/../lib/WorkReportReadScope.php';
$smartStart=strpos($source,'function _is_smart_substitute_shift(');
$smartEnd=strpos($source,"route('GET', '/api/admin/shifts'",$smartStart);
eval(substr($source,$smartStart,$smartEnd-$smartStart));
$start=strpos($source,'function _active_user_shift_assignment(');
$end=strpos($source,'function _shift_day_row(',$start);
eval(substr($source,$start,$end-$start));
same('substitute cannot inherit expired automatic shift',null,_active_user_shift_assignment(1,$date));
Db::$auto=['from_jdate'=>'1405-08-01','to_jdate'=>null];
same('substitute cannot inherit future automatic shift',null,_active_user_shift_assignment(1,$date));
Db::$auto=['from_jdate'=>$date,'to_jdate'=>$date];
same('substitute inherits inclusive effective date',true,(bool)_active_user_shift_assignment(1,$date)['is_substitute_shift']);
Db::$byUser=[2=>[['id'=>17,'shift_id'=>17,'type'=>'advanced','title'=>'شیفت درخواست‌کننده','from_jdate'=>$date,'to_jdate'=>$date]],1=>[['id'=>23,'shift_id'=>23,'type'=>'rotating','title'=>'شیفت اصلی جایگزین','from_jdate'=>null,'to_jdate'=>null]]];
same('substitute uses requesters effective shift',17,_active_user_shift_assignment(1,$date)['shift_id']);
same('inherited shift retains absent user identity',2,_active_user_shift_assignment(1,$date)['absent_user_id']);
Db::$substitute=false;
same('outside active replacement own shift remains',23,_active_user_shift_assignment(1,$date)['shift_id']);
Db::$byUser=[];
Db::$substitute=false;Db::$auto=null;
same('no assignment means no automatic shift',null,_active_user_shift_assignment(1,$date));
Db::$auto=['from_jdate'=>'1404-01-01','to_jdate'=>'1404-01-31'];
same('own expired automatic shift is inactive',null,_active_user_shift_assignment(1,$date));
Db::$auto=['from_jdate'=>null,'to_jdate'=>null];
same('explicit indefinite automatic shift is active','auto',_active_user_shift_assignment(1,$date)['type']);
Db::$byUser=[1=>[['id'=>77,'shift_id'=>77,'type'=>'advanced','title'=>'smart','advanced'=>'{"smart_substitute":true}']]];
$smart=_active_user_shift_assignment(1,$date);
same('smart fallback retains automatic calculation','auto',$smart['type']);
same('smart fallback preserves assignment identity',77,$smart['assignment_shift_id']);
Db::$substitute=true;Db::$byUser[2]=[['id'=>17,'shift_id'=>17,'type'=>'advanced','title'=>'cover']];
same('approved cover overrides smart baseline',17,_active_user_shift_assignment(1,$date)['shift_id']);
Db::$substitute=false;Db::$byUser=[];
class Http {static function error($message,$status){throw new RuntimeException($message,$status);}}
function _shift_day_row($shiftId,$date){return Db::$dayRow;}
require_once __DIR__.'/../lib/AttendanceGate.php';
$logStart=strpos($source,'function _attendance_gate_audit(');
$logEnd=strpos($source,'/** Legacy attendance wrapper',$logStart);
eval(substr($source,$logStart,$logEnd-$logStart));
function _attendance_calendar_traffic_result($userId,$date,$timestamp,$kind,$entryTs=null): array {
  $decision=AttendanceGate::decide((int)$userId,(string)$date,(int)$timestamp,(string)$kind,
    $entryTs===null?null:(int)$entryTs,
    static fn($jdate)=>IranCalendar::day($jdate),
    static fn($uid,$jdate)=>_active_user_shift_assignment($uid,$jdate),
    static fn($shiftId,$jdate)=>_shift_day_row($shiftId,$jdate),
    static function($uid,$jdate,$assignedShift){
      if(is_array($assignedShift)&&($assignedShift['type']??'')==='auto')return $assignedShift;
      $auto=_auto_shift_for_user((int)$uid);
      return !empty($auto['_settings_configured'])?$auto:null;
    });
  _attendance_gate_audit((int)$userId,(string)$date,(string)$kind,$decision);
  return ['ok'=>$decision['allowed'],'allowed'=>$decision['allowed'],
    'reason'=>$decision['message']??$decision['reason'],'reason_code'=>$decision['reason_code']??$decision['reason'],
    'message'=>$decision['message']??null,'source'=>$decision['source']??null,
    'shift_id'=>$decision['shift_id']??null,'matched_entry'=>$decision['matched_entry']??false];
}
function _attendance_checkin_traffic($userId,$eventAt,bool $asException=false){
  $timestamp=strtotime($eventAt);
  [$year,$month,$day]=gregorian_to_jalali((int)date('Y',$timestamp),(int)date('n',$timestamp),(int)date('j',$timestamp));
  $date=sprintf('%04d-%02d-%02d',$year,$month,$day);
  $result=_attendance_calendar_traffic_result($userId,$date,$timestamp,'in');
  if(!empty($result['ok']))return;
  foreach([-1,1] as $offset){
    $adjacent=_attendance_calendar_traffic_result($userId,ShiftCalc::jdateAddDays($date,$offset),$timestamp,'in');
    if(!empty($adjacent['ok'])&&!empty($adjacent['matched_entry']))return;
  }
  $message=$result['message']??$result['reason'];
  if($asException)throw new RuntimeException($message,422);
  Http::error($message,422);
}
function _attendance_checkout_traffic($userId,$eventAt,$checkIn,bool $asException=false){
  $timestamp=strtotime($eventAt);$entryTs=strtotime($checkIn);
  [$year,$month,$day]=gregorian_to_jalali((int)date('Y',$entryTs),(int)date('n',$entryTs),(int)date('j',$entryTs));
  $date=sprintf('%04d-%02d-%02d',$year,$month,$day);
  $result=_attendance_calendar_traffic_result($userId,$date,$timestamp,'out',$entryTs);
  if(empty($result['matched_entry'])){
    foreach([-1,1] as $offset){
      $adjacent=_attendance_calendar_traffic_result($userId,ShiftCalc::jdateAddDays($date,$offset),$timestamp,'out',$entryTs);
      if(!empty($adjacent['matched_entry'])){$result=$adjacent;break;}
    }
  }
  if(empty($result['ok'])){
    $message=$result['message']??$result['reason'];
    if($asException)throw new RuntimeException($message,422);
    Http::error($message,422);
  }
}
same('production attendance wrapper delegates to canonical policy',true,str_contains($source,'AttendanceGate::decide('));
Db::$explicit=null;Db::$auto=null;Db::$activityLogs=[];
$GLOBALS['autoGate']=['_settings_configured'=>false,'auto_shift_enabled'=>0,'checkin_any_time'=>0,'allowed_checkin_from'=>null,'allowed_checkin_to'=>null];
$auditDecision=_attendance_calendar_traffic_result(1,$date,strtotime($base.'10:00:00'),'in');
same('no-shift gate permits unrestricted check-in',true,$auditDecision['allowed']);
same('no-shift gate reason retained','no_assigned_shift',$auditDecision['reason_code']);
same('no-shift gate decision persisted to audit log',1,count(Db::$activityLogs));
same('audit log event name','attendance_gate_decision',Db::$activityLogs[0][1]);
$auditMeta=json_decode(Db::$activityLogs[0][2],true);
same('audit log stores canonical reason','no_assigned_shift_unrestricted',$auditMeta['reason']);
same('audit log stores canonical reason code','no_assigned_shift',$auditMeta['reason_code']);
$GLOBALS['autoGate']=['auto_shift_enabled'=>1,'checkin_any_time'=>0,'allowed_checkin_from'=>'08:00','allowed_checkin_to'=>'09:00'];
Db::$explicit=['id'=>44,'shift_id'=>44,'type'=>'simple','weekly'=>json_encode([(string)ShiftCalc::jweekday($date)=>[['s'=>'08:00','e'=>'16:00','es'=>'07:30','ls'=>'08:30','ee'=>'15:30','le'=>'16:30']]])];
same('simple assigned day applies configured entry window',null,_attendance_checkin_traffic(1,$base.'08:00:00'));
rejectsTraffic('simple assigned day rejects outside configured entry window',fn()=>_attendance_checkin_traffic(1,$base.'10:00:00'));
Db::$explicit=['id'=>45,'shift_id'=>45,'type'=>'advanced'];
Db::$dayRow=['segments'=>[],'is_off'=>0,'day_config'=>[]];
same('advanced empty day is unrestricted',null,_attendance_checkin_traffic(1,$base.'10:00:00'));
$GLOBALS['autoGate']=['auto_shift_enabled'=>0,'checkin_any_time'=>0,'allowed_checkin_from'=>'08:00','allowed_checkin_to'=>'09:00'];
same('disabled Auto Shift does not restrict an empty calendar day',null,_attendance_checkin_traffic(1,$base.'10:00:00'));
$GLOBALS['autoGate']=['auto_shift_enabled'=>1,'checkin_any_time'=>0,'allowed_checkin_from'=>'08:00','allowed_checkin_to'=>'09:00'];
$holidayGregorian=IranCalendar::toGregorian(1405,1,24);
$holidayTimestamp=strtotime(sprintf('%04d-%02d-%02d 20:00:00',$holidayGregorian[0],$holidayGregorian[1],$holidayGregorian[2]));
Db::$explicit=['id'=>46,'shift_id'=>46,'type'=>'advanced'];
Db::$dayRow=['segments'=>[['s'=>'08:00','e'=>'16:00','es'=>'07:30','ls'=>'08:30','ee'=>'15:30','le'=>'16:30']],'is_off'=>0,'day_config'=>[]];
$holidayDecision=_attendance_calendar_traffic_result(1,'1405-01-24',$holidayTimestamp,'in');
same('official holiday bypasses all shift windows',true,$holidayDecision['ok']);
same('official holiday unrestricted reason','holiday_unrestricted',$holidayDecision['reason_code']);
unset($GLOBALS['autoGate']);
Db::$explicit=['id'=>4,'shift_id'=>4,'type'=>'advanced','from_jdate'=>null,'to_jdate'=>null];
Db::$dayRow=['day_config'=>['type'=>'floating','traffic_start'=>'09:00','traffic_end'=>'17:00']];
try{
  _attendance_checkin_traffic(1,$base.'20:00');
  throw new RuntimeException('Outside check-in was accepted');
}catch(Throwable $error){same('actual check-in rejects outside calendar window',422,$error->getCode());}
same('actual check-in accepts inside window',null,_attendance_checkin_traffic(1,$base.'10:00'));
Db::$dayRow=['day_config'=>[]];
same('explicit free Auto Shift allows check-in without a clock window',null,_attendance_checkin_traffic(1,$base.'20:00'));
$GLOBALS['autoGate']=['_settings_configured'=>true,'auto_shift_enabled'=>1,'checkin_any_time'=>0,'allowed_checkin_from'=>null,'allowed_checkin_to'=>null];
Db::$explicit=array_merge(['id'=>0,'shift_id'=>0,'type'=>'auto'],$GLOBALS['autoGate']);
rejectsTraffic('explicit Auto Shift without free mode or a window blocks entry',fn()=>_attendance_checkin_traffic(1,$base.'20:00'));
$GLOBALS['autoGate']=['_settings_configured'=>true,'auto_shift_enabled'=>1,'checkin_any_time'=>1,'allowed_checkin_from'=>null,'allowed_checkin_to'=>null];
Db::$explicit=array_merge(['id'=>0,'shift_id'=>0,'type'=>'auto'],$GLOBALS['autoGate']);
same('explicit free Auto Shift allows entry',null,_attendance_checkin_traffic(1,$base.'20:00'));
Db::$explicit=['id'=>4,'shift_id'=>4,'type'=>'advanced','from_jdate'=>null,'to_jdate'=>null];
function rejectsTraffic($label,callable $call){
  try{$call();throw new RuntimeException('Unexpected acceptance');}
  catch(RuntimeException $e){same($label,422,$e->getCode());}
}
$segment=['s'=>'08:00','e'=>'14:00','es'=>'07:30','ls'=>'08:30','ee'=>'13:45','le'=>'14:30'];
$second=['s'=>'17:00','e'=>'21:00','es'=>'16:30','ls'=>'17:15','ee'=>'20:45','le'=>'21:30'];
Db::$dayRow=['segments'=>[$segment,$second],'day_config'=>['type'=>'simple','float_before'=>120]];
same('calendar entry first minute inclusive',null,_attendance_checkin_traffic(1,$base.'07:30:00'));
same('calendar entry last minute inclusive',null,_attendance_checkin_traffic(1,$base.'08:30:59'));
rejectsTraffic('calendar entry before explicit earliest (float does not extend it)',fn()=>_attendance_checkin_traffic(1,$base.'07:29:59'));
rejectsTraffic('calendar entry after first window',fn()=>_attendance_checkin_traffic(1,$base.'08:31:00'));
same('calendar second entry allowed',null,_attendance_checkin_traffic(1,$base.'16:45:00'));
rejectsTraffic('calendar entry between split shifts rejected',fn()=>_attendance_checkin_traffic(1,$base.'15:00:00'));
same('calendar checkout at first exact minute',null,_attendance_checkout_traffic(1,$base.'13:45:00',$base.'08:00:00'));
same('calendar checkout last minute inclusive',null,_attendance_checkout_traffic(1,$base.'14:30:59',$base.'08:00:00'));
rejectsTraffic('calendar checkout too early',fn()=>_attendance_checkout_traffic(1,$base.'13:44:59',$base.'08:00:00'));
rejectsTraffic('calendar checkout too late',fn()=>_attendance_checkout_traffic(1,$base.'14:31:00',$base.'08:00:00'));
rejectsTraffic('first session cannot use second checkout window',fn()=>_attendance_checkout_traffic(1,$base.'21:00:00',$base.'08:00:00'));
same('second session uses own checkout window',null,_attendance_checkout_traffic(1,$base.'21:00:00',$base.'17:00:00'));
rejectsTraffic('batch entry throws a per-item error',fn()=>_attendance_checkin_traffic(1,$base.'09:00:00',true));
rejectsTraffic('batch checkout throws a per-item error',fn()=>_attendance_checkout_traffic(1,$base.'14:31:00',$base.'08:00:00',true));
$composite=['composite_parts'=>[
  ['shift'=>['type'=>'advanced'],'day_row'=>['segments'=>[$segment]]],
  ['shift'=>['type'=>'advanced'],'day_row'=>['segments'=>[['s'=>'17:00','e'=>'21:00']]]]
]];
same('composite legacy part cannot bypass another segment restriction',false,ShiftCalc::calendarRegistration($shift,$date,$composite,strtotime($base.'11:00'),'in')['ok']);
same('composite legacy second part retains legitimate entry',true,ShiftCalc::calendarRegistration($shift,$date,$composite,strtotime($base.'17:00'),'in')['ok']);
same('composite exit cannot use wrong part',false,ShiftCalc::calendarRegistration($shift,$date,$composite,strtotime($base.'21:00'),'out',strtotime($base.'08:00'))['ok']);
$composite['composite_parts'][1]['day_row']=['segments'=>[],'is_off'=>true];
same('off-day substitute part cannot bypass another segment restriction',false,ShiftCalc::calendarRegistration($shift,$date,$composite,strtotime($base.'11:00'),'in')['ok']);
Db::$dayRow=['segments'=>[$segment,$second],'day_config'=>['type'=>'simple','traffic_start'=>'08:00','traffic_end'=>'14:00','float_before'=>120]];
same('obsolete overall window cannot reject valid fixed entry',null,_attendance_checkin_traffic(1,$base.'07:45:00'));
same('obsolete overall window cannot reject valid fixed checkout',null,_attendance_checkout_traffic(1,$base.'14:15:00',$base.'08:00:00'));
same('obsolete overall window cannot reject second entry',null,_attendance_checkin_traffic(1,$base.'17:00:00'));
same('obsolete overall window cannot reject second checkout',null,_attendance_checkout_traffic(1,$base.'21:00:00',$base.'17:00:00'));
rejectsTraffic('obsolete overall window cannot allow out-of-window entry',fn()=>_attendance_checkin_traffic(1,$base.'10:00:00'));
rejectsTraffic('obsolete overall window cannot allow out-of-window checkout',fn()=>_attendance_checkout_traffic(1,$base.'12:00:00',$base.'08:00:00'));
same('fixed batch entry ignores obsolete overall window',null,_attendance_checkin_traffic(1,$base.'07:45:00',true));
same('fixed batch checkout ignores obsolete overall window',null,_attendance_checkout_traffic(1,$base.'14:15:00',$base.'08:00:00',true));
same('threshold ignores obsolete overall entry limit',true,ShiftCalc::checkThreshold($shift,$date,Db::$dayRow,strtotime($base.'07:45'),'in')['ok']);
same('threshold ignores obsolete overall exit limit',true,ShiftCalc::checkThreshold($shift,$date,Db::$dayRow,strtotime($base.'21:00'),'out')['ok']);
same('threshold respects explicit earliest entry despite float',false,ShiftCalc::checkThreshold($shift,$date,Db::$dayRow,strtotime($base.'07:29'),'in')['ok']);
same('threshold rejects entry outside direction but inside obsolete overall window',false,ShiftCalc::checkThreshold($shift,$date,Db::$dayRow,strtotime($base.'10:00'),'in')['ok']);
Db::$dayRow=['segments'=>[['s'=>'08:00','e'=>'14:00']],'day_config'=>['type'=>'simple','traffic_start'=>'08:00','traffic_end'=>'14:00']];
same('legacy overall-only entry is still allowed inside',null,_attendance_checkin_traffic(1,$base.'08:30:00'));
rejectsTraffic('legacy overall-only entry remains restricted',fn()=>_attendance_checkin_traffic(1,$base.'07:45:00'));
same('legacy overall-only exit is still allowed inside',null,_attendance_checkout_traffic(1,$base.'14:00:00',$base.'08:30:00'));
rejectsTraffic('legacy overall-only exit remains restricted',fn()=>_attendance_checkout_traffic(1,$base.'14:15:00',$base.'08:30:00'));
$night=['s'=>'23:00','e'=>'07:00','es'=>'22:30','ls'=>'00:30','ee'=>'06:30','le'=>'07:30'];
Db::$dayRow=['segments'=>[$night],'day_config'=>['type'=>'simple','traffic_start'=>'23:00','traffic_end'=>'23:59']];
$nextBase=date('Y-m-d ',strtotime($base.'+1 day'));
same('night entry before midnight',null,_attendance_checkin_traffic(1,$base.'23:15:00'));
same('night entry after midnight is anchored to previous day',null,_attendance_checkin_traffic(1,$nextBase.'00:15:00'));
same('night checkout following date',null,_attendance_checkout_traffic(1,$nextBase.'07:00:00',$base.'23:15:00'));
same('night checkout after late entry next day',null,_attendance_checkout_traffic(1,$nextBase.'07:00:00',$nextBase.'00:15:00'));
rejectsTraffic('night checkout too late next day',fn()=>_attendance_checkout_traffic(1,$nextBase.'07:31:00',$base.'23:15:00'));
rejectsTraffic('night checkout cannot use same clock two days later',fn()=>_attendance_checkout_traffic(1,date('Y-m-d H:i:s',strtotime($nextBase.'07:00:00 +1 day')),$base.'23:15:00'));
Db::$dayRow=['segments'=>[],'day_config'=>['type'=>'floating','traffic_start'=>'09:00','traffic_end'=>'17:00']];
same('floating checkout inside overall traffic window',null,_attendance_checkout_traffic(1,$base.'17:00:59',$base.'10:00:00'));
rejectsTraffic('floating checkout outside overall traffic window',fn()=>_attendance_checkout_traffic(1,$base.'17:01:00',$base.'10:00:00'));
Db::$dayRow=['segments'=>[['s'=>'09:00','e'=>'17:00']]];
same('legacy calendar without directional fields remains unrestricted',null,_attendance_checkin_traffic(1,$base.'20:00'));
same('legacy checkout without directional fields remains unrestricted',null,_attendance_checkout_traffic(1,$base.'20:00',$base.'10:00'));

Db::$explicit=null;Db::$auto=null;
same('configured free Auto Shift permits unassigned presence',null,_attendance_checkin_traffic(1,$base.'20:00'));
$checkinStart=strpos($source,"route('POST', '/api/my/checkin',");
$checkinEnd=strpos($source,"route('POST', '/api/my/checkout',",$checkinStart);
same('check-in route invokes calendar guard',true,str_contains(substr($source,$checkinStart,$checkinEnd-$checkinStart),'_attendance_checkin_traffic((int)$u[\'id\'],$eventAt)'));
$checkoutEnd=strpos($source,"// تحویل شیفت",$checkinEnd);
same('checkout route invokes calendar guard before write',true,
  strpos(substr($source,$checkinEnd,$checkoutEnd-$checkinEnd),'_attendance_checkout_traffic((int)$u[\'id\'],$now,$open[\'check_in\'])')<
  strpos(substr($source,$checkinEnd,$checkoutEnd-$checkinEnd),'UPDATE staff_attendance SET check_out'));

$handoverStart=strpos($source,"route('POST', '/api/my/shift-handover/accept'");
$handoverEnd=strpos($source,"route('GET', '/api/my/work-timer'",$handoverStart);
$handover=substr($source,$handoverStart,$handoverEnd-$handoverStart);
same('handover validates both participants before writes',true,
  str_contains($handover,'_attendance_checkin_traffic((int)$u[\'id\'],$eventAt)')&&
  str_contains($handover,'_attendance_checkout_traffic((int)$source[\'user_id\'],$eventAt,$source[\'check_in\'])'));
$offlineStart=strpos($source,'function _phase7p4_offline_checkin(');
$offlineEnd=strpos($source,'function _phase7p4_offline_locations(',$offlineStart);
$offline=substr($source,$offlineStart,$offlineEnd-$offlineStart);
same('legacy offline batch enforces both windows without aborting envelope',true,
  str_contains($offline,'_attendance_checkin_traffic((int)$u[\'id\'],$clientTime,true)')&&
  str_contains($offline,'_attendance_checkout_traffic((int)$u[\'id\'],$clientTime,$open[\'check_in\'],true)'));
foreach(['routes.php','../app/api/daily-performance-gps-separate.php','../app/api/admin-attendance-report.php'] as $file){
  $code=file_get_contents(__DIR__.'/../lib/'.$file);
  same('no implicit fallback in '.$file,0,preg_match('/_active_user_shift_assignment\([^;\n]+\)\s*\?:\s*_auto_shift_for_user/',$code));
}

$start=strpos($source,'function _attendance_day_bounds(');
$end=strpos($source,"/**\n * Daily shortage",$start);
if($end===false)$end=strpos($source,'/**' ,strpos($source,'function _attendance_rows_for_jdate(',$start));
eval(substr($source,$start,$end-$start));
function _gps_work_required(){return true;}
function _jweekday_name($year,$month,$day){return '';}
function _gps_work_invalid_intervals($userId,$from,$to,$grace=false){
  $range=$GLOBALS['dailyGpsRange']??null;
  return $range && $range[0]>=$from && $range[1]<=$to ? [$range] : [];
}
function route($method,$path,$handler){$GLOBALS['dailyPerformanceHandler']=$handler;}
require __DIR__.'/../app/api/daily-performance-gps-separate.php';
Db::$explicit=['id'=>4,'shift_id'=>4,'type'=>'advanced','from_jdate'=>null,'to_jdate'=>null];
Db::$dayRow=['segments'=>[['s'=>'23:00','e'=>'07:00']]];
$nextDate=ShiftCalc::jdateAddDays($date,1);
$nextBase=date('Y-m-d ',strtotime($base.'+1 day'));
Db::$attendance=[['id'=>11,'check_in'=>$base.'23:00:00','check_out'=>$nextBase.'07:00:00']];
$_GET['date']=$date;
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('night session credits all 480 minutes to check-in date',480,$result['data']['in_shift']);
same('complete night shift has no shortage',0,$result['data']['shortage']);
$dailyGpsRange=[strtotime($nextBase.'02:00'),strtotime($nextBase.'02:15')];
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('after-midnight GPS evidence stays on the entry date',15,$result['data']['gps_invalid_min']);
same('GPS evidence must not increase attendance shortage',0,$result['data']['shortage']);
$dailyGpsRange=null;
Db::$attendance[0]['check_out']=$nextBase.'06:30:00';
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('early night checkout retains real shortage',30,$result['data']['shortage']);
$_GET['date']=$nextDate;
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('night session is not counted again on checkout date',[],$result['sessions']);
// Actual authenticated daily-performance handler: sickness is not attendance,
// but approved leave must cover the duty on every included working date.
$_GET['date']=$date;
Db::$attendance=[];
Db::$dayRow=['segments'=>[['s'=>'08:00','e'=>'16:00']]];
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'daily',
  'from_jdate'=>'۱۴۰۵/۰۷/۲۵','to_jdate'=>'1405-07-26','the_date'=>null,'minutes'=>960]];
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('approved sick leave keeps actual attendance zero',0,$result['data']['worked']);
same('approved sick leave clears all daily shortage',0,$result['data']['shortage']);
same('approved sick leave preserves scheduled duty',480,$result['data']['expected']);
same('approved leave credit reflects actual deficit reduction',480,$result['data']['approved_leave_credit_min']);
$_GET['date']=$nextDate;
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('multi-day approved sick leave covers inclusive last date',0,$result['data']['shortage']);
Db::$approvedRequests[0]['status']='pending';
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('pending sick leave never clears shortage',480,$result['data']['shortage']);
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'hourly',
  'the_date'=>$date,'from_time'=>'12:00','to_time'=>'14:00','minutes'=>120]];
$_GET['date']=$date;
Db::$attendance=[['id'=>12,'check_in'=>$base.'08:00:00','check_out'=>$base.'12:00:00']];
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('hourly sick leave leaves only the remaining uncovered two hours',120,$result['data']['shortage']);
Db::$approvedRequests[0]['from_time']='17:00';Db::$approvedRequests[0]['to_time']='19:00';
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('hourly sick leave outside shift does not erase real shortage',240,$result['data']['shortage']);
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'hourly',
  'the_date'=>$nextDate,'from_time'=>'06:30','to_time'=>'07:00','minutes'=>30]];
Db::$dayRow=['segments'=>[['s'=>'23:00','e'=>'07:00']]];
Db::$attendance=[['id'=>13,'check_in'=>$base.'23:00:00','check_out'=>$nextBase.'06:30:00']];
$result=$dailyPerformanceHandler([],[],['id'=>1]);
same('next-day hourly sick leave credits actual overnight shift',0,$result['data']['shortage']);
Db::$approvedRequests=[];

// Shared request projection: mixed historic date/clock spellings and exact duplicates.
$legacy=['type'=>'sick','unit'=>'hourly','status'=>'approved','the_date'=>'۱۴۰۵/۷/۲۵',
  'from_time'=>'۱۲:۰۰','to_time'=>'۱۴:۰۰','minutes'=>0];
$dup=['type'=>'sick','unit'=>'hourly','status'=>'approved','the_date'=>$date,
  'from_time'=>'12:00','to_time'=>'14:00','minutes'=>120];
$denied=$dup;$denied['status']='rejected';$denied['from_time']='08:00';$denied['to_time']='12:00';
$projected=ShiftCalc::approvedRequestDays([$legacy,$dup,$denied],$date,$nextDate);
same('normalized duplicate sick leave is counted only once',120,$projected[$date]['sick']['minutes']);
same('only one canonical sick interval is retained',1,count($projected[$date]['sick']['coverage']));
$daily=['type'=>'sick','unit'=>'daily','from_jdate'=>'1405-07-24','to_jdate'=>'1405-07-26','minutes'=>1440];
$projected=ShiftCalc::approvedRequestDays([$daily],$date,$date);
same('clipped multi-day request preserves original daily duration',480,$projected[$date]['sick']['minutes']);
$single=ShiftCalc::approvedRequestDays([['type'=>'sick','unit'=>'daily','the_date'=>'١٤٠٥/٧/٢٥','minutes'=>0]],$date,$date);
$credit=ShiftCalc::approvedLeaveRequestsForDate($single,$date);
same('legacy single-date sick leave covers configured automatic duty',453,
  ShiftCalc::approvedLeaveCoverageMinutes(['type'=>'auto','auto_expected_min'=>453],$date,null,$credit));
same('sick day covers a non-eight-hour floating duty',660,
  ShiftCalc::approvedLeaveCoverageMinutes(['type'=>'floating','float_minutes'=>660],$date,null,$credit));


// Exercise the real administrator and monthly report implementations rather
// than recomputing a test-only formula. There is no live database in this fixture.
function _attendance_auto_close_stale($id){}
function _attendance_adjusted_overtime($id,$date){return 0;}
function _attendance_finding_day_metadata_for_shift(array $day,$shift,$row=null){return $day;}
function _station_name_at($lat,$lng,$lines=null){return '';}
function _work_progress_tick(...$args){}
function _hm_min($m){return sprintf('%02d:%02d',intdiv(max(0,(int)$m),60),max(0,(int)$m)%60);}
function _app_jdate_from_time($time){$ts=strtotime($time);return sprintf('%04d-%02d-%02d',...array_slice(gregorian_to_jalali((int)date('Y',$ts),(int)date('n',$ts),(int)date('j',$ts)),0,3));}
foreach([
  ['function j_to_ts(', 'function is_expiring('],
  ['function _attendance_report($userId','// The canonical attendance-report route'],
  ['function _work_employment_windows()', '// مجوز مستقل گزارش کارکرد ماهانه'],
  ['function _work_month_net_shortage(', '/** Pure export settlement'],
  ['function _work_month_daily_attendance_totals(', '// گزارش تجمیعی کارکرد ماهانه'],
  ['function _work_leave_daily_duty(', 'function _work_forecast_fraction(']
] as [$begin,$finish]){
  $pos=strpos($source,$begin);$stop=strpos($source,$finish,$pos);
  if($pos===false||$stop===false)throw new RuntimeException('Report fixture source missing: '.$begin);
  eval(substr($source,$pos,$stop-$pos));
}
Db::$explicit['title']='Fixture';
Db::$dayRow=['jdate'=>$date,'segments'=>[['s'=>'08:00','e'=>'16:00']]];
Db::$attendance=[];
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'daily','from_jdate'=>'۱۴۰۵/۰۷/۲۵','to_jdate'=>$nextDate,'minutes'=>960]];
$admin=_attendance_report(1,$date,$date,true);
same('administrator sees no shortage for approved sick leave','00:00',$admin['days'][0]['shortage']);
same('administrator sees no absence for approved sick leave',0,$admin['days'][0]['absent']);
same('admin report preserves scheduled duty','08:00',$admin['days'][0]['expected']);
require_once __DIR__.'/../app/api/admin-attendance-report-owned.php';
$owned=attendance_report_owned_by_entry_date(1,$date,$date,true,false);
same('active administrator entry-owned route keeps sick shortage zero','00:00',$owned['days'][0]['shortage']);
Db::$failApprovedRequests=true;
try{
  _attendance_report(1,$date,$date,true);
  throw new RuntimeException('false absence returned');
}catch(RuntimeException $e){same('failed request read is not converted into absence','fixture approved request read failure',$e->getMessage());}
Db::$failApprovedRequests=false;

$month=_shift_month_report(1405,7,$date,1,$date,null,false,true,[1=>[]],true);
same('monthly approved sick leave is credited against absence',0,$month[0]['absent_min']);
same('monthly sick day is not included in shortage',0,$month[0]['shortage']);
same('monthly sick leave uses actual daily duty',480,$month[0]['sick_min']);
same('monthly report does not erase expected duty',480,$month[0]['expected']);
$monthReconciled=_shift_month_report(1405,7,$date,1,$date,null,false,false,[1=>[]],true);
same('canonical monthly daily reconciliation preserves sick absence exemption',0,$monthReconciled[0]['absent_min']);
same('canonical monthly daily reconciliation preserves sick shortage exemption',0,$monthReconciled[0]['shortage']);

$last='1405-07-30';$firstNext=ShiftCalc::jdateAddDays($last,1);
$lastG=date('Y-m-d',ShiftCalc::jdateToTs($last));$nextG=date('Y-m-d',ShiftCalc::jdateToTs($firstNext));
$nightPunch=['id'=>14,'check_in'=>$lastG.' 23:00:00','check_out'=>$nextG.' 06:30:00',
  'method'=>'manual','in_lat'=>null,'in_lng'=>null,'out_lat'=>null,'out_lng'=>null,'in_station'=>'','out_station'=>''];
Db::$dayRow=['jdate'=>$last,'segments'=>[['s'=>'23:00','e'=>'07:00']]];
Db::$attendance=[$nightPunch];
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'hourly',
  'the_date'=>$firstNext,'from_time'=>'06:30','to_time'=>'07:00','minutes'=>30]];
$admin=_attendance_report(1,$last,$last,true);
same('administrator credits next-month sick leave to overnight shift','00:00',$admin['days'][0]['shortage']);
$month=_shift_month_report(1405,7,$last,1,$last,null,false,true,[1=>[$lastG=>[$nightPunch]]],true);
same('monthly details credit overnight sick leave across month boundary',0,$month[0]['shortage']);
same('following month request consumption does not enter earlier month',0,$month[0]['sick_min']);
same('monthly entry-owned actual presence is preserved',450,$month[0]['worked']);
$monthReconciled=_shift_month_report(1405,7,$last,1,$last,null,false,false,[1=>[$lastG=>[$nightPunch]]],true);
same('canonical monthly reconciliation credits next-month sick leave',0,$monthReconciled[0]['shortage']);

Db::$approvedRequests=[];




 // Monthly work must use entry-owned sessions rather than midnight-clipped overlaps.
$monthlyStart=strpos($source,'function _shift_month_report(');
$monthlyEnd=strpos($source,'function _monthly_work_report_need(',$monthlyStart);
$monthlySource=substr($source,$monthlyStart,$monthlyEnd-$monthlyStart);
same('monthly aggregation uses complete entry-owned sessions',true,str_contains($monthlySource,'_attendance_rows_for_jdate($a[\'user_id\'], $jdate, true, false,'));
$nightConfig=['segments'=>[['s'=>'22:00','e'=>'07:00']],'day_config'=>['early_ok'=>0]];
foreach ([['07:00:00',0,540],['06:30:00',30,510],['07:15:00',0,555]] as [$checkout,$early,$worked]){
  Db::$attendance=[['id'=>12,'check_in'=>$base.'22:00:00','check_out'=>$nextBase.$checkout]];
  $owned=_attendance_rows_for_jdate(1,$date,true);
  $sessions=array_map(static fn($r)=>['in'=>strtotime($r['check_in']),'out'=>strtotime($r['check_out']),'clip_start'=>strtotime($r['_clip_start']),'clip_end'=>strtotime($r['_clip_end'])],$owned);
  $actual=ShiftCalc::dayWork($shift,$date,$nightConfig,$sessions,false);
  same('overnight early checkout '.$checkout,$early,$actual['early_out']);
  same('overnight full presence '.$checkout,$worked,$actual['worked']);
  same('no duplicate checkout-day session '.$checkout,[],_attendance_rows_for_jdate(1,$nextDate,true));
}

/* Fixed-time shortage regression: presence beyond duty never erases late/early gaps. */
$fixed=['type'=>'advanced','daily_ot_cap'=>120];
$slot=['segments'=>[['s'=>'07:30','e'=>'15:30']]];
$session=static fn($in,$out)=>['in'=>strtotime($base.$in),'out'=>strtotime($base.$out)];
/* Simple shift: user's exact 08–14 / 17–21 split schedule. */
$weekday=ShiftCalc::jweekday($date);
$simpleSegments=[['s'=>'08:00','e'=>'14:00'],['s'=>'17:00','e'=>'21:00']];
$simple=['id'=>42,'shift_id'=>42,'type'=>'simple','title'=>'Split simple shift',
  'weekly'=>json_encode((object)[$weekday=>$simpleSegments]),'daily_ot_cap'=>27,'night_calc'=>1];
$simpleSessions=[$session('08:00','14:00'),$session('17:00','21:00')];
foreach([$simple['weekly'],json_encode((object)[$weekday=>['segments'=>$simpleSegments]])] as $weeklyJson){
  $definition=array_replace($simple,['weekly'=>$weeklyJson]);
  $work=ShiftCalc::dayWork($definition,$date,null,$simpleSessions,false);
  same('simple two-segment scheduled duty',600,$work['expected']);
  same('simple two-segment actual presence',600,$work['worked']);
  same('simple two-segment in-shift attendance',600,$work['in_shift']);
  same('simple two-segment no shortage',0,$work['shortage']);
  same('simple two-segment no surplus',0,$work['surplus']);
  same('simple two-segment no overtime',0,$work['overtime']);
}
$single=array_replace($simple,['weekly'=>json_encode((object)[$weekday=>$simpleSegments[0]])]);
same('legacy single-object simple shift',360,ShiftCalc::expectedMinutes($single,$date));
$morning=ShiftCalc::dayWork($simple,$date,null,[$simpleSessions[0]],false);
same('missing afternoon results in four-hour shortage',240,$morning['shortage']);
same('missing afternoon does not reduce required duty',600,$morning['expected']);
$continuous=ShiftCalc::dayWork($simple,$date,null,[$session('08:00','21:00')],false);
same('continuous presence includes the real three-hour gap',780,$continuous['worked']);
same('continuous presence credits only 10 scheduled hours',600,$continuous['in_shift']);
same('continuous presence respects configured overtime cap',27,$continuous['overtime']);
same('continuous presence surplus excludes overtime',153,$continuous['surplus']);
$duplicate=ShiftCalc::dayWork($simple,$date,null,array_merge($simpleSessions,[$session('08:00','13:00'),$simpleSessions[1]]),false);
same('overlapping or repeated punches do not inflate presence',600,$duplicate['worked']);
same('overlapping or repeated punches do not create surplus',0,$duplicate['surplus']);
same('overlapping or repeated punches do not create overtime',0,$duplicate['overtime']);
$automatic=ShiftCalc::dayWork(['type'=>'auto','auto_expected_min'=>453,'auto_ot_cap_min'=>27],$date,null,[$session('06:00','21:00')],false);
same('reported 07:33 duty is automatic policy',453,$automatic['expected']);
same('reported seven-hour surplus matches 15-hour automatic attendance',420,$automatic['surplus']);
$previousRows=Db::$byUser;$previousAuto=Db::$auto;$previousExplicit=Db::$explicit;
Db::$byUser=[1=>[$simple]];Db::$auto=['from_jdate'=>null,'to_jdate'=>null];
$selectedShift=_active_user_shift_assignment(1,$date);
same('explicit simple assignment wins over automatic fallback','simple',$selectedShift['type']);
same('effective simple assignment retains 600-minute duty',600,ShiftCalc::dayWork($selectedShift,$date,null,$simpleSessions,false)['expected']);
Db::$byUser=$previousRows;Db::$auto=$previousAuto;Db::$explicit=$previousExplicit;

foreach([['08:00','16:00',30],['07:00','15:00',30],['08:00','15:00',60],['07:30','15:30',0]] as [$in,$out,$want]){
  same('fixed shortage '.$in.'-'.$out,$want,ShiftCalc::dayWork($fixed,$date,$slot,[$session($in,$out)],false)['shortage']);
}
same('internal gap',30,ShiftCalc::dayWork($fixed,$date,$slot,[$session('07:30','11:00'),$session('11:30','15:30')],false)['shortage']);
same('overlapping punches cannot hide gap',30,ShiftCalc::dayWork($fixed,$date,$slot,[$session('08:00','12:00'),$session('10:00','15:30')],false)['shortage']);
same('configured late grace',20,ShiftCalc::dayWork($fixed,$date,$slot+['day_config'=>['late_ok'=>10]],[$session('08:00','16:00')],false)['shortage']);
$splitDay=ShiftCalc::dayWork($fixed,$date,
  ['segments'=>[['s'=>'10:00','e'=>'14:00'],['s'=>'17:00','e'=>'20:33']],
   'day_config'=>['duty_min'=>453,'early_ok'=>1]],
  [$session('09:57','14:01')],false);
same('split-shift morning attendance is credited only inside its segment',240,$splitDay['in_shift']);
same('split-shift intermission is not early departure',0,$splitDay['early_out']);
same('split-shift shortage excludes the break between segments',213,$splitDay['shortage']);
$splitLeaveRow=['segments'=>[['s'=>'10:00','e'=>'14:00'],['s'=>'17:00','e'=>'20:33']],
  'day_config'=>['duty_min'=>453,'early_ok'=>1]];
$afternoonLeave=[['unit'=>'hourly','minutes'=>240,'from_time'=>'17:00','to_time'=>'21:00']];
$afternoonCredit=ShiftCalc::approvedLeaveCoverageMinutes($fixed,$date,$splitLeaveRow,$afternoonLeave);
same('four-hour leave covers only the scheduled afternoon segment',213,$afternoonCredit);
same('approved four-hour afternoon leave clears split-shift shortage',0,max(0,$splitDay['shortage']-$afternoonCredit));
same('hourly leave during a split-shift break covers only duty overlap',30,
  ShiftCalc::approvedLeaveCoverageMinutes($fixed,$date,$splitLeaveRow,[['unit'=>'hourly','minutes'=>180,'from_time'=>'14:30','to_time'=>'17:30']]));
same('hourly leave outside scheduled duty provides no credit',0,
  ShiftCalc::approvedLeaveCoverageMinutes($fixed,$date,$splitLeaveRow,[['unit'=>'hourly','minutes'=>120,'from_time'=>'08:00','to_time'=>'10:00']]));
same('leave spanning scheduled segments counts both duty intersections',120,
  ShiftCalc::approvedLeaveCoverageMinutes($fixed,$date,$splitLeaveRow,[['unit'=>'hourly','minutes'=>300,'from_time'=>'13:00','to_time'=>'18:00']]));
same('overlapping approved leave requests cannot double-cover duty',120,
  ShiftCalc::approvedLeaveCoverageMinutes($fixed,$date,$splitLeaveRow,[
    ['unit'=>'hourly','minutes'=>120,'from_time'=>'10:00','to_time'=>'12:00'],
    ['unit'=>'hourly','minutes'=>120,'from_time'=>'10:00','to_time'=>'12:00']
  ]));
same('daily leave covers all expected duty',453,
  ShiftCalc::approvedLeaveCoverageMinutes($fixed,$date,$splitLeaveRow,[['unit'=>'daily','minutes'=>480]]));
same('automatic shift hourly leave uses duration without fixed schedule',240,
  ShiftCalc::approvedLeaveCoverageMinutes(['type'=>'auto','auto_expected_min'=>453],$date,null,
    [['unit'=>'hourly','minutes'=>240,'from_time'=>'00:00','to_time'=>'04:00']]));
$overnightDate=ShiftCalc::jdateAddDays($date,1);
$overnightShift=['type'=>'advanced'];
$overnightRow=['segments'=>[['s'=>'22:00','e'=>'06:00']],'day_config'=>['duty_min'=>480]];
same('overnight leave is attributed to the shift-owned date',120,
  ShiftCalc::approvedLeaveCoverageMinutes($overnightShift,$date,$overnightRow,
    [['jdate'=>$overnightDate,'unit'=>'hourly','minutes'=>120,'from_time'=>'02:00','to_time'=>'04:00']]));
same('early-hours leave outside an overnight shift does not credit the next shift date',0,
  ShiftCalc::approvedLeaveCoverageMinutes($overnightShift,$date,$overnightRow,
    [['jdate'=>$date,'unit'=>'hourly','minutes'=>120,'from_time'=>'02:00','to_time'=>'04:00']]));
same('Friday leave does not credit a zero-duty date',0,
  ShiftCalc::approvedLeaveCoverageMinutes($fixed,'1405-07-17',$splitLeaveRow,$afternoonLeave));
same('daily and monthly attendance reports use schedule-aware leave credit',true,
  str_contains($source,'ShiftCalc::approvedLeaveCoverageMinutes($shift,$jdateDash,$dr,$leaveCoverageRequests)')&&
  str_contains($source,'ShiftCalc::approvedLeaveCoverageMinutes($shift,$jdate,$dr,$leaveCoverageForDate($jdate))'));
$ownedSource=file_get_contents(__DIR__.'/../app/api/admin-attendance-report-owned.php');
same('owned attendance report reuses internal exact leave credit',true,
  str_contains($ownedSource,'_approved_leave_credit_minutes'));
same('night late despite later checkout',30,ShiftCalc::dayWork($fixed,$date,['segments'=>[['s'=>'23:00','e'=>'07:00']]], [['in'=>strtotime($base.'23:30'),'out'=>strtotime($nextBase.'07:30')]],false)['shortage']);
same('automatic duration only',0,ShiftCalc::dayWork(['type'=>'auto','auto_expected_min'=>480],$date,null,[$session('08:00','16:00')],false)['shortage']);
same('floating duration only',0,ShiftCalc::dayWork(['type'=>'floating','float_minutes'=>480],$date,null,[$session('08:00','16:00')],false)['shortage']);
same('holiday no shortage',0,ShiftCalc::dayWork($fixed,$date,$slot,[$session('08:00','09:00')],true)['shortage']);

// Real dashboard and forecast handlers must share approved-request date semantics.
$begin=strpos($source,'function _live_staff_dashboard(');
$end=strpos($source,'// خلاصهٔ تجمیعی کارکرد برای داشبورد',$begin);
eval(substr($source,$begin,$end-$begin));
$begin=strpos($source,'function _work_forecast_fraction(');
$end=strpos($source,'function _work_monthly_display_rows(',$begin);
eval(substr($source,$begin,$end-$begin));
$today=_app_jdate_from_time(date('Y-m-d H:i:s'));
$staffIds=[1,2,3,4,5,6,7,8];
Db::$liveStaff=array_map(static fn($id)=>['id'=>$id,'name'=>'Fixture '.$id,'role_title'=>'Fixture'],$staffIds);
Db::$liveAttendance=[['user_id'=>6,'check_in'=>date('Y-m-d').' 08:00:00','check_out'=>null,
  'method'=>'manual','line_code'=>'','line_description'=>'']];
$todaySlash=str_replace('-','/',$today);
$todayPersian=strtr($todaySlash,['0'=>'۰','1'=>'۱','2'=>'۲','3'=>'۳','4'=>'۴','5'=>'۵','6'=>'۶','7'=>'۷','8'=>'۸','9'=>'۹']);
Db::$approvedRequests=[
  ['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'daily','from_jdate'=>$todaySlash,'to_jdate'=>$todaySlash,'minutes'=>480],
  ['user_id'=>2,'status'=>'approved','type'=>'sick','unit'=>'daily','the_date'=>$todayPersian,'minutes'=>480],
  ['user_id'=>3,'status'=>'pending','type'=>'sick','unit'=>'daily','the_date'=>$today,'minutes'=>480],
  ['user_id'=>4,'status'=>'approved','type'=>'unpaid','unit'=>'daily','the_date'=>$today,'minutes'=>480],
  ['user_id'=>5,'status'=>'approved','type'=>'mission','unit'=>'hourly','the_date'=>$today,'from_time'=>'08:00','to_time'=>'10:00','minutes'=>120],
  ['user_id'=>6,'status'=>'approved','type'=>'sick','unit'=>'daily','the_date'=>$today,'minutes'=>480],
  ['user_id'=>7,'status'=>'approved','type'=>'sick','unit'=>'daily','the_date'=>ShiftCalc::jdateAddDays($today,1),'minutes'=>480],
  ['user_id'=>8,'status'=>'approved','type'=>'sick','unit'=>'daily','from_jdate'=>str_replace('-','/',ShiftCalc::jdateAddDays($today,-1)),'to_jdate'=>$todayPersian,'minutes'=>960],
  ['user_id'=>99,'status'=>'approved','type'=>'sick','unit'=>'daily','the_date'=>$today,'minutes'=>480],
];
$live=_live_staff_dashboard();
same('live dashboard recognizes alternate-date approved sick leave', [1,2,4,5,8],array_column($live['leave_list'],'id'));
same('live dashboard does not recognize pending or future leave for today', [3,7],array_column($live['absent_list'],'id'));
same('live dashboard retains real attendance above leave status', [6],array_column($live['present_list'],'user_id'));
same('dashboard uses bounded batch lookup rather than per-person queries',1,Db::$batchRequestReads);
Db::$liveStaff=[];
Db::$liveAttendance=[];
Db::$approvedRequests=[];
Db::$explicit=['id'=>4,'shift_id'=>4,'type'=>'advanced','from_jdate'=>null,'to_jdate'=>null,'title'=>'Fixture'];
Db::$dayRow=['segments'=>[['s'=>'08:00','e'=>'16:00']]];
Db::$attendance=[['id'=>90,'check_in'=>$base.'08:00:00','check_out'=>$base.'16:00:00']];
$forecastPeriod=['today'=>$nextDate,'first'=>$date,'end'=>$nextDate,'forecast_start'=>$nextDate,'actual_end'=>$date];
$forecastRows=[['user_id'=>1]];
$normal=_work_forecast_rows($forecastRows,$forecastPeriod,true)[1];
same('forecast test has full baseline of one completed shift',480,$normal['worked']);
$nextPersian=strtr(str_replace('-','/',$nextDate),['0'=>'۰','1'=>'۱','2'=>'۲','3'=>'۳','4'=>'۴','5'=>'۵','6'=>'۶','7'=>'۷','8'=>'۸','9'=>'۹']);
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'daily','the_date'=>$nextPersian,'minutes'=>480]];
$forecast=_work_forecast_rows($forecastRows,$forecastPeriod,true)[1];
same('forecast recognizes full-day sick leave stored with Persian date',0,$forecast['worked']);
same('forecast preserves expected duty',480,$forecast['expected']);
same('forecast reports sick leave with effective shift duration',480,$forecast['sick_min']);
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'hourly','the_date'=>$nextDate,
  'from_time'=>'12:00','to_time'=>'14:00','minutes'=>120],
  ['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'hourly','the_date'=>$nextPersian,
  'from_time'=>'۱۲:۰۰','to_time'=>'۱۴:۰۰','minutes'=>120]];
$forecast=_work_forecast_rows($forecastRows,$forecastPeriod,true)[1];
same('forecast duplicate normalized sick leave reduces predicted work once',360,$forecast['worked']);
same('forecast duplicate normalized sick leave counted once',120,$forecast['sick_min']);
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'hourly','the_date'=>$nextDate,
  'from_time'=>'17:00','to_time'=>'19:00','minutes'=>120]];
$forecast=_work_forecast_rows($forecastRows,$forecastPeriod,true)[1];
same('forecast hourly leave outside scheduled shift does not reduce anticipated presence',480,$forecast['worked']);
Db::$approvedRequests[0]['status']='rejected';
$forecast=_work_forecast_rows($forecastRows,$forecastPeriod,true)[1];
same('forecast rejected sick leave does not reduce anticipated presence',480,$forecast['worked']);

Db::$dayRow=['segments'=>[['s'=>'23:00','e'=>'07:00']]];
Db::$attendance=[['id'=>90,'check_in'=>$base.'23:00:00','check_out'=>$nextBase.'07:00:00']];
Db::$approvedRequests=[['user_id'=>1,'status'=>'approved','type'=>'sick','unit'=>'hourly',
  'the_date'=>ShiftCalc::jdateAddDays($nextDate,1),'from_time'=>'05:00','to_time'=>'07:00','minutes'=>120]];
$forecast=_work_forecast_rows($forecastRows,$forecastPeriod,true)[1];
same('forecast recognizes after-midnight sick leave past its report boundary',360,$forecast['worked']);
same('next-date sick leave does not inflate visible request consumption',0,$forecast['sick_min']);
Db::$approvedRequests=[];
