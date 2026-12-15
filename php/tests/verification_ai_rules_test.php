<?php
class Db {
    public static ?int $attendanceLineId=7;
    public static bool $permissionTableExists=true;
    public static array $permittedLineIds=[7,8];
    public static array $fences=[];
    public static array $queued=[];
    public static function one(string $sql,array $params=[]): ?array {
        if(str_contains($sql,'SELECT sa.line_id'))return self::$attendanceLineId?['line_id'=>self::$attendanceLineId]:null;
        if(str_contains($sql,'SHOW TABLES LIKE'))return self::$permissionTableExists?['user_line_checkin_permissions'=>'user_line_checkin_permissions']:null;
        return null;
    }
    public static function all(string $sql,array $params=[]): array {
        if(str_contains($sql,'FROM user_line_checkin_permissions'))return array_map(static fn($id)=>['line_id'=>$id],self::$permittedLineIds);
        if(str_contains($sql,'FROM user_lines'))return array_map(static fn($id)=>['line_id'=>$id],self::$permittedLineIds);
        if(str_contains($sql,'FROM geofences'))return array_values(array_filter(self::$fences,static fn($row)=>in_array((int)$row['line_id'],$params,true)));
        return [];
    }
    public static function run(string $sql,array $params=[]): void {self::$queued[]=$params;}
}
require_once __DIR__.'/../lib/VerificationAi.php';

function vassert(bool $ok,string $message): void { if(!$ok){fwrite(STDERR,"FAIL: $message\n");exit(1);} }
$settings=['minimum_gps_accuracy_m'=>50,'max_fix_age_seconds'=>300,'boundary_tolerance_m'=>20];
$now=time();
$capturedAt=(new DateTimeImmutable('@'.$now))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d H:i:s');
$fresh=['lat'=>0.0,'lng'=>0.0,'gps_accuracy_m'=>8.0,'gps_timestamp_ms'=>$now*1000,'mocked_location'=>false];
$circle=['id'=>1,'line_id'=>7,'name'=>'test','type'=>'circle','center_lat'=>0.0,'center_lng'=>0.0,'radius_m'=>100];

Db::$fences=[
    ['fence_id'=>71,'line_id'=>7,'fence_name'=>'line 7','fence_type'=>'circle','center_lat'=>0,'center_lng'=>0,'radius_m'=>100,'polygon'=>null],
    ['fence_id'=>81,'line_id'=>8,'fence_name'=>'line 8','fence_type'=>'circle','center_lat'=>1,'center_lng'=>1,'radius_m'=>100,'polygon'=>null],
];
VerificationAi::enqueue(501,12,['gps_accuracy_m'=>8,'gps_timestamp_ms'=>$now*1000]);
$queuedSource=json_decode((string)(Db::$queued[0][3]??''),true);
vassert(($queuedSource['assignment_snapshot']['line_ids']??[])===[7]&&($queuedSource['assignment_snapshot']['basis']??'')==='attendance_session_line','job snapshot is scoped to the line of the attendance session');
vassert(count($queuedSource['assignment_snapshot']['fences']??[])===1&&($queuedSource['assignment_snapshot']['fences'][0]['line_id']??0)===7,'a second viewable line cannot widen the active attendance scope');
Db::$attendanceLineId=null;
VerificationAi::enqueue(502,12,['gps_accuracy_m'=>8,'gps_timestamp_ms'=>$now*1000]);
$permissionSource=json_decode((string)(Db::$queued[1][3]??''),true);
vassert(($permissionSource['assignment_snapshot']['line_ids']??[])===[7,8]&&($permissionSource['assignment_snapshot']['basis']??'')==='checkin_authorized_lines','without a matching attendance session only check-in-authorized lines are snapshotted');
Db::$permittedLineIds=[];
VerificationAi::enqueue(503,12,['gps_accuracy_m'=>8,'gps_timestamp_ms'=>$now*1000]);
$emptyScopeSource=json_decode((string)(Db::$queued[2][3]??''),true);
vassert(($emptyScopeSource['assignment_snapshot']['available']??false)===true&&($emptyScopeSource['assignment_snapshot']['line_ids']??[])===[],'explicitly empty check-in permissions do not fall back to viewable lines');
Db::$attendanceLineId=7;Db::$permittedLineIds=[7,8];

