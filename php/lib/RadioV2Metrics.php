<?php
/** Low-cardinality minute counters. No actor, token, payload or route values are stored. */
final class RadioV2Metrics {
  private const ALLOWED=[
    'config_fetch_total','config_http_304_total','config_fetch_error_total',
    'config_schema_reject_total','telemetry_schema_reject_total','config_validation_failure_total','config_audit_write_failure_total',
    'telemetry_summary_upload_total','telemetry_summary_upload_error_total',
    'protected_window_skip_total','retention_sweep_error_total'
  ];
  public static function increment(string $name,int $amount=1): void {
    if(!in_array($name,self::ALLOWED,true)||$amount<1||$amount>1000000)return;
    try{
      Db::run("INSERT INTO radio_v2_metrics_minute(metric_name,minute_bucket,metric_value) VALUES(?,DATE_FORMAT(NOW(),'%Y-%m-%d %H:%i:00'),?) ON DUPLICATE KEY UPDATE metric_value=metric_value+VALUES(metric_value),updated_at=NOW()",[$name,$amount]);
    }catch(Throwable $e){/* Metrics must never change request behavior. */}
  }
  public static function snapshot(): array {
    $rows=Db::all("SELECT metric_name,minute_bucket,metric_value FROM radio_v2_metrics_minute WHERE minute_bucket>=DATE_SUB(NOW(),INTERVAL 7 DAY) ORDER BY minute_bucket DESC,metric_name LIMIT 2000");
    $totals=[];foreach(Db::all("SELECT metric_name,SUM(metric_value) value FROM radio_v2_metrics_minute WHERE minute_bucket>=DATE_SUB(NOW(),INTERVAL 7 DAY) GROUP BY metric_name") as $row)$totals[(string)$row['metric_name']]=(int)$row['value'];
    $recent=[];foreach(Db::all("SELECT metric_name,SUM(metric_value) value FROM radio_v2_metrics_minute WHERE minute_bucket>=DATE_SUB(NOW(),INTERVAL 5 MINUTE) GROUP BY metric_name") as $row)$recent[(string)$row['metric_name']]=(int)$row['value'];
    try{$summary=Db::all("SELECT client_schema_version,COUNT(*) summaries,COUNT(DISTINCT user_id) users,MAX(summary_date) latest_date FROM (SELECT schema_version client_schema_version,user_id,local_date summary_date,received_at FROM user_activity_daily_summaries WHERE received_at>=DATE_SUB(NOW(),INTERVAL 7 DAY) UNION ALL SELECT CAST(JSON_UNQUOTE(JSON_EXTRACT(l.payload,'$.schema_version')) AS UNSIGNED),l.user_id,l.summary_date,l.received_at FROM mobile_activity_daily_summaries l WHERE l.received_at>=DATE_SUB(NOW(),INTERVAL 7 DAY) AND NOT EXISTS(SELECT 1 FROM user_activity_daily_summaries n WHERE n.user_id=l.user_id AND n.local_date=l.summary_date)) s GROUP BY client_schema_version ORDER BY client_schema_version");}catch(Throwable $e){$summary=Db::all("SELECT JSON_UNQUOTE(JSON_EXTRACT(payload,'$.schema_version')) client_schema_version,COUNT(*) summaries,COUNT(DISTINCT user_id) users,MAX(summary_date) latest_date FROM mobile_activity_daily_summaries WHERE received_at>=DATE_SUB(NOW(),INTERVAL 7 DAY) GROUP BY client_schema_version ORDER BY client_schema_version");}
    $fetch=(int)($recent['config_fetch_total']??0);$fetchErrors=(int)($recent['config_fetch_error_total']??0);$upload=(int)($recent['telemetry_summary_upload_total']??0);$uploadErrors=(int)($recent['telemetry_summary_upload_error_total']??0);
    $alerts=[];
    if($fetch+$fetchErrors>0&&$fetchErrors/($fetch+$fetchErrors)>0.05)$alerts[]=['severity'=>'page','code'=>'config_fetch_failure_rate','rate'=>$fetchErrors/($fetch+$fetchErrors)];
    if((int)($totals['config_audit_write_failure_total']??0)>0)$alerts[]=['severity'=>'page','code'=>'config_audit_write_failure'];
    if($upload+$uploadErrors>0&&((int)($recent['telemetry_schema_reject_total']??0))/($upload+$uploadErrors)>0.01)$alerts[]=['severity'=>'warning','code'=>'telemetry_schema_reject_rate','rate'=>((int)($recent['telemetry_schema_reject_total']??0))/($upload+$uploadErrors)];
    $hourUpload=0;$hourUploadError=0;foreach(Db::all("SELECT metric_name,SUM(metric_value) value FROM radio_v2_metrics_minute WHERE minute_bucket>=DATE_SUB(NOW(),INTERVAL 1 HOUR) AND metric_name IN ('telemetry_summary_upload_total','telemetry_summary_upload_error_total') GROUP BY metric_name") as $row){if($row['metric_name']==='telemetry_summary_upload_total')$hourUpload=(int)$row['value'];else $hourUploadError=(int)$row['value'];}
    if($hourUpload+$hourUploadError>0&&$hourUploadError/($hourUpload+$hourUploadError)>0.10)$alerts[]=['severity'=>'warning','code'=>'telemetry_upload_error_rate','rate'=>$hourUploadError/($hourUpload+$hourUploadError)];
    $coverage=['activation_date'=>null,'active_users'=>0,'summary_users_7d'=>0,'ratio'=>null];
    try{
      $activationRaw=Db::one("SELECT config_value FROM mobile_config WHERE config_key='telemetry.summary_activation_date'");
      $activation=$activationRaw?json_decode((string)$activationRaw['config_value'],true):null;$coverage['activation_date']=$activation;
      $coverage['active_users']=(int)(Db::one('SELECT COUNT(*) n FROM users WHERE is_active=1')['n']??0);
      $where=$activation?' AND summary_date>=?':'';$args=$activation?[$activation]:[];
      try{$coverage['summary_users_7d']=(int)(Db::one('SELECT COUNT(DISTINCT user_id) n FROM (SELECT user_id,local_date summary_date FROM user_activity_daily_summaries WHERE local_date>=DATE_SUB(CURRENT_DATE,INTERVAL 7 DAY) UNION ALL SELECT l.user_id,l.summary_date FROM mobile_activity_daily_summaries l WHERE l.summary_date>=DATE_SUB(CURRENT_DATE,INTERVAL 7 DAY) AND NOT EXISTS(SELECT 1 FROM user_activity_daily_summaries n WHERE n.user_id=l.user_id AND n.local_date=l.summary_date)) summaries'.$where,$args)['n']??0);}catch(Throwable $e){$coverage['summary_users_7d']=(int)(Db::one('SELECT COUNT(DISTINCT user_id) n FROM mobile_activity_daily_summaries WHERE summary_date>=DATE_SUB(CURRENT_DATE,INTERVAL 7 DAY)'.$where,$args)['n']??0);}
      $coverage['ratio']=$coverage['active_users']?min(1,$coverage['summary_users_7d']/$coverage['active_users']):0;
      if(is_string($activation)&&$activation<=(new DateTimeImmutable('today',new DateTimeZone('Asia/Tehran')))->format('Y-m-d')&&$coverage['ratio']!==null&&$coverage['ratio']<0.90)$alerts[]=['severity'=>'warning','code'=>'telemetry_summary_coverage_low','ratio'=>$coverage['ratio']];
    }catch(Throwable $e){}
    try{$recentRun=Db::one("SELECT status FROM database_log_retention_runs ORDER BY id DESC LIMIT 1");if($recentRun&&$recentRun['status']==='failed')$alerts[]=['severity'=>'warning','code'=>'retention_sweep_failed'];$last=Db::one("SELECT finished_at FROM database_log_retention_runs WHERE status='success' AND backup_verified=1 ORDER BY id DESC LIMIT 1");if(!$last||!$last['finished_at']||time()-strtotime($last['finished_at'])>48*3600)$alerts[]=['severity'=>'page','code'=>'retention_sweep_stall'];}catch(Throwable $e){}
    return ['window_hours'=>168,'totals'=>$totals,'recent_5m'=>$recent,'client_schema_distribution'=>$summary,'rollout_coverage'=>$coverage,'alerts'=>$alerts,'minute'=>$rows];
  }
}
