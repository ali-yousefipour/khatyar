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

$reportHelperStart=strpos($source,'function _absence_report_finding_reasons(');
$reportHelperEnd=strpos($source,'function _absence_report_groups(', $reportHelperStart+1);
if($reportHelperStart===false||$reportHelperEnd===false)throw new RuntimeException('incomplete attendance report helpers not found');
eval(substr($source,$reportHelperStart,$reportHelperEnd-$reportHelperStart));
$lateFinding=['jdate'=>'1405/10/25','shift_mismatch'=>true,'late_in'=>'00:20','early_out'=>'00:00','shift_mismatch_details'=>['دیرکرد ورود فراتر از مهلت مجاز'],'punches'=>[['in_full'=>'2026-01-15 08:20:00','out_full'=>'2026-01-15 16:00:00']]];
$earlyFinding=['jdate'=>'1405/10/26','shift_mismatch'=>true,'late_in'=>'00:00','early_out'=>'00:15','shift_mismatch_details'=>['تعجیل خروج فراتر از مهلت مجاز'],'punches'=>[['in_full'=>'2026-01-16 08:00:00','out_full'=>'2026-01-16 15:45:00']]];
$structuralFinding=['jdate'=>'1405/10/27','shift_mismatch'=>true,'shift_mismatch_details'=>['جلسه خارج از پنجره‌های مجاز شیفت'],'punches'=>[['in_full'=>'2026-01-17 19:00:00','out_full'=>'2026-01-17 20:00:00']]];
checkFinding(_absence_report_finding_reasons($lateFinding,false)===[],'late arrival is omitted when its checkbox is off');
checkFinding(_absence_report_finding_reasons($lateFinding,true)===['تأخیر در ورود'],'late arrival receives its own filter type when enabled');
checkFinding(_absence_report_finding_reasons($earlyFinding,false)===[]&&_absence_report_finding_reasons($earlyFinding,true)===['تعجیل در خروج'],'early departure is hidden by default and filterable when enabled');
checkFinding(_absence_report_finding_reasons($structuralFinding,false)===['عدم انطباق با شیفت'],'structural shift mismatch remains visible with late and early findings disabled');
checkFinding(_absence_report_finding_reasons(['punches'=>[['in_full'=>'2026-01-15 08:00:00','out_full'=>null]]],false)===['خروج ثبت نشده'],'open attendance remains reportable with the optional checkbox off');
checkFinding(_absence_report_finding_reasons(['duplicate_attendance'=>true,'punches'=>[]],false)===['تردد تکراری'],'duplicate attendance remains reportable with the optional checkbox off');
$groupStart=strpos($source,'function _absence_report_groups(');
$groupEnd=strpos($source,'function _absence_report_response(', $groupStart+1);
if($groupStart===false||$groupEnd===false)throw new RuntimeException('incomplete attendance report grouping not found');
eval(substr($source,$groupStart,$groupEnd-$groupStart));
$groupRows=[['user_id'=>9,'name'=>'کاربر آزمون','attendance_details'=>[$lateFinding,$earlyFinding,$structuralFinding]]];
$groupPeople=[9=>['personnel_code'=>'9001']];
$groupDefault=_absence_report_groups($groupRows,$groupPeople,['kind'=>'incomplete']);
$groupEnabled=_absence_report_groups($groupRows,$groupPeople,['kind'=>'incomplete','include_late_early'=>true]);
checkFinding($groupDefault['stats']['days']===1&&$groupDefault['groups'][0]['attendance_details'][0]['finding_reasons']===['عدم انطباق با شیفت'],'grouped report excludes only late and early findings by default');
checkFinding($groupEnabled['stats']['days']===3,'grouped report includes late and early findings only when enabled');
checkFinding(str_contains($source,"\$includeLateEarly=\$_GET['include_late_early']??'0'")&&str_contains($source,"!in_array(\$includeLateEarly,['0','1'],true)"),'API defaults the optional display filter off and validates its values');
checkFinding(str_contains($source,"\$filterLabels['reason']='نوع نقص تردد'")&&str_contains($source,'نمایش تأخیر ورود و تعجیل خروج: فعال'),'Excel export describes the selected finding type and optional display setting');

