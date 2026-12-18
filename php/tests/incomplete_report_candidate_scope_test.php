<?php
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function _absence_report_candidate_attendance(');
$end=strpos($source,'function _absence_report_finding_reasons(',$start+1);
if($start===false||$end===false)throw new RuntimeException('candidate attendance helper is missing');
eval(substr($source,$start,$end-$start));

class Db {
  public static array $calls=[];
  public static array $attendance=[];
  public static function all($sql,$params=[]): array {
    self::$calls[]=['sql'=>$sql,'params'=>$params];
    $ids=array_fill_keys(array_map('intval',array_slice($params,0,-2)),true);
    [$from,$to]=array_slice($params,-2);
    $found=[];
    foreach(self::$attendance as $row){
      $userId=(int)$row['user_id'];$checkIn=(string)$row['check_in'];
      if(isset($ids[$userId])&&$checkIn>=$from&&$checkIn<$to)$found[]=$row;
    }
    return array_values($found);
  }
}

function verifyCandidateScope(bool $condition,string $message): void {
  if(!$condition)throw new RuntimeException($message);
  echo "PASS $message\n";
}

$allowed=[];
for($id=1;$id<=1001;$id++)$allowed[$id]=true;
Db::$attendance=[
  ['user_id'=>1,'check_in'=>'2026-12-11 00:00:00'],
  ['user_id'=>1,'check_in'=>'2026-12-12 08:00:00'],
  ['user_id'=>501,'check_in'=>'2026-12-17 23:59:59'],
  ['user_id'=>1001,'check_in'=>'2026-12-18 00:00:00'],
  ['user_id'=>1000,'check_in'=>'2026-12-10 23:59:59'],
  ['user_id'=>2000,'check_in'=>'2026-12-14 08:00:00'],
];
$attendance=_absence_report_candidate_attendance($allowed,'2026-12-11 00:00:00','2026-12-18 00:00:00');
verifyCandidateScope(array_keys($attendance)===[1,501],'only authorized users with check-ins inside the half-open date range remain candidates');
verifyCandidateScope(array_keys($attendance[1])===['2026-12-11','2026-12-12']&&count($attendance[1]['2026-12-11'])===1,'attendance rows are grouped by user and check-in date for direct reuse');
verifyCandidateScope(count(Db::$calls)===3,'large authorized scopes are queried in bounded chunks');
foreach(Db::$calls as $call){
  verifyCandidateScope(str_contains($call['sql'],'user_id IN (')&&str_contains($call['sql'],'check_in>=? AND check_in<?')&&str_contains($call['sql'],'ORDER BY user_id,check_in,id'),'candidate lookup batches indexed attendance rows in stable order');
  verifyCandidateScope(count($call['params'])<=502&&array_slice($call['params'],-2)===['2026-12-11 00:00:00','2026-12-18 00:00:00'],'query parameters stay bounded and preserve exact date boundaries');
}
$callsBefore=count(Db::$calls);
verifyCandidateScope(_absence_report_candidate_attendance([], '2026-12-11 00:00:00','2026-12-18 00:00:00')===[]&&count(Db::$calls)===$callsBefore,'empty authorized scope returns without querying attendance');
verifyCandidateScope(_absence_report_candidate_attendance($allowed,'2026-12-18 00:00:00','2026-12-11 00:00:00')===[]&&count(Db::$calls)===$callsBefore,'invalid range returns without querying attendance');