vassert(VerificationAi::haversine(0,0,0,0)===0.0,'zero distance');
vassert(abs(VerificationAi::haversine(0,0,0,1)-111194.9)<5,'Haversine distance');
vassert(VerificationAi::signedFenceDistance(0,0,$circle)===-100.0,'circle signed distance inside');
$insideResult=VerificationAi::classifyLocation($fresh,[$circle],$settings,$capturedAt);
vassert($insideResult['state']==='inside'&&$insideResult['nearest_line_id']===7,'fresh accurate fix inside assigned line fence');

$near=$fresh;$near['lng']=105/111194.9;
$nearResult=VerificationAi::classifyLocation($near,[$circle],$settings,$capturedAt);
vassert($nearResult['state']==='near_boundary','uncertainty band does not become an outside alert');

$outside=$fresh;$outside['lng']=300/111194.9;
$outsideResult=VerificationAi::classifyLocation($outside,[$circle],$settings,$capturedAt);
vassert($outsideResult['state']==='outside_candidate'&&$outsideResult['nearest_distance_m']>170,'outside distance is measured from the geofence edge');

$inaccurate=$fresh;$inaccurate['gps_accuracy_m']=75;
vassert(VerificationAi::classifyLocation($inaccurate,[$circle],$settings,$capturedAt)['state']==='accuracy_insufficient','low precision is not classified as outside');
$inaccurateOutside=$outside;$inaccurateOutside['gps_accuracy_m']=75;
$uncertainDistance=VerificationAi::classifyLocation($inaccurateOutside,[$circle],$settings,$capturedAt);
vassert($uncertainDistance['state']==='accuracy_insufficient'&&$uncertainDistance['nearest_distance_m']>170,'low precision keeps nearest-fence distance for human review without an outside classification');
$mocked=$fresh;$mocked['mocked_location']=true;
vassert(VerificationAi::classifyLocation($mocked,[$circle],$settings,$capturedAt)['state']==='possible_tampering','mock report is only a review signal');
$stale=$fresh;$stale['gps_timestamp_ms']=($now-600)*1000;
vassert(VerificationAi::classifyLocation($stale,[$circle],$settings,$capturedAt)['state']==='stale_or_invalid','old GPS fix requires review');
$staleOutside=$outside;$staleOutside['gps_timestamp_ms']=($now-600)*1000;
$staleDistance=VerificationAi::classifyLocation($staleOutside,[$circle],$settings,$capturedAt);
vassert($staleDistance['state']==='stale_or_invalid'&&$staleDistance['nearest_distance_m']>170,'stale fix retains nearest-fence distance without asserting an outside location');
vassert(VerificationAi::classifyLocation($fresh,[],$settings,$capturedAt)['state']==='needs_review','missing station reference is not a violation');

