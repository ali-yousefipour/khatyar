<?php
// Exercise the real aggregation and workbook helpers without connecting to production.
require_once __DIR__.'/../lib/ShiftCalc.php';
require_once __DIR__.'/../lib/XlsxWriter.php';
$source=file_get_contents(__DIR__.'/../lib/routes.php');
function extractAbsence($source,$name,$next){
  $start=strpos($source,'function '.$name.'(');
  $end=strpos($source,'function '.$next.'(',$start+1);
  if($start===false||$end===false)throw new RuntimeException('missing '.$name);
  eval(substr($source,$start,$end-$start));
}
function _app_jdate_from_time($value){return '1405/09/25';}
extractAbsence($source,'_app_en_digits','_app_client_time');
extractAbsence($source,'_absence_report_parse_role_ids','_absence_report_finding_reasons');
extractAbsence($source,'_absence_report_finding_reasons','_absence_report_groups');
extractAbsence($source,'_absence_report_groups','_absence_report_response');
extractAbsence($source,'_absence_report_workbook','_absence_report_export');
function verifyAbsence($condition,$label){if(!$condition)throw new RuntimeException($label);echo "PASS $label\n";}
verifyAbsence(_absence_report_parse_role_ids('3,1,3')===[3,1],'multi-role filter parses positive ids and removes duplicates');
verifyAbsence(_absence_report_parse_role_ids('')===[],'empty multi-role filter leaves all roles included');
verifyAbsence(_absence_report_parse_role_ids('1,,2')===null&&_absence_report_parse_role_ids('-2,3')===null&&_absence_report_parse_role_ids(['1','2'])===null,'invalid multi-role filters are rejected');
verifyAbsence(_absence_report_role_matches(3,0,[2,3])&&!_absence_report_role_matches(4,0,[2,3])&&!_absence_report_role_matches(3,4,[2,3]),'multi-role filter matches any selected role while legacy single-role filtering remains compatible');
$day=static fn($date,$absent=1,$shift='روز')=>['jdate'=>$date,'absent'=>$absent,'effective_shift_title'=>$shift,'expected'=>'08:00','shortage'=>'00:00','surplus'=>'00:00','worked'=>'00:00','late_in'=>'00:00','early_out'=>'00:00','punches'=>[],'absence_shortage'=>'08:00'];
$rows=[
 ['user_id'=>1,'name'=>'=SUM(1+1)','role'=>'بازرس','attendance_details'=>[$day('1405/09/04'),$day('1405-09-04'),$day('1405/09/06',1,'شب'),$day('1405/09/07',0)]],
 ['user_id'=>2,'name'=>'=SUM(1+1)','attendance_details'=>[$day('1405/09/06')]],
 ['user_id'=>3,'name'=>'بدون غیبت','attendance_details'=>[$day('1405/09/06',0)]],
 ['user_id'=>4,'name'=>'خارج از دامنه','attendance_details'=>[$day('1405/09/06')]]
];
$people=[1=>['personnel_code'=>'001','zone_name'=>'الف','line'=>'۵','location'=>'ایستگاه'],2=>['personnel_code'=>'002'],3=>[]];
$filters=['name'=>'','personnel_code'=>'','line'=>'','location'=>'','shift'=>'','min_days'=>0,'max_days'=>366,'sort'=>'desc'];
$report=_absence_report_groups($rows,$people,$filters);
verifyAbsence($report['stats']===['people'=>2,'days'=>3,'single'=>1,'multiple'=>1,'max'=>2],'unique people and days, duplicate names, excluded identities');
verifyAbsence(array_column($report['groups'],'user_id')===[1,2],'descending and stable identity order');
verifyAbsence(count($report['groups'][0]['attendance_details'])===3,'duplicate date details preserved');
verifyAbsence($report['groups'][0]['first_absence']==='1405/09/04'&&$report['groups'][0]['last_absence']==='1405/09/06','first and last absence');
verifyAbsence(array_column(_absence_report_groups($rows,$people,array_replace($filters,['sort'=>'asc']))['groups'],'user_id')===[2,1],'ascending order');
verifyAbsence(_absence_report_groups($rows,$people,array_replace($filters,['min_days'=>2]))['stats']['people']===1,'minimum days');
verifyAbsence(_absence_report_groups($rows,$people,array_replace($filters,['max_days'=>1]))['stats']['days']===1,'maximum days');
verifyAbsence(_absence_report_groups($rows,$people,array_replace($filters,['personnel_code'=>'۰۰۱','line'=>'5','shift'=>'شب']))['stats']['days']===1,'normalized filters and effective shift');
verifyAbsence(_absence_report_groups($rows,$people,array_replace($filters,['name'=>'ناشناخته']))['stats']['people']===0,'empty report');
[$a,$b]=_absence_report_workbook($report,'1405-09-01','1405-09-24',$filters);
$path=XlsxWriter::outputTwoSheets($a,$b,'absence.xlsx','خلاصه غیبت پرسنل','جزئیات روزهای غیبت',true);
try{
 $zip=new ZipArchive();verifyAbsence($zip->open($path)===true,'real XLSX opens');
 $book=$zip->getFromName('xl/workbook.xml');$one=$zip->getFromName('xl/worksheets/sheet1.xml');$two=$zip->getFromName('xl/worksheets/sheet2.xml');
 verifyAbsence(str_contains($book,'خلاصه غیبت پرسنل')&&str_contains($book,'جزئیات روزهای غیبت'),'two named sheets');
 verifyAbsence(str_contains($one,'001')&&str_contains($one,'=SUM(1+1)')&&!str_contains($one,'<f>')&&!str_contains($two,'<f>'),'identifiers and formula-like values are text');
 verifyAbsence(str_contains($one,'<v>2</v>')&&str_contains($one,'<v>3</v>'),'numeric statistics');
 verifyAbsence(str_contains($one,'rightToLeft="1"')&&str_contains($two,'rightToLeft="1"')&&str_contains($one,'autoFilter')&&str_contains($two,'autoFilter')&&str_contains($one,'state="frozen"'),'RTL, filters and freeze');
 verifyAbsence(str_contains($one,'شیفت‌های مؤثر دوره')&&str_contains($one,'روز،شب')&&str_contains($two,'شیفت مؤثر کاربر')&&str_contains($two,'شرح دقیق ایراد تردد')&&str_contains($two,'موظفی روزانه'),'professional absence workbook includes user shifts and daily attendance context');
 verifyAbsence(str_contains($two,'این روز در گزارش کارکرد به‌عنوان غیبت ثبت شده است')&&str_contains($two,'هیچ ورود یا خروجی برای این روز ثبت نشده است')&&str_contains($two,'کسری روزانه پس از تعدیلات ثبت‌شده'),'each absence row explains the recorded absence and adjusted daily deficit');
 verifyAbsence(str_contains($one,'سازمان مدیریت و نظارت بر تاکسیرانی شهرداری مشهد')&&str_contains($two,'تاریخ و برنامهٔ شیفت')&&str_contains($two,'rightToLeft="1"'),'organizational headings and grouped detail headers');
 $zip->close();
}finally{@unlink($path);}

