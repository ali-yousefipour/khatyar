<?php
class Db {
  static $calls=[];
  static function all($sql,$args){
    self::$calls[]=[$sql,$args];
    if(count($args)!==count(array_unique($args))||substr_count($sql,'?')!==count($args))throw new RuntimeException('Invalid scoped bindings');
    if(!str_contains($sql,'GROUP BY')||!str_contains($sql,'line_id IN'))throw new RuntimeException('Missing line grouping/scope');
    if(str_contains($sql,'FROM vehicles WHERE'))return [['line_id'=>1,'n'=>7],['line_id'=>2,'n'=>3]];
    if(!str_contains($sql,'COUNT(DISTINCT a.driver_id)')||!str_contains($sql,'a.created_at>=CURDATE()')||!str_contains($sql,'a.created_at<DATE_ADD(CURDATE(),INTERVAL 1 DAY)'))throw new RuntimeException('Driver or day semantics changed');
    if(str_contains($sql,'FROM bills'))return [['line_id'=>2,'n'=>2]];
    if(str_contains($sql,'vehicle_drivers'))return [['line_id'=>1,'n'=>1]];
    return [['line_id'=>1,'n'=>4],['line_id'=>2,'n'=>2]];
  }
}
$src=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($src,'function _v191_mission_line_counters(');
$end=strpos($src,'function _v191_actual_metrics(',$start);
if($start===false||$end===false)throw new RuntimeException('Counter helper missing');
eval(substr($src,$start,$end-$start));
if(_v191_mission_line_counters([])!==[]||Db::$calls)throw new RuntimeException('Empty assignment must avoid queries');
$result=_v191_mission_line_counters(array_merge(range(1,128),[1,'2']));
if(count(Db::$calls)!==4||count($result)!==128)throw new RuntimeException('Query count grows with line count');
if($result[1]!==['current_present_count'=>4,'total_line_vehicles'=>7,'expired_present_count'=>1,'debt_count'=>0])throw new RuntimeException('Line 1 counters mixed');
if($result[2]!==['current_present_count'=>2,'total_line_vehicles'=>3,'expired_present_count'=>0,'debt_count'=>2])throw new RuntimeException('Line 2 counters mixed');
if(array_sum($result[128])!==0)throw new RuntimeException('Missing rows must remain zero');
$metrics=substr($src,$end,strpos($src,'function _v191_pct(',$end)-$end);
if(str_contains($metrics,'_v183_line_snapshot(')||!str_contains($metrics,'_v191_mission_line_counters($lineIds)'))throw new RuntimeException('Progress still loads full snapshots per line');
echo "PASS mission counters: four scoped queries for 128 lines, distinct drivers, day boundaries, empty/missing rows and no full snapshots\n";
