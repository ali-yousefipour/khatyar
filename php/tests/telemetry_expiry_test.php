<?php
require_once __DIR__.'/../lib/Http.php';
function must($ok,$message){if(!$ok)throw new RuntimeException($message);}
$now=1760000000;
$old=$now-40*86400;
$recent=$now-86400;
$uuid='q_'.base_convert((string)($old*1000),10,36).'_abc';
$p=Http::telemetryExpiry('/api/locations',['client_uuid'=>$uuid,'pings'=>[['captured_at'=>date('c',$recent)]]],$now);
must($p['response']['expired']===true&&$p['response']['saved']===0,'old ID blocked despite altered event date');
$p=Http::telemetryExpiry('/api/my/checkin',['client_uuid'=>$uuid,'client_time'=>$old*1000],$now);
must($p['response']===null&&!$p['invalid'],'business request excluded');
$p=Http::telemetryExpiry('/api/locations',['pings'=>[['captured_at'=>date('c',$old)],['captured_at'=>date('c',$recent),'lat'=>1]]],$now);
must(!$p['invalid']&&$p['response']===null&&count($p['body']['pings'])===1&&$p['body']['pings'][0]['lat']===1,'mixed location batch');
$p=Http::telemetryExpiry('/api/activity/telemetry',['kind'=>'heartbeat','at'=>date('c',$now-8*86400)],$now);
must($p['response']['expired']===true,'heartbeat seven days');
$p=Http::telemetryExpiry('/api/activity/telemetry',['kind'=>'gps_off','at'=>date('c',$now-8*86400)],$now);
must($p['response']===null&&!$p['invalid'],'GPS thirty days');
$p=Http::telemetryExpiry('/api/activity/device-health',['captured_at'=>date('c',$now-8*86400)],$now);
must($p['response']['expired']===true,'health seven days');
$p=Http::telemetryExpiry('/api/activity/vpn-status',['checked_at'=>date('c',$old)],$now);
must($p['response']['expired']===true,'VPN expiry');
$p=Http::telemetryExpiry('/api/locations',['pings'=>[['captured_at'=>'not-a-date']]],$now);
must($p['invalid'],'invalid time rejected');
$p=Http::telemetryExpiry('/api/locations',['pings'=>[['captured_at'=>($now+10000)*1000]]],$now);
must($p['invalid'],'future time rejected');
$p=Http::telemetryExpiry('/api/locations',['pings'=>[['captured_at'=>date('c',$now-30*86400)]]],$now);
must(!$p['invalid']&&$p['response']===null,'exact boundary retained');
echo "PASS routine expiry, replay identity, mixed batches, business isolation and timestamp validation\n";
