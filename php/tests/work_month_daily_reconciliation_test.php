<?php
// Isolated regression for monthly rollup vs attendance detail rows.
date_default_timezone_set('Asia/Tehran');
class ShiftCalc { static function normJdate($v) { return str_replace('/','-',trim((string)$v)); } }
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function _work_month_daily_attendance_totals(');
$end=strpos($source,"\n// گزارش تجمیعی کارکرد ماهانه", $start);
if($start===false || $end===false) throw new RuntimeException('Monthly rollup helper was not found');
eval(substr($source,$start,$end-$start));
function eq($name,$want,$got){if($want!==$got)throw new RuntimeException("$name: expected ".json_encode($want)." actual ".json_encode($got));echo "PASS $name\n";}
$report=['days'=>[
 ['jdate'=>'1405/07/01','expected'=>'05:00','in_shift'=>'05:00','shortage'=>'00:00','worked'=>'09:54','punches'=>[['id'=>1]]],
 ['jdate'=>'1405/07/02','expected'=>'05:00','in_shift'=>'05:00','shortage'=>'00:00','punches'=>[['id'=>2]]],
 ['jdate'=>'1405/07/03','expected'=>'00:00','in_shift'=>'00:00','shortage'=>'00:00','punches'=>[['id'=>3]]],
]];
$tot=_work_month_daily_attendance_totals($report,3);
eq('no phantom monthly shortage',0,$tot['shortage']);
eq('monthly duty',600,$tot['expected']);
eq('monthly within-shift',600,$tot['in_shift']);
$report['days'][0]['gps_inactive_minutes']='00:30';
$report['days'][1]['gps_inactive_minutes']='۰۱:۱۵';
$report['days'][1]['internet_inactive_minutes']='00:20';
$report['days'][0]['device_off_union_minutes']='00:30';
$report['days'][1]['device_off_union_minutes']='01:15';
$deductions=_work_month_daily_attendance_totals($report,3);
eq('GPS and inactive application minutes sum across selected days',105,$deductions['gps_inactive_minutes']);
eq('Internet deduction minutes remain a separate column',20,$deductions['internet_inactive_minutes']);
eq('Overlapping security deductions are counted once',105,$deductions['device_off_union_minutes']);
if (!str_contains($source, 'if ($allowedUserIds !== null && !isset($allowedUserIds[$reportUid])) continue;'))
  throw new RuntimeException('Work review must apply user filters before expensive daily calculations');
// Regression matching the reported 110:00 / 107:58 / 02:02 discrepancy:
// a duty-versus-in-shift gap does NOT become shortage when the daily detail says zero.
$gapReport=['days'=>[
 ['jdate'=>'1405/07/01','expected'=>'105:00','in_shift'=>'102:58','shortage'=>'00:00','punches'=>[['id'=>10]]],
 ['jdate'=>'1405/07/02','expected'=>'05:00','in_shift'=>'05:00','shortage'=>'00:00','punches'=>[['id'=>11]]],
]];
$gap=_work_month_daily_attendance_totals($gapReport,2);
eq('reported duty 110 hours',6600,$gap['expected']);
eq('reported in-shift 107:58',6478,$gap['in_shift']);
eq('reported false 02:02 shortage corrected',0,$gap['shortage']);
$report['days'][1]['shortage']='۰۱:۲۰';
$report['days'][1]['in_shift']='03:40';
$tot=_work_month_daily_attendance_totals($report,3);
eq('real shortage preserved',80,$tot['shortage']);
$report['days'][1]=['jdate'=>'1405/07/02','expected'=>'05:00','in_shift'=>'00:00','shortage'=>'03:00','punches'=>[],'annual_leave'=>'02:00'];
$tot=_work_month_daily_attendance_totals($report,3);
eq('partial leave only remaining absence',180,$tot['absent_min']);
eq('absence not double counted as shortage',0,$tot['shortage']);
$report['days'][1]=['jdate'=>'1405/07/02','expected'=>'05:00','in_shift'=>'00:00','shortage'=>'05:00','absence_shortage'=>'05:00','punches'=>[],'annual_leave'=>'01:00'];
eq('unmatched hourly leave does not reduce canonical daily absence',300,_work_month_daily_attendance_totals($report,3)['absent_min']);
$report['days'][2]['is_future']=true;
eq('future day excluded',600,_work_month_daily_attendance_totals($report,3)['expected']);
eq('truncated day range cannot silently reconcile',null,_work_month_daily_attendance_totals($report,4));
// Monthly netting examples from the production summary (minutes).
$code=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($code,'function _work_month_net_shortage(');
$end=strpos($code,'function _work_month_daily_attendance_totals(', $start);
if ($start===false || $end===false) throw new RuntimeException('Monthly net settlement helper missing');
eval(substr($code,$start,$end-$start));
$mins=static function($hm){[$h,$m]=array_map('intval',explode(':',$hm));return $h*60+$m;};
eq('Other-day presence cannot erase earned overtime deduction',27,_work_month_net_shortage([
 'expected'=>906,'worked'=>906,'shortage'=>27,'absent_min'=>0
]));
eq('Daily shortage already excludes absence',80,_work_month_net_shortage([
 'expected'=>906,'worked'=>373,'shortage'=>80,'absent_min'=>453
]));
eq('Mission cannot cover shortage',18,_work_month_net_shortage(['shortage'=>18],['mission_min'=>1770]));
$missionDays=['days'=>[
 ['jdate'=>'1405/07/01','expected'=>'07:33','in_shift'=>'07:33','shortage'=>'00:00',
  'mission'=>'12:00','punches'=>[['id'=>1]]],
 ['jdate'=>'1405/07/02','expected'=>'07:33','in_shift'=>'07:03','shortage'=>'00:30',
  'mission'=>'00:00','punches'=>[['id'=>2]]]
]];
$dated=_work_month_daily_attendance_totals($missionDays,2);
eq('Mission on fully worked day creates no credit',0,$dated['credited_exemption']);
eq('Gap on a different day remains shortage',30,_work_month_net_shortage($dated));
$missionDays['days'][1]['mission']='00:20';
$dated=_work_month_daily_attendance_totals($missionDays,2);
eq('Same-day mission never offsets shortage',0,$dated['credited_exemption']);
eq('Shortage stays independent of mission',30,_work_month_net_shortage($dated));
$missionDays['days'][1]['annual_leave']='00:20';
$missionDays['days'][1]['shortage']='00:10';
$dated=_work_month_daily_attendance_totals($missionDays,2);
eq('Approved leave still covers its own duty gap',20,$dated['credited_exemption']);
eq('Remaining shortage after approved leave',10,_work_month_net_shortage($dated));
eq('Daily shortage is preserved',70,_work_month_net_shortage([
  'expected'=>300,'in_shift'=>260,'shortage'=>70,'absent_min'=>0
],[]));
eq('Absence does not double-charge shortage',0,_work_month_net_shortage([
  'expected'=>453,'in_shift'=>0,'shortage'=>0,'absent_min'=>453
],[]));
$result=_work_organization_settlement(['regular_overtime'=>1200,'mission_min'=>600,'shortage'=>120,'absent_min'=>60,'device_off_union_minutes'=>60,'friday'=>960,'holiday'=>480],[],false);
eq('Export subtracts real shortage and absence only, security is informational',1620,$result['net']);
eq('Security evidence retained',60,$result['device']);
$securityOnly=_work_organization_settlement(['regular_overtime'=>1200,'device_off_union_minutes'=>180,'gps_inactive_minutes'=>60,'internet_inactive_minutes'=>120],[],false);
eq('Security alone never reduces overtime',1200,$securityOnly['net']);
$result=_work_organization_settlement(['regular_overtime'=>1200,'monthly_ot_cap'=>600,'mission_min'=>60,'shortage'=>30],['overtime'=>100],false);
eq('Monthly cap applied to regular overtime and forecast only',630,$result['net']);
$result=_work_organization_settlement(['regular_overtime'=>27,'shortage'=>27],[],false);
eq('Equal overtime and shortage settle to zero',0,$result['net']);
echo "All monthly attendance rollup tests passed.\n";
