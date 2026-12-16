<?php
class ShiftCalc {
  static function normJdate($value){$value=str_replace('-','/',(string)$value);return preg_match('/^\d{4}\/\d{2}\/\d{2}$/',$value)?$value:null;}
  static function jdateToTs($value){return strtotime('2026-01-15 00:00:00');}
  static function daySegments($shift,$jdate,$dayRow=null){return $shift['segments']??[];}
  static function segmentWindow($segment,$base){$date=date('Y-m-d',$base);$start=strtotime($date.' '.($segment['s']??'00:00'));$end=strtotime($date.' '.($segment['e']??'00:00'));return $start!==false&&$end!==false?[$start,$end]:null;}
  static function normalizeSessionPair($in,$out){return [$in,$out];}
  static function overlapMinutes($a,$b,$c,$d){return max(0,(int)floor((min($b,$d)-max($a,$c))/60));}
}
class IranCalendar {static function monthLength($year,$month){return $month===1?31:30;}}
function _shift_day_row($id,$date){return null;}
function j_to_ts($value){return match($value){'1400/01/01'=>strtotime('-1 day'),'1405/01/01'=>strtotime('+5 days'),'1410/01/01'=>strtotime('+30 days'),default=>null};}
function checkFinding($condition,$name){if(!$condition)throw new RuntimeException($name);echo "PASS $name\n";}

