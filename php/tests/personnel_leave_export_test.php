<?php
require_once __DIR__.'/../lib/XlsxWriter.php';
function fa_datetime($value){return '1405/09/24 12:45:00';}
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function _personnel_leave_report_status_title(');
$end=strpos($source,"route('GET', '/api/admin/personnel-leave-report'",$start);
if($start===false||$end===false)throw new RuntimeException('leave export helpers not found');
$helpers=str_replace('__DIR__',var_export(dirname(__DIR__).'/lib',true),substr($source,$start,$end-$start));
eval($helpers);
function leaveExportCheck($condition,$name){if(!$condition)throw new RuntimeException($name);echo "PASS $name\n";}

leaveExportCheck(_personnel_leave_report_status_title('pending')==='در انتظار بررسی','pending request status is Persian');
leaveExportCheck(_personnel_leave_report_status_title('approved')==='تأییدشده','approved request status is Persian');
leaveExportCheck(_personnel_leave_report_status_title('canceled')===_personnel_leave_report_status_title('cancelled'),'both cancellation spellings share one Persian label');
leaveExportCheck(_personnel_leave_report_calculation_status_title('missing_carry_snapshot')==='ماندهٔ پایان سال قبل برای بررسی انتقال ثبت نشده؛ انتقال صفر لحاظ شد','calculation warning is localized');
leaveExportCheck(_personnel_leave_report_export_minutes(-75)==='−۰۱:۱۵','minute formatting preserves sign and minute precision');
leaveExportCheck(_personnel_leave_report_export_service(['current_annual_service_months'=>14])==='۱ سال و ۲ ماه','service duration uses Persian digits');

$first=_personnel_leave_report_export_writer(['نام','وضعیت'],[['آزمایشی','در انتظار بررسی']],'گزارش مرخصی','دورهٔ مبنا: ۱۴۰۵/۰۹','تاریخ محاسبه: ۱۴۰۵/۰۹/۲۴',[0=>24,1=>20]);
$second=_personnel_leave_report_export_writer(['بخش','وضعیت'],[['اثرگذار بر مانده','تأییدشده']],'جزئیات درخواست‌ها','پرسنل: آزمایشی','تعداد ردیف: ۱',[0=>28,1=>20]);
$first->setTextCol(0);
$path=XlsxWriter::outputTwoSheets($first,$second,'leave-test.xlsx','خلاصه','درخواست‌ها',true);
try{
  $zip=new ZipArchive();if($zip->open($path)!==true)throw new RuntimeException('invalid two-sheet workbook');
  $book=$zip->getFromName('xl/workbook.xml');$firstSheet=$zip->getFromName('xl/worksheets/sheet1.xml');$secondSheet=$zip->getFromName('xl/worksheets/sheet2.xml');$styles=$zip->getFromName('xl/styles.xml');
  $types=$zip->getFromName('[Content_Types].xml');
  $rels=$zip->getFromName('xl/_rels/workbook.xml.rels');
  foreach(['sheet1.xml','sheet2.xml'] as $part){
    leaveExportCheck(str_contains($types,'PartName="/xl/worksheets/'.$part.'"')&&str_contains($rels,'Target="worksheets/'.$part.'"'),'registered worksheet '.$part);
  }
  leaveExportCheck(str_contains($rels,'Id="rId3"')&&substr_count($rels,'Id="rId2"')===1,'distinct worksheet and style relationships');
  foreach([[$book,'name="خلاصه"'],[$book,'name="درخواست‌ها"'],[$firstSheet,'rightToLeft="1"'],[$firstSheet,'ySplit="4"'],[$firstSheet,'autoFilter ref="A4:B5"'],[$secondSheet,'اثرگذار بر مانده'],[$secondSheet,'تأییدشده'],[$styles,'Vazirmatn'],[$styles,'FF087F5B'],[$styles,'FFF1F8F4']] as [$xml,$needle]){
    if(!str_contains($xml,$needle))throw new RuntimeException('missing formatted workbook metadata: '.$needle);
  }
  if(str_contains($secondSheet,'pending'))throw new RuntimeException('raw English status leaked into XLSX');
  foreach(['[Content_Types].xml','xl/_rels/workbook.xml.rels','xl/workbook.xml','xl/worksheets/sheet1.xml','xl/worksheets/sheet2.xml','xl/styles.xml'] as $name){if(simplexml_load_string($zip->getFromName($name))===false)throw new RuntimeException('invalid XML part '.$name);}
  $zip->close();
  leaveExportCheck(true,'two-sheet export has RTL, branded styles, freeze, filter and localized values');
}finally{@unlink($path);}

$routeStart=strpos($source,"route('GET', '/api/admin/personnel-leave-report'");$routeEnd=strpos($source,'// مانده مرخصی/ماموریت/اضافه‌کار',$routeStart);$route=substr($source,$routeStart,$routeEnd-$routeStart);
leaveExportCheck(str_contains($route,'$_GET')&&str_contains($route,"XlsxWriter::outputTwoSheets")&&str_contains($route,"_personnel_leave_report_status_title(\$request['status']??'')"),'authorized report route exports branded detail sheets with Persian request states');
$panel=file_get_contents(__DIR__.'/../tools/panel_source.jsx');$componentStart=strpos($panel,'function PersonnelLeaveReport(){');$componentEnd=strpos($panel,'function buildFintoInvoiceHtml(',$componentStart);$component=substr($panel,$componentStart,$componentEnd-$componentStart);
leaveExportCheck(str_contains($component,'requestStatus(x.status)')&&str_contains($component,'downloadProtectedFile(`/admin/personnel-leave-report?${params.toString()}`'),'leave UI localizes request states and downloads server-generated XLSX');
leaveExportCheck(str_contains($component,'role="status"')&&str_contains($component,'تلاش دوباره')&&str_contains($component,'موردی با این جستجو یافت نشد'),'leave report exposes loading, retry and distinct search empty states');
leaveExportCheck(str_contains($component,'const showAll=()=>{setTab("all");if(tab==="detail")')&&str_contains($component,'onClick={showAll}'),'returning from detail reloads the full personnel list');
echo "PASS personnel leave export regression checks\n";
