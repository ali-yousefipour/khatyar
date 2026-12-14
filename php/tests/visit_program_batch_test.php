<?php
class Db {
  static $calls=[],$scope=[];
  static function all($sql,$args){
    self::$calls[]=[$sql,$args];
    if(substr_count($sql,'?')!==count($args))throw new RuntimeException('Invalid bindings');
    if(str_contains($sql,'FROM `lines`'))return [['id'=>1,'code'=>'A','origin'=>'start','destination'=>'end']];
    if(str_contains($sql,'FROM checklist_submissions')){
      if(!str_contains($sql,'UNION ALL')||!str_contains($sql,'COUNT(DISTINCT hits.vehicle_key)')||$args!==array_merge(self::$scope,self::$scope))throw new RuntimeException('Checklist OR/duplicate semantics lost');
      return [['line_id'=>1,'n'=>2]];
    }
    if(str_contains($sql,'FROM notices')){
      if(!str_contains($sql,'COUNT(DISTINCT nt.id)'))throw new RuntimeException('Repeated attendances multiply notices');
      return in_array(2,self::$scope,true)?[['line_id'=>2,'n'=>3]]:[];
    }
    if(str_contains($sql,'FROM mission_visit_sessions')){
      if($args[0]!==7||!str_contains($sql,'WHERE user_id=?')||!str_contains($sql,'MAX(id)'))throw new RuntimeException('Visit owner/latest scope missing');
      return [['line_id'=>1,'id'=>90,'status'=>'submitted','validated'=>1,'validation_percent'=>100,'started_at'=>'2026-12-14 08:00:00','finished_at'=>'2026-12-14 08:30:00']];
    }
    throw new RuntimeException('Unexpected query');
  }
}
function _v191_mission_line_counters($ids){$out=[];foreach($ids as $id)$out[$id]=['total_line_vehicles'=>4,'current_present_count'=>2,'expired_present_count'=>1,'debt_count'=>1];return $out;}
function _v191_pct($n,$d){return $d?min(100,round($n/$d*100,2)):0.0;}
$src=file_get_contents(__DIR__.'/../lib/routes.php');$start=strpos($src,'function _v191_line_snapshots(');$end=strpos($src,'function _v191_line_snapshot(',$start);
if($start===false||$end===false)throw new RuntimeException('Batch helper missing');
eval(substr($src,$start,$end-$start));
if(_v191_line_snapshots([],7)!==[]||Db::$calls)throw new RuntimeException('Empty scope queried');
Db::$scope=range(1,128);$out=_v191_line_snapshots(array_merge(range(1,128),[1]),7);
if(count(Db::$calls)!==4||count($out)!==128)throw new RuntimeException('Detail queries grow with assignment size');
if($out[1]['coverage_percent']!==50.0||$out[1]['today_visit']['id']!==90||isset($out[1]['today_visit']['line_id']))throw new RuntimeException('Snapshot contract changed');
if($out[2]['notice_count']!==3||$out[2]['today_visit']!==null||$out[128]['checked_count']!==0)throw new RuntimeException('Cross-line data leaked');
Db::$calls=[];Db::$scope=[1];_v191_line_snapshots([1],null);
if(count(Db::$calls)!==3)throw new RuntimeException('Unscoped visit queried');
echo "PASS visit batch: fixed query count for 128 lines, scoped latest visits, distinct checklist/notice counts and unchanged snapshot shape\n";