$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function _attendance_finding_segments(');
$end=strpos($source,'function _attendance_finding_day_metadata(', $start+1);
if($start===false||$end===false)throw new RuntimeException('attendance finding helpers not found');
eval(substr($source,$start,$end-$start));

$shift=['title'=>'شیفت روز','type'=>'simple','segments'=>[['s'=>'08:00','e'=>'16:00','es'=>'08:00','le'=>'16:00']]];
$base=['jdate'=>'1405/10/25','expected'=>'08:00','late_in'=>'00:00','early_out'=>'00:00'];
$normal=_attendance_finding_day_metadata_for_shift($base+['punches'=>[['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 16:00:00']]],$shift);
checkFinding(!$normal['duplicate_attendance']&&!$normal['shift_mismatch'],'valid scheduled attendance is not flagged');
$outside=_attendance_finding_day_metadata_for_shift($base+['punches'=>[['in_full'=>'2026-01-15 19:00:00','out_full'=>'2026-01-15 20:00:00']]],$shift);
checkFinding($outside['shift_mismatch']&&in_array('جلسه خارج از پنجره‌های مجاز شیفت',$outside['shift_mismatch_details'],true),'attendance outside shift window is reported');
$late=_attendance_finding_day_metadata_for_shift(array_replace($base,['late_in'=>'00:20','punches'=>[['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 16:00:00']]]),$shift);
checkFinding($late['shift_mismatch'],'late arrival beyond grace is reported');
$extra=_attendance_finding_day_metadata_for_shift($base+['punches'=>[
  ['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 10:00:00'],
  ['in_full'=>'2026-01-15 12:00:00','out_full'=>'2026-01-15 16:00:00'],
]],$shift);
checkFinding($extra['duplicate_attendance']&&$extra['attendance_session_count']===2,'more sessions than scheduled segments are reported as duplicate');
$duplicate=_attendance_finding_day_metadata_for_shift($base+['punches'=>[
  ['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 10:00:00'],
  ['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 10:00:00'],
]],['title'=>'شیفت دوپاره','type'=>'simple','segments'=>[['s'=>'08:00','e'=>'12:00'],['s'=>'13:00','e'=>'16:00']]]);
checkFinding($duplicate['duplicate_attendance'],'identical repeated check-in is reported even on split shifts');
$sameSegment=_attendance_finding_day_metadata_for_shift($base+['punches'=>[
  ['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 09:00:00'],
  ['in_full'=>'2026-01-15 10:00:00','out_full'=>'2026-01-15 11:00:00'],
]],['title'=>'شیفت دوپاره','type'=>'simple','segments'=>[['s'=>'08:00','e'=>'12:00'],['s'=>'13:00','e'=>'16:00']]]);
checkFinding($sameSegment['duplicate_attendance'],'multiple sessions assigned to one split-shift segment are reported');
$offDay=_attendance_finding_day_metadata_for_shift(array_replace($base,['expected'=>'00:00','punches'=>[['in_full'=>'2026-01-15 09:00:00','out_full'=>'2026-01-15 10:00:00']]]),['title'=>'روز آزاد','type'=>'simple','segments'=>[]]);
checkFinding(!$offDay['shift_mismatch']&&!$offDay['duplicate_attendance'],'a complete punch on a no-duty day is not reported as incomplete');
$offDaySessions=_attendance_finding_day_metadata_for_shift(array_replace($base,['expected'=>'00:00','punches'=>[
  ['in_full'=>'2026-01-15 09:00:00','out_full'=>'2026-01-15 10:00:00'],
  ['in_full'=>'2026-01-15 12:00:00','out_full'=>'2026-01-15 13:00:00'],
]]),['title'=>'روز آزاد','type'=>'simple','segments'=>[]]);
checkFinding(!$offDaySessions['shift_mismatch']&&!$offDaySessions['duplicate_attendance'],'multiple completed sessions without a scheduled shift are not treated as an over-count');
$automatic=['title'=>'شیفت خودکار','type'=>'auto','segments'=>[]];
$automaticSessions=_attendance_finding_day_metadata_for_shift(array_replace($base,['expected'=>'07:33','punches'=>[
  ['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 11:00:00'],
  ['in_full'=>'2026-01-15 12:00:00','out_full'=>'2026-01-15 16:00:00'],
]]),$automatic);
checkFinding(!$automaticSessions['shift_mismatch']&&!$automaticSessions['duplicate_attendance'],'duration-only automatic shift accepts multiple sessions without fixed windows');
$automaticDuplicate=_attendance_finding_day_metadata_for_shift(array_replace($base,['expected'=>'07:33','punches'=>[
  ['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 11:00:00'],
  ['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 11:00:00'],
]]),$automatic);
checkFinding($automaticDuplicate['duplicate_attendance']&&!$automaticDuplicate['shift_mismatch'],'an identical repeated check-in is still reported for an automatic shift');
$automaticOffDay=_attendance_finding_day_metadata_for_shift(array_replace($base,['expected'=>'00:00','punches'=>[['in_full'=>'2026-01-15 09:00:00','out_full'=>'2026-01-15 10:00:00']]]),$automatic);
checkFinding(!$automaticOffDay['shift_mismatch'],'a completed punch on an automatic no-duty day is not incomplete');
$noShift=_attendance_finding_day_metadata_for_shift($base+['punches'=>[['in_full'=>'2026-01-15 09:00:00','out_full'=>'2026-01-15 10:00:00']]],null);
checkFinding(!$noShift['shift_mismatch']&&!$noShift['duplicate_attendance'],'a complete punch without an effective shift is not reported');
$noShiftDuplicate=_attendance_finding_day_metadata_for_shift($base+['punches'=>[
  ['in_full'=>'2026-01-15 09:00:00','out_full'=>'2026-01-15 10:00:00'],
  ['in_full'=>'2026-01-15 09:00:00','out_full'=>'2026-01-15 10:00:00'],
]],null);
checkFinding($noShiftDuplicate['duplicate_attendance']&&!$noShiftDuplicate['shift_mismatch'],'an exact repeated check-in remains reportable without a shift');

$monthlyStart=strpos($source,'function _shift_month_report_impl(');
$monthlyEnd=strpos($source,'// مجوز مستقل گزارش کارکرد ماهانه', $monthlyStart);
if($monthlyStart===false||$monthlyEnd===false)throw new RuntimeException('monthly report implementation not found');
$monthlySource=substr($source,$monthlyStart,$monthlyEnd-$monthlyStart);
checkFinding(str_contains($monthlySource,'if ($lastDay > 0 && !$includeAttendanceDetails)'),'finding requests skip duplicate canonical daily reconciliation');
checkFinding(str_contains($monthlySource,'if (!$dayShift) {')&&str_contains($monthlySource,'_attendance_finding_day_metadata_for_shift($findingDay,null,null)')&&str_contains($monthlySource,"\$findingDay['effective_shift_title']='بدون شیفت';"),'unassigned-shift punches remain visible and clearly labeled');
checkFinding(str_contains($monthlySource,"'absence_shortage'=>_hm_min(\$dayAbsent)"),'daily absence details preserve leave-adjusted shortage');

$panel=file_get_contents(__DIR__.'/../tools/panel_source.jsx');
checkFinding(str_contains($panel,"const defaultStart=kind==='absent'&&start>absenceEnd?absenceEnd:start;"),'absence default remains a valid range on the first day of a month');
checkFinding(str_contains($panel,'const yesterday=previousJalaliDay(today);'),'absence default derives yesterday from the current Jalali date');
checkFinding(str_contains($panel,"if(kind==='absent'&&startDate>endDate)startDate=new Date(endDate);"),'month shortcut remains valid when there are no completed current-month days');
checkFinding(str_contains($panel,"['incomplete','ترددهای ناقص'],['absent','گزارش‌گیری غایبین']")&&str_contains($panel,'onClick={()=>openDetail(person,day)}')&&str_contains($panel,'onKeyDown={event=>rowKeyDown(event,person,day)}')&&str_contains($panel,'const openDetail=(person,day)=>')&&str_contains($panel,'initialFrom={detail.jdate||applied?.from||from}')&&str_contains($panel,'initialTo={detail.jdate||applied?.to||to}')&&str_contains($panel,'initialDetailDate={detail.jdate}')&&str_contains($panel,'if(day)setOpenDay(String(day.jdate||day.date||initialDetailDate))'),'each incomplete or absent finding opens that person and date in the attendance detail modal');
checkFinding(str_contains($panel,"if(punches.some(p=>!p.out_full))reasons.push('خروج ثبت نشده')"),'an open punch remains an incomplete finding even without a shift');

$expiryStart=strpos($source,'function _my_expiring_validity_status(');
$expiryEnd=strpos($source,"route('GET', '/api/my/expiring'",$expiryStart);
if($expiryStart===false||$expiryEnd===false)throw new RuntimeException('expiry status helper not found');
eval(substr($source,$expiryStart,$expiryEnd-$expiryStart));
checkFinding(_my_expiring_validity_status(null)==='فاقد اعتبار','missing validity date receives a Persian status');
checkFinding(_my_expiring_validity_status('1405/13/01')==='تاریخ نامعتبر','out-of-calendar dates are identified');
checkFinding(_my_expiring_validity_status('1400/01/01')==='منقضی','expired validity is identified');
checkFinding(_my_expiring_validity_status('1405/01/01')==='رو به انقضا','near-term validity is identified');
checkFinding(_my_expiring_validity_status('1410/01/01')==='معتبر','later validity remains classified as valid');
echo "PASS attendance findings regression checks\n";
