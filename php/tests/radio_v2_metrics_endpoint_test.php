<?php
declare(strict_types=1);
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$metrics=file_get_contents(__DIR__.'/../lib/RadioV2Metrics.php');
$needles=["route('GET', '/api/admin/radio/metrics'", '(int)($u[\'is_admin\'] ?? 0) !== 1', "RadioV2Metrics::snapshot()", "Http::error('دریافت پایش رادیو موقتاً ممکن نیست',503)"];
foreach($needles as $needle){if(!str_contains($routes,$needle))throw new RuntimeException('Radio metrics route contract missing: '.$needle);}
if(!str_contains($metrics,"FROM radio_v2_metrics_minute")||!str_contains($metrics,'user_activity_daily_summaries'))throw new RuntimeException('Metrics must read live aggregated database state');
if(preg_match('/return\s+\[[^\]]*(?:token|password|phone|email|user_id|device_id)[^\]]*\]/i',$metrics))throw new RuntimeException('Metrics response must not expose sensitive identity data');
echo "PASS Radio v2 admin metrics endpoint contract\n";
