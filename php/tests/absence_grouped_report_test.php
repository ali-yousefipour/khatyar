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
extractAbsence($source,'_absence_report_groups','_absence_report_response');
extractAbsence($source,'_absence_report_workbook','_absence_report_export');
function verifyAbsence($condition,$label){if(!$condition)throw new RuntimeException($label);echo "PASS $label\n";}
$day=static fn($date,$absent=1,$shift='روز')=>['jdate'=>$date,'absent'=>$absent,'effective_shift_title'=>$shift,'expected'=>'08:00','punches'=>[],'absence_shortage'=>'08:00'];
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
 $zip->close();
}finally{@unlink($path);}
