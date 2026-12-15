<?php
require_once __DIR__.'/../lib/VerificationAi.php';

function vassert(bool $ok,string $message): void { if(!$ok){fwrite(STDERR,"FAIL: $message\n");exit(1);} }
$settings=['minimum_gps_accuracy_m'=>50,'max_fix_age_seconds'=>300,'boundary_tolerance_m'=>20];
$now=time();
$capturedAt=(new DateTimeImmutable('@'.$now))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d H:i:s');
$fresh=['lat'=>0.0,'lng'=>0.0,'gps_accuracy_m'=>8.0,'gps_timestamp_ms'=>$now*1000,'mocked_location'=>false];
$circle=['id'=>1,'name'=>'test','type'=>'circle','center_lat'=>0.0,'center_lng'=>0.0,'radius_m'=>100];

vassert(VerificationAi::haversine(0,0,0,0)===0.0,'zero distance');
vassert(abs(VerificationAi::haversine(0,0,0,1)-111194.9)<5,'Haversine distance');
vassert(VerificationAi::signedFenceDistance(0,0,$circle)===-100.0,'circle signed distance inside');
vassert(VerificationAi::classifyLocation($fresh,[$circle],$settings,$capturedAt)['state']==='inside','fresh accurate fix inside fence');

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

$square=['id'=>2,'type'=>'polygon','polygon'=>[[0,0],[0,0.01],[0.01,0.01],[0.01,0]]];
vassert(VerificationAi::signedFenceDistance(0.005,0.005,$square)<0,'polygon inside distance is signed negative');
vassert(VerificationAi::signedFenceDistance(0.005,0.02,$square)>0,'polygon outside distance is signed positive');
$implementation=file_get_contents(__DIR__.'/../lib/VerificationAi.php');
$routes=file_get_contents(__DIR__.'/../lib/verification_ai_routes.php');
vassert(!preg_match('/\\b(?:UPDATE|DELETE\\s+FROM)\\s+(?:staff_attendance|presence_checks)\\b/i',$implementation.$routes),'AI work cannot mutate attendance or presence rows');
vassert(str_contains($implementation,"'attendance_changed'=>false"),'review response states attendance is unchanged');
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