$shift=['title'=>'شیفت روز','type'=>'simple','segments'=>[['s'=>'08:00','e'=>'16:00','es'=>'08:00','le'=>'16:00']]];
$base=['jdate'=>'1405/10/25','expected'=>'08:00','shortage'=>'00:00','surplus'=>'00:00','late_in'=>'00:00','early_out'=>'00:00'];
$normal=_attendance_finding_day_metadata_for_shift($base+['punches'=>[['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 16:00:00']]],$shift);
checkFinding(!$normal['duplicate_attendance']&&!$normal['shift_mismatch'],'valid scheduled attendance is not flagged');
$outside=_attendance_finding_day_metadata_for_shift(array_replace($base,['shortage'=>'07:00','punches'=>[['in_full'=>'2026-01-15 19:00:00','out_full'=>'2026-01-15 20:00:00']]]),$shift);
checkFinding($outside['shift_mismatch']&&in_array('جلسه خارج از پنجره‌های مجاز شیفت',$outside['shift_mismatch_details'],true),'attendance outside shift window is reported');
$late=_attendance_finding_day_metadata_for_shift(array_replace($base,['late_in'=>'00:20','shortage'=>'00:20','punches'=>[['in_full'=>'2026-01-15 08:20:00','out_full'=>'2026-01-15 16:00:00']]]),$shift);
checkFinding(!$late['shift_mismatch']&&_absence_report_finding_reasons($late,false)===[]&&_absence_report_finding_reasons($late,true)===['تأخیر در ورود'],'minor late arrival stays out of shift mismatch but remains separately filterable');
$earlyOut=_attendance_finding_day_metadata_for_shift(array_replace($base,['early_out'=>'00:15','shortage'=>'00:15','punches'=>[['in_full'=>'2026-01-15 08:00:00','out_full'=>'2026-01-15 15:45:00']]]),$shift);
checkFinding(!$earlyOut['shift_mismatch']&&_absence_report_finding_reasons($earlyOut,true)===['تعجیل در خروج'],'minor early departure remains a separate optional finding');
$fiveHourShift=['title'=>'شیفت ۸ تا ۱۳','type'=>'simple','segments'=>[['s'=>'08:00','e'=>'13:00']]];
$earlyAndLate=_attendance_finding_day_metadata_for_shift(['jdate'=>'1405/10/25','expected'=>'05:00','shortage'=>'00:00','surplus'=>'00:33','late_in'=>'00:00','early_out'=>'00:00','punches'=>[['in_full'=>'2026-01-15 07:30:00','out_full'=>'2026-01-15 13:30:00']]],$fiveHourShift);
checkFinding(!$earlyAndLate['shift_mismatch'],'early arrival and late departure with no significant excess are not shift mismatch');
$largeShortage=_attendance_finding_day_metadata_for_shift(['jdate'=>'1405/10/25','expected'=>'05:00','shortage'=>'03:00','surplus'=>'00:00','late_in'=>'02:00','early_out'=>'01:00','punches'=>[['in_full'=>'2026-01-15 10:00:00','out_full'=>'2026-01-15 12:00:00']]],$fiveHourShift);
checkFinding($largeShortage['shift_mismatch']&&str_contains(implode(' ',$largeShortage['shift_mismatch_details']),'کسری کار 03:00'),'large edge deviation with significant shortage is a shift mismatch');
$largeSurplus=_attendance_finding_day_metadata_for_shift(['jdate'=>'1405/10/25','expected'=>'05:00','shortage'=>'00:00','surplus'=>'02:33','late_in'=>'00:00','early_out'=>'00:00','punches'=>[['in_full'=>'2026-01-15 06:00:00','out_full'=>'2026-01-15 14:00:00']]],$fiveHourShift);
checkFinding($largeSurplus['shift_mismatch']&&str_contains(implode(' ',$largeSurplus['shift_mismatch_details']),'مازاد حضور 02:33'),'large edge deviation with significant surplus is a shift mismatch');
$largeDeviationSmallSurplus=_attendance_finding_day_metadata_for_shift(['jdate'=>'1405/10/25','expected'=>'05:00','shortage'=>'00:00','surplus'=>'00:30','late_in'=>'00:00','early_out'=>'00:00','punches'=>[['in_full'=>'2026-01-15 06:00:00','out_full'=>'2026-01-15 13:00:00']]],$fiveHourShift);
checkFinding(!$largeDeviationSmallSurplus['shift_mismatch'],'large clock deviation alone without significant shortage or surplus is not a shift mismatch');
$openShiftSession=_attendance_finding_day_metadata_for_shift(['jdate'=>'1405/10/25','expected'=>'05:00','shortage'=>'00:00','surplus'=>'01:00','late_in'=>'00:00','early_out'=>'00:00','punches'=>[['in_full'=>'2026-01-15 06:00:00','out_full'=>null]]],$fiveHourShift);
checkFinding(!$openShiftSession['shift_mismatch'],'an open attendance session is not finalized as a shift mismatch');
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
checkFinding(str_contains($monthlySource,"'surplus'=>_hm_min(\$w['surplus']??0)"),'incomplete report receives canonical daily surplus minutes');
checkFinding(str_contains($monthlySource,'if (!$dayShift) {')&&str_contains($monthlySource,'_attendance_finding_day_metadata_for_shift($findingDay,null,null)')&&str_contains($monthlySource,"\$findingDay['effective_shift_title']='بدون شیفت';"),'unassigned-shift punches remain visible and clearly labeled');
checkFinding(str_contains($monthlySource,"'absence_shortage'=>_hm_min(\$dayAbsent)"),'daily absence details preserve leave-adjusted shortage');

