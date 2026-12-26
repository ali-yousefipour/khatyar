<?php
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$server=file_get_contents(__DIR__.'/../lib/DailyTelemetry.php');
$migration=file_get_contents(__DIR__.'/../migrations/20261226_radio_v2_pipeline.sql');
$down=file_get_contents(__DIR__.'/../migrations/down/20261226_radio_v2_pipeline.down.sql');
$retention=file_get_contents(__DIR__.'/../lib/DatabaseLogRetention.php');
$dataPolicy=file_get_contents(__DIR__.'/../migrations/20261228_radio_v2_data_policy.sql');
$identityMigration=file_get_contents(__DIR__.'/../migrations/20261229_radio_v2_summary_identity.sql');
$identityDown=file_get_contents(__DIR__.'/../migrations/down/20261229_radio_v2_summary_identity.down.sql');
$entry=file_get_contents(__DIR__.'/../app/index.php');
$cron=file_get_contents(__DIR__.'/../app/cron.php');
function assertPipeline($ok,$message){if(!$ok)throw new RuntimeException($message);}
assertPipeline(str_contains($routes,"'/api/activity/daily-summary'")&&str_contains($routes,"'/api/admin/mobile-config/monitoring'"),'Summary or monitoring route missing');
foreach(["'/api/admin/user-activity'","'/api/admin/user-activity-range'","'/api/admin/user-activity-all'","'/api/admin/user-activity/export'"] as $path)
  assertPipeline(str_contains($routes,$path),'Dual-path report route missing '.$path);
assertPipeline(str_contains($routes,'_radio_v2_summary_durations')&&str_contains($routes,'_radio_v2_summary_all'),'Dual-path reports do not consume daily summaries');
foreach(['mobile_activity_daily_summaries','radio_v2_metrics_minute','database_log_retention_runs'] as $table){
  assertPipeline(str_contains($migration,'CREATE TABLE IF NOT EXISTS '.$table),'Migration missing '.$table);
  assertPipeline(str_contains($down,'DROP TABLE IF EXISTS '.$table),'Rollback missing '.$table);
}
foreach(['local_date','device_id','payload_hash','ON DUPLICATE KEY UPDATE','VALUES(revision)>revision','telemetry_schema_reject_total','confidence','start_at','end_at','max_payload_bytes','SUMMARY_TYPES','enabled_types'] as $token)
  assertPipeline(str_contains($server,$token),'Daily summary contract missing '.$token);
assertPipeline(str_contains($server,'count($intervals)>$policy[\'max_intervals\']'),'Daily summary interval limit must follow server configuration');
assertPipeline(str_contains($server,'in_array(self::category($kind),$enabled,true)'),'Server must enforce configured telemetry categories');
assertPipeline(str_contains($identityMigration,'CREATE TABLE IF NOT EXISTS user_activity_daily_summaries')&&str_contains($identityMigration,'UNIQUE KEY uq_daily_summary_user_device_date'),'Device-scoped summary migration is missing');
assertPipeline(str_contains($identityDown,'DROP TABLE IF EXISTS user_activity_daily_summaries'),'Device-scoped summary rollback is missing');
assertPipeline(str_contains($routes,'FROM user_activity_daily_summaries')&&str_contains($routes,'FROM mobile_activity_daily_summaries'),'Dual-path reports must prefer new summaries and retain legacy fallback');
assertPipeline(str_contains($routes,'_radio_v2_validate_report_window')&&str_contains($routes,'۳۰ روز اخیر'),'Activity report range is not capped to the 30-day raw-log horizon');
assertPipeline(str_contains($retention,'retention_audit_required'),'Retention must fail closed without run audit table');
assertPipeline(str_contains($retention,'REFERENTIAL_CONSTRAINTS')&&str_contains($retention,'REFERENCED_TABLE_NAME=? LIMIT 1')&&!str_contains($retention,'KEY_COLUMN_USAGE'),'Incoming foreign key validation must use the bounded referential metadata catalog');
assertPipeline(str_contains($cron,"'host-error-log-retention'")&&str_contains($cron,'KHATYAR_WEB_ROOT')&&str_contains($cron,'KHATYAR_PRIVATE_ROOT'),'Host error-log rotation is not available as a guarded CLI cron command');
assertPipeline(str_contains($cron,"'apply-raw'")&&str_contains($cron,'DatabaseLogRetention::run($db,true,2000,20,null,false,false)'),'Explicit bounded raw-log retention cron mode is missing');
assertPipeline(str_contains($retention,'database_log_retention_runs'),'Retention run audit missing');
assertPipeline(str_contains($retention,"'system_health_checks' => ['checked_at',30"),'System health check history must have bounded 30-day retention');
assertPipeline(str_contains($retention,"LIKE '/api/admin/users/%'")&&str_contains($retention,"LIKE '/api/users/%/role'"),'Sensitive mutation audit routes are not covered by the 30-day allowlist');
assertPipeline(str_contains($routes,"if(\$kind==='heartbeat')return"),'Heartbeat is not dropped before persistence');
assertPipeline(str_contains($retention,"'mobile_activity_daily_summaries' => ['summary_date',30")&&str_contains($retention,"'user_activity_daily_summaries' => ['local_date',30")&&str_contains($retention,'idx_mobile_daily_summary_date'),'Daily summaries are not covered by bounded 30-day retention');
assertPipeline(str_contains($dataPolicy,"'telemetry.upload_windows'")&&str_contains($dataPolicy,"'retention.daily_summary_days'"),'Data policy config migration is incomplete');
assertPipeline(str_contains($entry,'$sensitiveAuditRoute')&&!str_contains($entry,"&& !preg_match('~^/api/(?:admin/logs"),'Generic API mutation audit is still enabled');
assertPipeline(str_contains($server,'telemetry_schema_reject_total')&&str_contains($server,'ON DUPLICATE KEY UPDATE'),'Schema rejection metric and idempotent upsert are required');
echo "PASS Radio v2 pipeline schema, endpoint and retention audit contract\n";
