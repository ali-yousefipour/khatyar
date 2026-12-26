<?php
final class MobileConfig {
  public const SCHEMA_VERSION=1;
  public static function publicPayload(): ?array {
    $rows=Db::all("SELECT config_key,config_value,version,updated_at
      FROM mobile_config
      WHERE (classification='operational'
          AND config_key NOT LIKE 'retention.%'
          AND config_key NOT LIKE 'api.rate_limit_%'
          AND config_key NOT LIKE 'receipt.%')
        OR config_key IN ('radio.feature.enabled','protected_windows.enabled',
          'protected_windows.timezone','protected_windows.attendance_hours',
          'protected_windows.margin_minutes','protected_windows.resume_jitter_min_sec',
          'protected_windows.resume_jitter_max_sec','telemetry.summary_activation_date',
          'telemetry.upload_windows','telemetry.pending_retention_days')
      ORDER BY config_key ASC");
    $config=[];$versions=[];$updatedAt=null;
    foreach($rows as $row){
      $key=(string)($row['config_key']??'');
      if($key===''||!preg_match('/^[a-z][a-z0-9_.-]{1,99}$/D',$key))continue;
      $value=json_decode((string)($row['config_value']??''),true);
      if(json_last_error()!==JSON_ERROR_NONE)throw new RuntimeException('Invalid mobile config JSON for '.$key);
      // Sensitive controls are not generally exposed. This narrow allowlist
      // contains client-runtime policy only; admin/audit and retention values
      // remain server-only.
      $config[$key]=$value;$versions[$key]=(int)($row['version']??1);
      $stamp=(string)($row['updated_at']??'');
      if($stamp!==''&&($updatedAt===null||$stamp>$updatedAt))$updatedAt=$stamp;
    }
    $minimumRow=Db::one("SELECT config_value FROM mobile_config WHERE config_key='config.minimum_client_schema_version' LIMIT 1");
    $minimumValue=$minimumRow?json_decode((string)$minimumRow['config_value'],true):1;
    if(!is_int($minimumValue)||$minimumValue<1)throw new RuntimeException('Invalid minimum client schema version');
    $minimum=$minimumValue;
    $audit=Db::one("SELECT COALESCE(MAX(id),0) AS config_version FROM mobile_config_audit WHERE classification='operational'");
    $configVersion=(int)($audit['config_version']??0);
    $canonical=json_encode(['schema_version'=>self::SCHEMA_VERSION,'config_version'=>$configVersion,'minimum_client_schema_version'=>$minimum,'config'=>$config,'versions'=>$versions],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    $etag='"'.hash('sha256',$canonical).'"';
    header('ETag: '.$etag);
    header('Cache-Control: private, max-age=60, must-revalidate');
    header('Vary: Authorization, Accept-Encoding');
    $clientTag=trim((string)($_SERVER['HTTP_IF_NONE_MATCH']??''));
    if($clientTag!==''&&in_array($etag,array_map('trim',explode(',',$clientTag)),true)){
      if(class_exists('RadioV2Metrics'))RadioV2Metrics::increment('config_http_304_total');
      Http::notModified($etag);
    }
    $issued=time();
    return [
      'schema_version'=>self::SCHEMA_VERSION,
      'config_version'=>$configVersion,
      'issued_at'=>gmdate('c',$issued),
      'expires_at'=>gmdate('c',$issued+3600),
      'minimum_client_schema_version'=>$minimum,
      'updated_at'=>$updatedAt,
      'config'=>$config
    ];
  }
}
