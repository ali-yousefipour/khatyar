<?php
declare(strict_types=1);
$root=dirname(__DIR__,2);
$removed='bill'.'_pay'.'_click';
$files=[
  'mobile/src/screens/DebtScreen.js','mobile/src/telemetry.js','mobile/src/telemetryAggregation.js',
  'php/lib/routes.php','php/lib/Http.php','php/lib/DatabaseLogRetention.php',
  'php/app/api/admin-personnel-performance.php','php/tools/panel_source.jsx','php/tools/legacy_panel_sources/web_panel.jsx','php/app/assets/panel.bundle.js',
];
foreach($files as $rel){$contents=file_get_contents($root.'/'.$rel);if($contents===false)throw new RuntimeException('Missing telemetry source: '.$rel);if(str_contains($contents,$removed))throw new RuntimeException('Removed telemetry event remains in '.$rel);}
$routes=file_get_contents($root.'/php/lib/routes.php');
foreach(["'gps_on'","'gps_off'","'internet_on'","'internet_off'","'heartbeat'"] as $event){if(!str_contains($routes,$event))throw new RuntimeException('Unrelated telemetry event was removed: '.$event);}
if(!str_contains($routes,'in_array($kind, $allowed, true)')||!str_contains($routes,"Http::error('نوع نامعتبر', 400)"))throw new RuntimeException('Unknown telemetry events must be rejected');
echo "PASS bill payment telemetry is removed and other event contracts remain\n";
