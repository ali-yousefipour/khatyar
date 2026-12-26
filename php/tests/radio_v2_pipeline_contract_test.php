<?php
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$server=file_get_contents(__DIR__.'/../lib/DailyTelemetry.php');
$migration=file_get_contents(__DIR__.'/../migrations/20261226_radio_v2_pipeline.sql');
$down=file_get_contents(__DIR__.'/../migrations/down/20261226_radio_v2_pipeline.down.sql');
$retention=file_get_contents(__DIR__.'/../lib/DatabaseLogRetention.php');
function assertPipeline($ok,$message){if(!$ok)throw new RuntimeException($message);}
assertPipeline(str_contains($routes,"'/api/activity/daily-summary'")&&str_contains($routes,"'/api/admin/mobile-config/monitoring'"),'Summary or monitoring route missing');
foreach(["'/api/admin/user-activity'","'/api/admin/user-activity-range'","'/api/admin/user-activity-all'","'/api/admin/user-activity/export'"] as $path)
  assertPipeline(str_contains($routes,$path),'Dual-path report route missing '.$path);
assertPipeline(str_contains($routes,'_radio_v2_summary_durations')&&str_contains($routes,'_radio_v2_summary_all'),'Dual-path reports do not consume daily summaries');
foreach(['mobile_activity_daily_summaries','radio_v2_metrics_minute','database_log_retention_runs'] as $table){
  assertPipeline(str_contains($migration,'CREATE TABLE IF NOT EXISTS '.$table),'Migration missing '.$table);
  assertPipeline(str_contains($down,'DROP TABLE IF EXISTS '.$table),'Rollback missing '.$table);
}
foreach(['summary_date','revision','payload_sha256','ON DUPLICATE KEY UPDATE','count($intervals)>256','VALUES(revision)>revision','telemetry_schema_reject_total'] as $token)
  assertPipeline(str_contains($server,$token),'Daily summary contract missing '.$token);
assertPipeline(str_contains($retention,'retention_audit_required'),'Retention must fail closed without run audit table');
assertPipeline(str_contains($retention,'database_log_retention_runs'),'Retention run audit missing');
assertPipeline(str_contains($server,'telemetry_schema_reject_total')&&str_contains($server,'ON DUPLICATE KEY UPDATE'),'Schema rejection metric and idempotent upsert are required');
echo "PASS Radio v2 pipeline schema, endpoint and retention audit contract\n";
