<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Tehran');
require_once __DIR__.'/../lib/ShiftCalc.php';
function verify(bool $value,string $label): void {
  if(!$value)throw new RuntimeException($label);
  echo "PASS ".$label."\n";
}
$shift=['type'=>'advanced','title'=>'صبح'];
$segment=['s'=>'09:00','e'=>'14:00','es'=>'08:55','ls'=>'09:20','ee'=>'13:30','le'=>'14:05'];
$dayRow=['is_off'=>0,'segments'=>[$segment],'day_config'=>[]];
$limits=ShiftCalc::segmentTrafficLimits($segment);
verify($limits['entry_from']==='08:55'&&$limits['entry_until']==='09:20','exact morning entry window returned');
verify($limits['exit_from']==='13:30'&&$limits['exit_until']==='14:05','exact morning exit window returned');
$valid=function(string $time,string $kind)use($shift,$dayRow):bool {
  return !empty(ShiftCalc::checkThreshold($shift,'1405-09-06',$dayRow,strtotime('2026-11-27 '.$time.':00'),$kind)['ok']);
};
verify(!$valid('08:54','in'),'morning arrival before 08:55 rejected');
verify($valid('08:55','in'),'morning arrival at 08:55 allowed');
verify($valid('09:20','in'),'last permitted entry minute is inclusive');
verify(!$valid('09:21','in'),'entry after final minute rejected');
verify($valid('14:05','out'),'last permitted checkout minute 14:05 is inclusive');
verify(!$valid('14:06','out'),'checkout after 14:05 rejected');
$night=['s'=>'23:45','e'=>'07:00','es'=>'23:20','ls'=>'00:05','ee'=>'06:40','le'=>'07:15'];
$nightRow=['is_off'=>0,'segments'=>[$night],'day_config'=>[]];
$nightLimits=ShiftCalc::segmentTrafficLimits($night);
verify($nightLimits['entry_from']==='23:20'&&$nightLimits['entry_until']==='00:05','midnight crossing window preserved');
verify(!empty(ShiftCalc::checkThreshold($shift,'1405-09-06',$nightRow,strtotime('2026-11-27 23:30:00'),'in')['ok']),'night entry before midnight allowed');
verify(!empty(ShiftCalc::checkThreshold($shift,'1405-09-06',$nightRow,strtotime('2026-11-28 00:05:00'),'in')['ok']),'night entry at next-day endpoint allowed');
verify(empty(ShiftCalc::checkThreshold($shift,'1405-09-06',$nightRow,strtotime('2026-11-28 00:06:00'),'in')['ok']),'night entry after deadline rejected');
verify(ShiftCalc::segmentTrafficLimits(['s'=>'bad','e'=>'14:00'])===null,'unknown shift bounds are never fabricated');
// The Android schedule must show exactly what the calendar validator accepts.
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function gregorian_to_jalali(');
$end=strpos($source,'function j_to_ts(',$start);
if(!function_exists('jalali_to_gregorian'))eval(substr($source,$start,$end-$start));
$jdate='1405-09-06';
$nightRow['day_config']=['traffic_start'=>'12:00','traffic_end'=>'13:00','float_before'=>120];
$projection=ShiftCalc::scheduleTrafficDetails($shift,$jdate,$nightRow);
$display=$projection['segments'][0];
verify($projection['traffic_policy']['mode']==='directional'&&!isset($projection['traffic_policy']['from']),'obsolete overall restriction is not exposed');
verify($display['allowed_entry_from']==='23:20'&&$display['allowed_entry_until']==='00:05'&&$display['allowed_entry_until_day_offset']===1,'night entry display respects explicit bounds and calendar day');
verify($display['allowed_exit_from']==='06:40'&&$display['allowed_exit_until']==='07:15'&&$display['allowed_exit_from_day_offset']===1&&$display['allowed_exit_until_day_offset']===1,'night exit shown on next day');
verify(ShiftCalc::calendarRegistration($shift,$jdate,$nightRow,strtotime('2026-11-28 07:15:59'),'out',strtotime('2026-11-27 23:30'))['ok'],'displayed final exit minute is accepted');
verify(!ShiftCalc::calendarRegistration($shift,$jdate,$nightRow,strtotime('2026-11-28 07:16'),'out',strtotime('2026-11-27 23:30'))['ok'],'exit after displayed endpoint rejected');
$legacy=['segments'=>[['s'=>'09:00','e'=>'14:00']],'day_config'=>['traffic_start'=>'08:00','traffic_end'=>'15:00']];
$legacyDetails=ShiftCalc::scheduleTrafficDetails($shift,$jdate,$legacy);
verify($legacyDetails['traffic_policy']['mode']==='overall'&&!isset($legacyDetails['segments'][0]['allowed_entry_from']),'legacy calendar does not invent directional limits');
$legacy['day_config']['type']='floating';
verify(ShiftCalc::scheduleTrafficDetails($shift,$jdate,$legacy)['traffic_policy']['shift_type']==='floating','floating policy is retained');
$simple=['type'=>'simple','weekly'=>[ShiftCalc::jweekday($jdate)=>[$segment]]];
verify(ShiftCalc::scheduleTrafficDetails($simple,$jdate)['segments'][0]['allowed_entry_from']==='08:55','simple shift displays saved entry limit');
$composite=['composite_parts'=>[['shift'=>$shift,'day_row'=>$nightRow,'request_id'=>98,'absent_user_id'=>9]]];
verify(ShiftCalc::scheduleTrafficDetails($shift,$jdate,$composite)['segments'][0]['request_id']===98,'substitute projection retains source identity');
echo "Canonical substitute traffic window tests passed\n";