$findings=[
 ['user_id'=>1,'name'=>'هم‌نام','attendance_details'=>[
  $day('1405/09/01',1),
  array_replace($day('1405/09/02',0,'شیفت ۸ تا ۱۶'),['shortage'=>'03:00','worked'=>'05:00','shift_mismatch'=>true,'shift_mismatch_details'=>['جلسه خارج از پنجره‌های مجاز شیفت','کسری کار 03:00'],'shift_segments'=>[['s'=>'08:00','e'=>'16:00']]]),
  array_replace($day('1405/09/03',0,'شیفت ۸ تا ۱۶'),['shortage'=>'02:00','worked'=>'06:00','punches'=>[['in_full'=>'2026-11-24 08:00:00','out_full'=>null]],'shift_segments'=>[['s'=>'08:00','e'=>'16:00']],'duplicate_attendance'=>true]),
  array_replace($day('1405/09/03',0,'شیفت ۸ تا ۱۶'),['punches'=>[['out_full'=>null]]]),
  array_replace($day('1405/09/04',0,'شیفت دوپاره'),['punches'=>[['in_full'=>'2026-11-24 08:00:00','out_full'=>'2026-11-24 10:00:00'],['in_full'=>'2026-11-24 10:00:00','out_full'=>'2026-11-24 11:00:00']],'shift_segments'=>[['s'=>'08:00','e'=>'16:00']]])
 ]],
 ['user_id'=>2,'name'=>'هم‌نام','attendance_details'=>[array_replace($day('1405/09/02',0),['punches'=>[['out_full'=>null]]])]]
];
$incompleteFilters=array_replace($filters,['kind'=>'incomplete','reason'=>'']);
$report=_absence_report_groups($findings,$people,$incompleteFilters);
verifyAbsence($report['stats']===['people'=>2,'days'=>4,'single'=>1,'multiple'=>1,'max'=>3],'incomplete findings grouped by identity and unique date, absence alone excluded');
verifyAbsence(count($report['groups'][0]['attendance_details'])===4,'all incomplete details preserved');
verifyAbsence($report['groups'][0]['attendance_details'][1]['finding_reasons']===['خروج ثبت نشده','تردد تکراری'],'multiple reasons preserved on one day');
verifyAbsence(_absence_report_groups($findings,$people,array_replace($incompleteFilters,['reason'=>'خروج ثبت نشده']))['stats']['days']===2,'reason filter and distinct days');
verifyAbsence(_absence_report_groups($findings,$people,array_replace($incompleteFilters,['reason'=>'تردد تکراری']))['stats']['days']===2,'duplicate reason including segment overcount');
[$a,$b]=_absence_report_workbook($report,'1405-09-01','1405-09-24',$incompleteFilters);
$path=XlsxWriter::outputTwoSheets($a,$b,'incomplete.xlsx','خلاصه ترددهای ناقص','جزئیات مغایرت تردد',true);
try{
 $zip=new ZipArchive();verifyAbsence($zip->open($path)===true,'incomplete workbook opens');
 $one=$zip->getFromName('xl/worksheets/sheet1.xml');$two=$zip->getFromName('xl/worksheets/sheet2.xml');
 verifyAbsence(str_contains($one,'روزهای دارای مغایرت')&&str_contains($two,'خروج ثبت نشده')&&str_contains($two,'تردد تکراری')&&str_contains($two,'عدم انطباق با شیفت')&&str_contains($two,'جلسه خارج از پنجره‌های مجاز شیفت'),'incomplete workbook retains reasons and details');
 verifyAbsence(str_contains($two,'شرح دقیق ایراد تردد')&&str_contains($two,'شیفت ۸ تا ۱۶')&&str_contains($two,'بازهٔ کاری شیفت')&&str_contains($two,'تعداد جلسات'),'incomplete detail includes effective user shift and session context');
 verifyAbsence(str_contains($two,'ورود جلسهٔ ۱ در ۱۴۰۵/۰۹/۲۵ ۰۸:۰۰ خروج ثبت نشده است')&&str_contains($two,'جزئیات همهٔ جلسات')&&str_contains($two,'در برابر ۱ بازهٔ تعریف‌شدهٔ شیفت'),'missing checkout and repeated attendance rows contain exact timestamps and supporting counts');
 verifyAbsence(str_contains($two,'موظفی روزانه: ۰۸:۰۰')&&str_contains($two,'کسری ثبت‌شده: ۰۲:۰۰')&&str_contains($two,'مازاد حضور'),'incomplete explanations show expected work and actual daily balance');
 $detailRowCount=0;foreach($report['groups'] as $group)$detailRowCount+=count($group['attendance_details']);
 $allRowsHaveExplanation=true;
 for($excelRow=6;$excelRow<6+$detailRowCount;$excelRow++){
  if(!preg_match('/<c r="O'.$excelRow.'"[^>]*t="inlineStr"><is><t[^>]*>(.*?)<\/t><\/is><\/c>/s',$two,$cell)||trim(html_entity_decode($cell[1],ENT_QUOTES|ENT_XML1,'UTF-8'))===''){$allRowsHaveExplanation=false;break;}
 }
 verifyAbsence($allRowsHaveExplanation,'every incomplete attendance data row has a nonempty exact explanation cell');
 $book=$zip->getFromName('xl/workbook.xml');
 verifyAbsence(str_contains($book,'&apos;جزئیات مغایرت تردد&apos;!$1:$5'),'second sheet repeats grouped and column headers when printed');
 $zip->close();
}finally{@unlink($path);}