$snapshot=['received_at_epoch'=>$now,'assignment_snapshot_at_epoch'=>$now,'assignment_snapshot'=>['available'=>true,'line_ids'=>[7],'fences'=>[$circle]]];
vassert(VerificationAi::assignmentSnapshotIsUsable($snapshot,$capturedAt,300),'recent server assignment snapshot is usable');
$oldCapture=(new DateTimeImmutable('@'.($now-600)))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d H:i:s');
vassert(!VerificationAi::assignmentSnapshotIsUsable($snapshot,$oldCapture,300),'offline capture cannot use current assignment as historical proof');
$uncertain=VerificationAi::applyAssignmentHistoryGuard(['state'=>'outside_candidate','nearest_distance_m'=>205.4,'reasons'=>['outside_current_authorized_geofences']],$snapshot,$oldCapture,300);
vassert($uncertain['state']==='needs_review'&&$uncertain['observed_state_before_assignment_review']==='outside_candidate'&&$uncertain['nearest_distance_m']===205.4&&in_array('historical_assignment_unverified',$uncertain['reasons'],true)&&!in_array('outside_current_authorized_geofences',$uncertain['reasons'],true),'historical assignment uncertainty retains distance but never asserts an outside result');
$missingSnapshot=VerificationAi::applyAssignmentHistoryGuard(['state'=>'inside','reasons'=>[]],[],$capturedAt,300);
vassert($missingSnapshot['state']==='needs_review'&&in_array('historical_assignment_unverified',$missingSnapshot['reasons'],true),'missing assignment snapshot requires human review');

$square=['id'=>2,'type'=>'polygon','polygon'=>[[0,0],[0,0.01],[0.01,0.01],[0.01,0]]];
vassert(VerificationAi::signedFenceDistance(0.005,0.005,$square)<0,'polygon inside distance is signed negative');
vassert(VerificationAi::signedFenceDistance(0.005,0.02,$square)>0,'polygon outside distance is signed positive');
$implementation=file_get_contents(__DIR__.'/../lib/VerificationAi.php');
$routes=file_get_contents(__DIR__.'/../lib/verification_ai_routes.php');
vassert(!preg_match('/\\b(?:UPDATE|DELETE\\s+FROM)\\s+(?:staff_attendance|presence_checks)\\b/i',$implementation.$routes),'AI work cannot mutate attendance or presence rows');
vassert(str_contains($implementation,"'attendance_changed'=>false"),'review response states attendance is unchanged');
vassert(!str_contains($implementation,'imageMetadata')&&!str_contains($implementation,'imageFingerprint')&&!str_contains($implementation,'Media::fullPath')&&!str_contains($implementation,'selfie_path')&&!str_contains($implementation,'vehicles_photo_path'),'background analysis does not read or fingerprint verification images');
vassert(!str_contains($routes,'selfie_state')&&!str_contains($routes,'station_image_state')&&!str_contains($routes,'verification_ai_models'),'API does not expose image analysis or ML model-management features');
$migration=file_get_contents(__DIR__.'/../migrations/20261215_verification_ai.sql');
vassert(!str_contains($migration,'selfie_fingerprint')&&!str_contains($migration,'user_face_references')&&!str_contains($migration,'station_image_references'),'migration stores no image fingerprints or reference banks');
function route($method,$path,$callback,$public=false,$minLevel=99) {}
class Http { public static function error($message,$status=400): never { throw new RuntimeException((string)$status.':'.(string)$message); } }
require_once __DIR__.'/../lib/verification_ai_routes.php';
$_GET=['from'=>'2026-01-01','to'=>'2026-01-31','status'=>'pending','reason'=>'gps_fix_stale','slot'=>'08:30','line_id'=>'12','q'=>'A%_','location'=>'outside_candidate'];
[$from,$to]=_verification_ai_date_range();
vassert($from==='2026-01-01'&&$to==='2026-01-31','valid report date range is retained');
[$where,$params]=_verification_ai_case_filters(['is_admin'=>1]);
vassert(str_contains($where,'pc.captured_at>=?')&&str_contains($where,'JSON_CONTAINS(r.location_json'),'report filters include date and snapshotted line scopes');
vassert(in_array('gps_fix_stale',$params,true)&&in_array('08:30',$params,true)&&in_array('%A!%!_%',$params,true),'alert, exact slot and escaped search values remain bound parameters');
$_GET=['from'=>'2026-02-31','to'=>'2026-03-01'];
try{_verification_ai_date_range();vassert(false,'invalid date must fail');}catch(RuntimeException $e){vassert(str_starts_with($e->getMessage(),'422:'),'invalid report dates are rejected');}
echo "verification_ai_rules_test: PASS\n";
