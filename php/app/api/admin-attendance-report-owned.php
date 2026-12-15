<?php
/*
 * گزارش تردد: مالکیت هر punch فقط بر اساس تاریخ check_in است.
 * برای شیفت شب، خروج روز بعد بخشی از همان session روز ورود است و
 * نباید به‌صورت continuation در روز بعد نمایش داده شود.
 */
// Read only minimal provenance for punches already authorized by the report.
function attendance_punch_provenance(int $uid,array $ids): array {
  if(!$ids)return [];
  $ids=array_values(array_unique(array_map('intval',$ids)));
  $marks=implode(',',array_fill(0,count($ids),'?'));
  $result=[];
  $dateLabel=static function($value){
    if(!$value)return null;
    $dt=new DateTimeImmutable($value,new DateTimeZone('Asia/Tehran'));
    [$y,$m,$d]=gregorian_to_jalali((int)$dt->format('Y'),(int)$dt->format('m'),(int)$dt->format('d'));
    return sprintf('%04d/%02d/%02d %s',$y,$m,$d,$dt->format('H:i:s'));
  };
  try{
    $rows=Db::all("SELECT m.attendance_id,m.kind,r.id request_id,r.status,r.created_at,r.decided_at,r.in_time,r.out_time,r.the_date,r.approver_id,CONCAT_WS(' ',u.first_name,u.last_name) requester_name,CONCAT_WS(' ',a.first_name,a.last_name) approver_name FROM manual_attendance_provisional m JOIN requests r ON r.id=m.request_id AND r.user_id=m.user_id LEFT JOIN users u ON u.id=r.user_id LEFT JOIN users a ON a.id=r.approver_id WHERE m.user_id=? AND m.attendance_id IN ($marks) AND r.status IN ('pending','approved') ORDER BY r.id",array_merge([$uid],$ids));
    foreach($rows as $r){
      $id=(int)$r['attendance_id'];
      $meta=['source'=>'request','request_id'=>(int)$r['request_id'],'status'=>$r['status'],'actor'=>$r['requester_name'],'registered_at'=>$dateLabel($r['created_at']),'approver'=>$r['status']==='approved'?$r['approver_name']:null,'approved_at'=>$r['status']==='approved'?$dateLabel($r['decided_at']):null];
      foreach(['in','out'] as $side)if($r['kind']==='both'||$r['kind']===$side)$result[$id][$side]=$meta;
    }
  }catch(Throwable $e){error_log('attendance request provenance unavailable: '.$e->getMessage());}
  try{
    $rows=Db::all("SELECT a.punch_id,a.action,a.before_json,a.after_json,a.created_at,CONCAT_WS(' ',u.first_name,u.last_name) actor_name FROM attendance_change_audit a LEFT JOIN users u ON u.id=a.actor_id WHERE a.user_id=? AND a.punch_id IN ($marks) AND a.action IN ('punch_add','punch_edit','punch_bulk_add') ORDER BY a.id",array_merge([$uid],$ids));
    foreach($rows as $r){
      $before=json_decode((string)$r['before_json'],true)?:[];$after=json_decode((string)$r['after_json'],true)?:[];
      foreach(['in'=>'check_in','out'=>'check_out'] as $side=>$key){
        if(empty($after[$key])||($r['action']==='punch_edit'&&($before[$key]??null)===$after[$key]))continue;
        $result[(int)$r['punch_id']][$side]=['source'=>'admin','actor'=>$r['actor_name'],'registered_at'=>$dateLabel($r['created_at']),'action'=>$r['action'],'location_source'=>$after['location_source']??null,'station_name'=>$after['station_reference']['name']??null];
      }
    }
  }catch(Throwable $e){error_log('attendance admin provenance unavailable: '.$e->getMessage());}
  return $result;
}
if(!class_exists('WorkReportReadScope',false)){
  $scopeFile=dirname(__DIR__,2).'/lib/WorkReportReadScope.php';
  if(is_file($scopeFile))require_once $scopeFile;
  else require_once dirname(__DIR__,2).'/lib/routes.php';
}
function attendance_report_owned_by_entry_date($userId, $from, $to, $liveOnly=false, $includeTelemetry=true) {
  if(!function_exists('_attendance_report'))require_once dirname(__DIR__,2).'/lib/routes.php';
  return WorkReportReadScope::run(static fn()=>attendance_report_owned_by_entry_date_impl($userId,$from,$to,$liveOnly,$includeTelemetry));
}
function attendance_report_owned_by_entry_date_impl($userId, $from, $to, $liveOnly=false, $includeTelemetry=true) {
  /*
   * این helper از route قدیمی _attendance_report استفاده می‌کند، اما باید
   * مستقل از ترتیب load فایل‌ها هم قابل اجرا باشد. در index معمولاً routes.php
   * قبلاً load شده است؛ این require_once فقط در صورت نبود تابع اجرا می‌شود.
   */
  if (!function_exists('_attendance_report')) {
    require_once dirname(__DIR__, 2) . '/lib/routes.php';
  }
  if (!function_exists('_attendance_report')) {
    throw new RuntimeException('attendance report handler is unavailable');
  }
  if(!$liveOnly){
    $frozen=_frozen_attendance_report($userId,$from,$to);
    if($frozen!==null)return $frozen;
  }
  $report = _attendance_report($userId, $from, $to, true);
  if (empty($report['days']) || !is_array($report['days'])) return $report;

  $metricKeys = ['worked','in_shift','expected','overtime','shortage','night','late_in','early_out','surplus','adjusted_ot','friday_work','holiday_work'];
  $employment = null;
  try {
    $columns = WorkReportReadScope::remember('employment-schema',static fn()=>Db::one("SELECT COUNT(*) AS n FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users' AND column_name IN ('employment_start_date','employment_end_date')"));
    if ((int)($columns['n'] ?? 0) === 2) $employment = Db::one('SELECT employment_start_date,employment_end_date FROM users WHERE id=?',[$userId]);
  } catch (Throwable $error) { error_log('Employment-period lookup failed: '.$error->getMessage()); }
  $employmentStart = ShiftCalc::normJdate($employment['employment_start_date']??'');
  $employmentEnd = ShiftCalc::normJdate($employment['employment_end_date']??'');
  // The base report is entry-owned already. Reuse its exact punches rather
  // than querying the same time range for a second time.
  $ownedByDate=[];
  foreach($report['days'] as $entry){
    foreach($entry['punches']??[] as $record){
      if(empty($record['in_full']))continue;
      $ownedByDate[substr((string)$record['in_full'],0,10)][]=[
        'id'=>$record['id'],'check_in'=>$record['in_full'],'check_out'=>$record['out_full']??null,'method'=>$record['method']??null
      ];
    }
  }
  require_once dirname(__DIR__,2).'/lib/GpsWorkIntervals.php';
  require_once dirname(__DIR__,2).'/lib/InternetWorkIntervals.php';
  foreach ($report['days'] as &$day) {
    if (!is_array($day)) continue;
    $j = str_replace('/','-',trim((string)($day['jdate'] ?? '')));
    if (!preg_match('/^\\d{4}-\\d{2}-\\d{2}$/',$j)) continue;
    if (($employmentStart && strcmp($j,$employmentStart)<0) || ($employmentEnd && strcmp($j,$employmentEnd)>0)) {
      $day['outside_employment_period']=true;
      unset($day['_approved_leave_credit_minutes']);
      foreach (array_merge($metricKeys,['absence_shortage','annual_leave','sick_leave','unpaid_leave','mission']) as $field) $day[$field]='00:00';
      foreach (['annual_leave_minutes','sick_leave_minutes','unpaid_leave_minutes','mission_minutes','gps_inactive_minutes','internet_inactive_minutes','device_off_union_minutes','absent'] as $field) $day[$field]=0;
      $day['gps_inactive_details']=[];
      $day['internet_inactive_details']=[];
      if (isset($day['data']) && is_array($day['data'])) $day['data']=array_fill_keys($metricKeys,0);
      $day['absence_reason']='خارج از بازه همکاری';
      continue;
    }
    [$jy,$jm,$jd] = array_map('intval', explode('-',$j));
    [$gy,$gm,$gd] = jalali_to_gregorian($jy,$jm,$jd);
    $g = sprintf('%04d-%02d-%02d',$gy,$gm,$gd);
    $next = date('Y-m-d', strtotime($g.' +1 day'));

    $owned = $ownedByDate[$g] ?? [];
    $ownedIds = [];
    foreach ($owned as $r) $ownedIds[(int)$r['id']] = $r;

    $punches = [];
    foreach (($day['punches'] ?? []) as $p) {
      if (isset($ownedIds[(int)($p['id'] ?? 0)])) {
        $record=$ownedIds[(int)$p['id']];
        if(empty($p['method']))$p['method']=$record['method']??null;
        $punches[]=$p;
      }
    }

    // کسری GPS/برنامه برای هر session فقط به تاریخ ورود همان session تعلق دارد.
    // این کار از شکستن یک شیفت شب بین دو روز و نمایش کسری گمراه‌کننده در روز بعد جلوگیری می‌کند.
    if($includeTelemetry){
    $gpsRanges = [];
    $gpsDetails = [];
    foreach ($owned as $attendanceRow) {
      $sessionIn = strtotime((string)($attendanceRow['check_in'] ?? ''));
      $sessionOut = !empty($attendanceRow['check_out']) ? strtotime((string)$attendanceRow['check_out']) : time();
      if (!$sessionIn || !$sessionOut || $sessionOut <= $sessionIn) continue;
      $badRanges = _gps_work_invalid_intervals((int)$userId, $sessionIn, $sessionOut, empty($attendanceRow['check_out']));
      if (!$badRanges) continue;
      foreach ($badRanges as $bad) {
        $rangeA=(int)($bad[0]??0); $rangeB=(int)($bad[1]??0);
        if ($rangeB > $rangeA) $gpsRanges[]=[$rangeA,$rangeB];
      }
    }
    usort($gpsRanges,static fn($a,$b)=>(int)$a[0]<=>(int)$b[0]);
    $gpsInvalidSeconds=0; $gpsStart=null; $gpsEnd=null;
    foreach($gpsRanges as $range) {
      if($gpsStart===null) { $gpsStart=$range[0]; $gpsEnd=$range[1]; continue; }
      if($range[0]<=$gpsEnd) $gpsEnd=max($gpsEnd,$range[1]);
      else { $gpsInvalidSeconds+=max(0,$gpsEnd-$gpsStart); $gpsDetails[]=['start_at'=>date('Y-m-d H:i:s',$gpsStart),'end_at'=>date('Y-m-d H:i:s',$gpsEnd),'minutes'=>(int)ceil(($gpsEnd-$gpsStart)/60),'reason_code'=>'gps_off','reason'=>'ثبت صریح خاموش بودن GPS در سوابق دستگاه','evidence'=>'رویداد gps_off ثبت‌شده']; $gpsStart=$range[0]; $gpsEnd=$range[1]; }
    }
    if($gpsStart!==null) { $gpsInvalidSeconds+=max(0,$gpsEnd-$gpsStart); $gpsDetails[]=['start_at'=>date('Y-m-d H:i:s',$gpsStart),'end_at'=>date('Y-m-d H:i:s',$gpsEnd),'minutes'=>(int)ceil(($gpsEnd-$gpsStart)/60),'reason_code'=>'gps_off','reason'=>'ثبت صریح خاموش بودن GPS در سوابق دستگاه','evidence'=>'رویداد gps_off ثبت‌شده']; }
    usort($gpsDetails,static fn($a,$b)=>strcmp($a['start_at'],$b['start_at']));
    // Admin waiver suppresses the deducted minutes; original GPS evidence remains intact.
    require_once dirname(__DIR__,2).'/lib/GpsWorkIntervals.php';
    $gpsDetails=array_values(array_filter($gpsDetails,static function($detail) use ($userId) {
      return !gps_work_is_waived((int)$userId,(string)$detail['start_at'],(string)$detail['end_at']);
    }));
    $gpsInvalidSeconds=0;
    foreach($gpsDetails as $detail)$gpsInvalidSeconds+=max(0,strtotime($detail['end_at'])-strtotime($detail['start_at']));
    $day['gps_inactive_minutes']=(int)ceil(max(0,$gpsInvalidSeconds)/60);
    if(isset($day['data']) && is_array($day['data']))$day['data']['gps_inactive_minutes']=$day['gps_inactive_minutes'];
    $day['gps_inactive_details']=$gpsDetails;
    require_once dirname(__DIR__,2).'/lib/InternetWorkIntervals.php';
    $internetDetails=internet_work_daily_details((int)$userId,$owned);
    $day['internet_inactive_details']=$internetDetails;
    $day['internet_inactive_minutes']=array_sum(array_column($internetDetails,'minutes'));
    $day['device_off_union_minutes']=work_device_off_union_minutes($gpsDetails,$internetDetails);
    if(isset($day['data'])&&is_array($day['data']))$day['data']['internet_inactive_minutes']=$day['internet_inactive_minutes'];
    }
    $sessions = [];
    foreach ($punches as $p) {
      $in = !empty($p['in_full']) ? strtotime($p['in_full']) : 0;
      $out = !empty($p['out_full']) ? strtotime($p['out_full']) : 0;
      if ($in && $out) {
        [$in,$out] = ShiftCalc::normalizeSessionPair($in,$out);
        if ($out > $in) {
          // Device-off intervals remain visible as separate evidence, not deducted from attendance.
          $sessions[] = ['in'=>$in,'out'=>$out,'clip_start'=>$in,'clip_end'=>$out];
        }
      }
    }

    $shift = _active_user_shift_assignment($userId,$j);
    $dr = ($shift && (($shift['type'] ?? '') === 'advanced'))
      ? _shift_day_row($shift['shift_id'] ?? $shift['id'],$j) : null;
    $isHol = !empty($day['is_holiday']);
    $w = $shift
      ? ShiftCalc::dayWork($shift,$j,$dr,$sessions,$isHol)
      : ['worked'=>0,'in_shift'=>0,'expected'=>0,'overtime'=>0,'shortage'=>0,'night'=>0,'late_in'=>0,'early_out'=>0,'surplus'=>0,'adjusted_ot'=>0];

    $adj = _attendance_adjusted_overtime($userId,$j);
    if ($adj > 0) {
      $use = min((int)$adj,(int)($w['surplus'] ?? 0));
      $w['overtime'] = (int)($w['overtime'] ?? 0) + $use;
      $w['surplus'] = max(0,(int)($w['surplus'] ?? 0) - $use);
      $w['adjusted_ot'] = $use;
    }

    $hm = static fn($m) => sprintf('%02d:%02d',intdiv(max(0,(int)$m),60),max(0,(int)$m)%60);
    // مرخصی تأییدشده باید همان‌طور که در گزارش اصلی محاسبه می‌شود،
    // موظفی را تا سقف مقدار مرخصی پوشش دهد و برای بخش پوشش‌داده‌شده
    // نه کسری کار و نه غیبت تولید شود.
    $annualLeave = max(0, (int)($day['annual_leave_minutes'] ?? 0));
    $sickLeave = max(0, (int)($day['sick_leave_minutes'] ?? 0));
    $unpaidLeave = max(0, (int)($day['unpaid_leave_minutes'] ?? 0));
    $missionLeave = max(0, (int)($day['mission_minutes'] ?? 0));
    $annualText = trim((string)($day['annual_leave'] ?? '00:00'));
    $sickText = trim((string)($day['sick_leave'] ?? '00:00'));
    $unpaidText = trim((string)($day['unpaid_leave'] ?? '00:00'));
    $missionText = trim((string)($day['mission'] ?? '00:00'));
    $toMinutes = static function($v){
      if (preg_match('/^(\d+):(\d{2})$/', (string)$v, $m)) return ((int)$m[1])*60+(int)$m[2];
      return 0;
    };
    $annualLeave = $annualLeave ?: $toMinutes($annualText);
    $sickLeave = $sickLeave ?: $toMinutes($sickText);
    $unpaidLeave = $unpaidLeave ?: $toMinutes($unpaidText);
    $missionLeave = $missionLeave ?: $toMinutes($missionText);
    $approvedExempt = array_key_exists('_approved_leave_credit_minutes',$day)
      ? min(max(0,(int)($w['expected']??0)),max(0,(int)$day['_approved_leave_credit_minutes']))
      : min((int)($w['expected'] ?? 0), $annualLeave + $sickLeave + $unpaidLeave);
    unset($day['_approved_leave_credit_minutes']);
    // ShiftCalc is the single source of duty shortage, including fixed-time
    // late/early gaps and grace. Approved leave reduces it once; mission does not.
    $w['shortage'] = max(0, (int)($w['shortage'] ?? 0) - $approvedExempt);

    $day['punches'] = $punches;
    $day['in_shift'] = $hm($w['in_shift'] ?? 0);
    $day['worked'] = $hm($w['worked'] ?? 0);
    $day['expected'] = $hm($w['expected'] ?? 0);
    $day['late_in'] = $hm($w['late_in'] ?? 0);
    $day['early_out'] = $hm($w['early_out'] ?? 0);
    $day['shortage'] = $hm($w['shortage'] ?? 0);
    $day['night'] = $hm($w['night'] ?? 0);
    $day['overtime'] = $hm($w['overtime'] ?? 0);
    $day['surplus'] = $hm($w['surplus'] ?? 0);
    $day['adjusted_ot'] = $hm($w['adjusted_ot'] ?? 0);
    $day['friday_work'] = $hm($w['friday_work'] ?? $w['friday'] ?? 0);
    $day['holiday_work'] = $hm($w['holiday_work'] ?? $w['holiday'] ?? 0);
    // Synchronize all derived overtime columns with the reclassified owned
    // sessions. Leaving old values here inflated Friday overtime in exports.
    $fri = ShiftCalc::isFriday($j) ? (int)($w['worked'] ?? 0) : 0;
    $hol = ShiftCalc::isFriday($j) ? 0 : (int)($w['holiday_work'] ?? $w['holiday'] ?? 0);
    $regular = ShiftCalc::isFriday($j) ? 0 : (int)($w['overtime'] ?? 0);
    $day['friday_work'] = $hm($fri);
    $day['holiday_work'] = $hm($hol);
    $day['friday_overtime'] = $hm($fri);
    $day['holiday_overtime'] = $hm($hol);
    $day['total_overtime'] = $hm($regular + $fri + $hol);
    $day['holiday_friday_overtime'] = $hm($fri + $hol);
    if (isset($day['data']) && is_array($day['data'])) {
      foreach (['friday_work'=>$fri,'holiday_work'=>$hol,'friday_overtime'=>$fri,
                'holiday_overtime'=>$hol,'total_overtime'=>$regular+$fri+$hol,
                'holiday_friday_overtime'=>$fri+$hol] as $key=>$minutes) $day['data'][$key]=$minutes;
    }
    $day['absent'] = (!$punches && !$isHol && !ShiftCalc::isFriday($j) && (int)($w['expected'] ?? 0) > 0 && $approvedExempt <= 0) ? 1 : 0;
    // در روز غیبت، کل موظفی قبلاً به‌عنوان کسری محاسبه شده است؛
    // بنابراین نباید موظفیِ غیبت دوباره به کسری اضافه شود.
    $day['absence_shortage'] = $hm((int)($w['shortage'] ?? 0));
    if(isset($day['data'])&&is_array($day['data']))foreach($metricKeys as $key)if(isset($w[$key]))$day['data'][$key]=(int)$w[$key];
  }
  unset($day);
  // Replace stale totals with the corrected daily values, preserving each field's format.
  $sumKeys=array_merge($metricKeys,['absence_shortage','gps_inactive_minutes','internet_inactive_minutes','device_off_union_minutes','friday_overtime','holiday_overtime','total_overtime','holiday_friday_overtime']);
  foreach($sumKeys as $key){
    $sum=0;foreach($report['days'] as $entry){$v=$entry[$key]??0;if(is_string($v)&&preg_match('/^(\d+):(\d{2})$/',$v,$m))$sum+=(int)$m[1]*60+(int)$m[2];else $sum+=(int)$v;}
    foreach(['totals','work_totals','summary'] as $section)if(isset($report[$section])&&is_array($report[$section])&&array_key_exists($key,$report[$section])){
      $old=$report[$section][$key];$report[$section][$key]=is_string($old)&&strpos($old,':')!==false?sprintf('%02d:%02d',intdiv($sum,60),$sum%60):$sum;
    }
  }
  if(!$liveOnly){
    $ids=[];foreach($report['days'] as $day)foreach($day['punches']??[] as $p)$ids[]=(int)$p['id'];
    $provenance=attendance_punch_provenance((int)$userId,$ids);
    foreach($report['days'] as &$day)if(isset($day['punches']))foreach($day['punches'] as &$p){
      $p['manual_provenance']=$provenance[(int)$p['id']]??[];
    }
    unset($p,$day);
  }
  return $report;
}
