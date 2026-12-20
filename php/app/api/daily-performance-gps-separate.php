<?php
/**
 * عملکرد روزانهٔ شخصی با تفکیک کسری کار واقعی از جریمهٔ عدم فعالیت/خاموشی GPS.
 *
 * این route پیش از route قدیمی ثبت می‌شود. بازه‌های بدون تأیید GPS/برنامه به‌عنوان
 * زمان غیرقابل‌اعتبار به ShiftCalc داده می‌شوند تا کارکرد معتبر و کسری کار محاسبه شوند؛
 * gps_invalid_min همان بخش را جداگانه برای شفافیت نشان می‌دهد.
 */
route('GET', '/api/my/daily-performance', function($p,$b,$u){
  [$ty,$tm,$td]=array_slice(gregorian_to_jalali(date('Y'),date('m'),date('d')),0,3);
  $jdate=ShiftCalc::normalizeRequestDate($_GET['date']??'')?:sprintf('%04d-%02d-%02d',$ty,$tm,$td);

  $shift=_active_user_shift_assignment($u['id'],$jdate);
  if(!$shift) return ['date'=>$jdate,'data'=>null,'message'=>'برای شما شیفت فعالی تعریف نشده است.'];

  $dayRow=null;
  if(($shift['type']??'')==='advanced') {
    $dayRow=_shift_day_row($shift['shift_id']??$shift['id'],$jdate);
  }

  $cal=ShiftCalc::calendarDay($jdate);
  $rows=_attendance_rows_for_jdate($u['id'],$jdate,true);

  // بازه‌های فاقد تأیید GPS/برنامه باید از زمان معتبر حذف شوند؛
  // ShiftCalc از gps_invalid برای محاسبهٔ کارکرد و shortage استفاده می‌کند.
  $sessions=array_map(fn($r)=>[
    'in'=>strtotime($r['check_in']),
    'out'=>$r['check_out']?strtotime($r['check_out']):null,
    'clip_start'=>strtotime($r['_clip_start']??'1970-01-01 00:00:00'),
    'clip_end'=>strtotime($r['_clip_end']??'2999-01-01 00:00:00'),
    'gps_invalid'=>$r['_gps_invalid']??[]
  ],$rows);
  $w=ShiftCalc::dayWork($shift,$jdate,$dayRow,$sessions,ShiftCalc::effectiveHoliday($jdate));
  $leaveRows=Db::all("SELECT type,unit,from_jdate,to_jdate,the_date,from_time,to_time,MAX(minutes) AS minutes
    FROM requests WHERE user_id=? AND status='approved' AND type IN ('annual','sick','unpaid')
    GROUP BY type,unit,from_jdate,to_jdate,the_date,from_time,to_time",[(int)$u['id']]);
  $leaveDays=ShiftCalc::approvedRequestDays($leaveRows,$jdate,ShiftCalc::jdateAddDays($jdate,1));
  $leaveRequests=ShiftCalc::approvedLeaveRequestsForDate($leaveDays,$jdate);
  $approvedExempt=ShiftCalc::approvedLeaveCoverageMinutes($shift,$jdate,$dayRow,$leaveRequests);
  $rawShortage=max(0,(int)($w['shortage']??0));
  $w['approved_leave_credit_min']=min($rawShortage,$approvedExempt);
  $w['shortage']=$rawShortage-$w['approved_leave_credit_min'];

  // جمع بازه‌های نامعتبر را بدون هم‌پوشانی حساب کن تا جریمه دو بار شمرده نشود.
  $invalidRanges=[];
  foreach($rows as $gpsRow) {
    foreach(($gpsRow['_gps_invalid']??[]) as $range) {
      $a=(int)($range[0]??0); $b=(int)($range[1]??0);
      if($b>$a) $invalidRanges[]=[$a,$b];
    }
  }
  usort($invalidRanges,static fn($a,$b)=>(int)$a[0]<=>(int)$b[0]);
  $gpsInvalidSeconds=0; $rangeStart=null; $rangeEnd=null;
  foreach($invalidRanges as $range) {
    if($rangeStart===null) { $rangeStart=$range[0]; $rangeEnd=$range[1]; continue; }
    if($range[0]<=$rangeEnd) $rangeEnd=max($rangeEnd,$range[1]);
    else { $gpsInvalidSeconds+=max(0,$rangeEnd-$rangeStart); $rangeStart=$range[0]; $rangeEnd=$range[1]; }
  }
  if($rangeStart!==null) $gpsInvalidSeconds+=max(0,$rangeEnd-$rangeStart);

  // This route can be loaded independently in reports/tests; avoid an undefined
  // security-exemption helper causing HTTP 500 on daily performance.
  require_once dirname(__DIR__,2).'/lib/GpsWorkIntervals.php';
  $securityExempt=work_deduction_security_exempt((int)$u['id']);
  $w['gps_work_required']=!$securityExempt&&_gps_work_required();
  $w['gps_invalid_min']=$securityExempt?0:(int)ceil(max(0,$gpsInvalidSeconds)/60);
  require_once dirname(__DIR__,2).'/lib/InternetWorkIntervals.php';
  $internetDetails=internet_work_daily_details((int)$u['id'],$rows);
  $w['internet_work_required']=!$securityExempt&&internet_work_enabled();
  $w['internet_invalid_min']=array_sum(array_column($internetDetails,'minutes'));
  $w['internet_invalid_details']=$internetDetails;
  // مأموریت ساعتی مستقل از ساعات حضور و کسر کار واقعی نمایش داده می‌شود.
  $missions=Db::all("SELECT from_time,to_time,minutes FROM requests WHERE user_id=? AND type='mission' AND unit='hourly' AND status='approved' AND (from_jdate=? OR the_date=?)",[(int)$u['id'],$jdate,$jdate]);
  $w['hourly_mission_min']=array_sum(array_map(static function($r){
    $m=(int)($r['minutes']??0);
    if($m>0)return $m;
    $a=strtotime('2000-01-01 '.($r['from_time']??''));$b=strtotime('2000-01-01 '.($r['to_time']??''));
    return $a&&$b&&$b>$a?(int)(($b-$a)/60):0;
  },$missions));
  $weekday=_jweekday_name((int)substr($jdate,0,4),(int)substr($jdate,5,2),(int)substr($jdate,8,2));
  $isCalHoliday=!empty($cal['is_official_holiday'])||!empty($cal['is_manual_holiday']);
  return ['date'=>$jdate,'weekday'=>$weekday,'shift_title'=>$shift['title']??'شیفت کاری','shift_type'=>$shift['type']??'','holiday'=>$isCalHoliday,'holiday_title'=>$cal['title']??'', 'sessions'=>$rows,'data'=>$w];
});