$lateEarlyDays=[
 array_replace($day('1405/09/10',0,'شیفت صبح'),['late_in'=>'00:20','shortage'=>'00:20','shift_mismatch'=>true,'shift_mismatch_details'=>['دیرکرد ورود فراتر از مهلت مجاز'],'punches'=>[['in_full'=>'2026-11-24 08:20:00','out_full'=>'2026-11-24 16:00:00']],'shift_segments'=>[['s'=>'08:00','e'=>'16:00']]]),
 array_replace($day('1405/09/11',0,'شیفت صبح'),['early_out'=>'00:15','shortage'=>'00:15','shift_mismatch'=>true,'shift_mismatch_details'=>['تعجیل خروج فراتر از مهلت مجاز'],'punches'=>[['in_full'=>'2026-11-25 08:00:00','out_full'=>'2026-11-25 15:45:00']],'shift_segments'=>[['s'=>'08:00','e'=>'16:00']]]),
];
$lateEarlyReport=_absence_report_groups([['user_id'=>1,'name'=>'کاربر آزمون','attendance_details'=>$lateEarlyDays]],$people,array_replace($incompleteFilters,['include_late_early'=>true]));
[$a,$b]=_absence_report_workbook($lateEarlyReport,'1405-09-01','1405-09-24',array_replace($incompleteFilters,['include_late_early'=>true]));
$path=XlsxWriter::outputTwoSheets($a,$b,'late-early.xlsx','خلاصه ترددهای ناقص','جزئیات مغایرت تردد',true);
try{
 $zip=new ZipArchive();verifyAbsence($zip->open($path)===true,'late and early attendance workbook opens');
 $two=$zip->getFromName('xl/worksheets/sheet2.xml');
 verifyAbsence(str_contains($two,'تأخیر در ورود')&&str_contains($two,'تأخیر ورود ثبت‌شده: ۰۰:۲۰')&&str_contains($two,'تعجیل خروج ثبت‌شده: ۰۰:۱۵'),'late and early findings show their exact recorded durations');
 $zip->close();
}finally{@unlink($path);}