$panel=file_get_contents(__DIR__.'/../tools/panel_source.jsx');
checkFinding(str_contains($panel,"const defaultStart=kind==='absent'&&start>absenceEnd?absenceEnd:start;"),'absence default remains a valid range on the first day of a month');
checkFinding(str_contains($panel,'const yesterday=previousJalaliDay(today);'),'absence default derives yesterday from the current Jalali date');
checkFinding(str_contains($panel,"if(kind==='absent'&&startDate>endDate)startDate=new Date(endDate);"),'month shortcut remains valid when there are no completed current-month days');
checkFinding(str_contains($panel,"['incomplete','ترددهای ناقص'],['absent','گزارش‌گیری غایبین']")&&str_contains($panel,'onClick={()=>openDetail(person,day)}')&&str_contains($panel,'onKeyDown={event=>rowKeyDown(event,person,day)}')&&str_contains($panel,'const openDetail=(person,day)=>')&&str_contains($panel,'initialFrom={detail.jdate||applied?.from||from}')&&str_contains($panel,'initialTo={detail.jdate||applied?.to||to}')&&str_contains($panel,'initialDetailDate={detail.jdate}')&&str_contains($panel,'if(day)setOpenDay(String(day.jdate||day.date||initialDetailDate))'),'each incomplete or absent finding opens that person and date in the attendance detail modal');
checkFinding(str_contains($panel,"if(punches.some(p=>!p.out_full))reasons.push('خروج ثبت نشده')"),'an open punch remains an incomplete finding even without a shift');
checkFinding(str_contains($panel,"include_late_early:'0'")&&str_contains($panel,"checked:filters.include_late_early==='1'")&&str_contains($panel,"'نوع نقص تردد'"),'late and early attendance filter is explicit and off by default');
checkFinding(str_contains($panel,"role_ids:[]")&&str_contains($panel,"checked:selectedRoleIds.includes(String(item.id))")&&str_contains($panel,"q.set(key,value.join(','))")&&str_contains($source,'_absence_report_role_matches((int)$person[\'role_id\']'),'multiple role checkboxes are serialized and applied to the full server-side report');
checkFinding(str_contains($panel,"'aria-expanded':filtersOpen")&&str_contains($panel,"'aria-controls':'ag-filter-panel-'+kind")&&str_contains($panel,"'جمع‌کردن فیلترها'")&&str_contains($panel,"'نمایش فیلترها'"),'filter panel can be collapsed accessibly while retaining a summary');
checkFinding(str_contains($panel,'const loadWizardPage=async page=>')&&str_contains($panel,'wizardPages.current')&&str_contains($source,'function _absence_report_groups('),'wizard loads filtered results sequentially by report page');
$wizardStart=strpos($panel,'const wizardItemsFor=');
$wizardEnd=strpos($panel,'const locked=',$wizardStart);
if($wizardStart===false||$wizardEnd===false)throw new RuntimeException('incomplete attendance wizard not found');
$wizardSource=substr($panel,$wizardStart,$wizardEnd-$wizardStart);
checkFinding(str_contains($panel,'const wizardGuidance=')&&str_contains($panel,'گام‌های پیشنهادی بررسی')&&str_contains($panel,'این ویزارد فقط راهنمای بررسی انسانی است')&&str_contains($panel,'مشاهده جزئیات تردد'),'wizard provides issue-specific guidance and links to the human attendance detail');
checkFinding(str_contains($panel,'پیشروی در فهرست روزهای دارای مغایرت')&&str_contains($panel,'نمایش جمع‌بندی')&&str_contains($panel,'به انتهای فهرست رسیدید')&&str_contains($panel,'wizard.totalCases'),'wizard shows filtered-list progress and a completion summary');
checkFinding(str_contains($wizardSource,"GET('/admin/shift-report/range?'+query(page))")&&!str_contains($wizardSource,"SEND('POST'")&&!str_contains($wizardSource,"SEND(\"POST\""),'wizard remains read-only and obtains cases through the existing filtered report');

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
