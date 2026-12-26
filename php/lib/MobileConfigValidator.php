<?php
final class MobileConfigValidator {
  private const RULES=[
    'radio.feature.enabled'=>['type'=>'bool','class'=>'invariant'],
    'radio.poll_interval_min_sec'=>['type'=>'int','min'=>15,'max'=>300,'class'=>'operational'],
    'radio.poll_interval_max_sec'=>['type'=>'int','min'=>30,'max'=>600,'class'=>'operational'],
    'radio.poll_doze_interval_sec'=>['type'=>'int','min'=>60,'max'=>600,'class'=>'operational'],
    'radio.poll_trigger_debounce_sec'=>['type'=>'int','min'=>1,'max'=>30,'class'=>'operational'],
    'radio.poll_backoff_max_sec'=>['type'=>'int','min'=>60,'max'=>900,'class'=>'operational'],
    'radio.poll_resume_jitter_min_sec'=>['type'=>'int','min'=>0,'max'=>120,'class'=>'operational'],
    'radio.poll_resume_jitter_max_sec'=>['type'=>'int','min'=>0,'max'=>180,'class'=>'operational'],
    'telemetry.summary_interval_hours'=>['type'=>'int','min'=>24,'max'=>24,'class'=>'sensitive'],
    'telemetry.summary_activation_date'=>['type'=>'date_or_null','class'=>'sensitive'],
    'telemetry.pending_retention_days'=>['type'=>'int','min'=>1,'max'=>30,'class'=>'sensitive'],
    'telemetry.enabled_types'=>['type'=>'telemetry_types','class'=>'operational'],
    'telemetry.max_summaries_per_upload'=>['type'=>'int','min'=>1,'max'=>30,'class'=>'operational'],
    'telemetry.max_intervals_per_day'=>['type'=>'int','min'=>24,'max'=>256,'class'=>'operational'],
    'telemetry.merge_gap_seconds'=>['type'=>'int','min'=>0,'max'=>300,'class'=>'operational'],
    'telemetry.max_payload_kb'=>['type'=>'int','min'=>16,'max'=>1024,'class'=>'operational'],
    'telemetry.upload_retry_max'=>['type'=>'int','min'=>1,'max'=>20,'class'=>'operational'],
    'telemetry.upload_backoff_max_sec'=>['type'=>'int','min'=>60,'max'=>86400,'class'=>'operational'],
    'telemetry.upload_jitter_sec'=>['type'=>'int','min'=>0,'max'=>1800,'class'=>'operational'],
    'telemetry.upload_windows'=>['type'=>'time_windows','class'=>'sensitive'],
    'protected_windows.enabled'=>['type'=>'bool','class'=>'sensitive'],
    'protected_windows.timezone'=>['type'=>'timezone','class'=>'sensitive'],
    'protected_windows.attendance_hours'=>['type'=>'hours','class'=>'sensitive'],
    'protected_windows.margin_minutes'=>['type'=>'int','min'=>0,'max'=>60,'class'=>'sensitive'],
    'protected_windows.resume_jitter_min_sec'=>['type'=>'int','min'=>0,'max'=>120,'class'=>'sensitive'],
    'protected_windows.resume_jitter_max_sec'=>['type'=>'int','min'=>0,'max'=>180,'class'=>'sensitive'],
    'retention.default_days'=>['type'=>'int','min'=>7,'max'=>365,'class'=>'sensitive'],
    'retention.user_activity_days'=>['type'=>'int','min'=>7,'max'=>365,'class'=>'sensitive'],
    'retention.daily_summary_days'=>['type'=>'int','min'=>7,'max'=>365,'class'=>'sensitive'],
    'retention.activity_logs_days'=>['type'=>'int','min'=>7,'max'=>365,'class'=>'sensitive'],
    'retention.location_pings_days'=>['type'=>'int','min'=>7,'max'=>365,'class'=>'sensitive'],
    'retention.vpn_events_days'=>['type'=>'int','min'=>7,'max'=>365,'class'=>'sensitive'],
    'retention.station_exits_days'=>['type'=>'int','min'=>7,'max'=>365,'class'=>'sensitive'],
    'retention.mobile_device_health_days'=>['type'=>'int','min'=>1,'max'=>90,'class'=>'sensitive'],
    'retention.cleanup_window_start'=>['type'=>'time','class'=>'sensitive'],
    'retention.cleanup_window_end'=>['type'=>'time','class'=>'sensitive'],
    'retention.batch_size'=>['type'=>'int','min'=>100,'max'=>5000,'class'=>'sensitive'],
    'retention.max_rounds'=>['type'=>'int','min'=>1,'max'=>100,'class'=>'sensitive'],
    'retention.execution_budget_sec'=>['type'=>'int','min'=>5,'max'=>120,'class'=>'sensitive'],
    'retention.cleanup_jitter_min_sec'=>['type'=>'int','min'=>0,'max'=>1800,'class'=>'operational'],
    'retention.cleanup_jitter_max_sec'=>['type'=>'int','min'=>0,'max'=>3600,'class'=>'operational'],
    'api.rate_limit_default_per_minute'=>['type'=>'int','min'=>10,'max'=>1000,'class'=>'sensitive','baseline'=>true],
    'api.rate_limit_attendance_per_minute'=>['type'=>'int','min'=>1,'max'=>60,'class'=>'sensitive','baseline'=>true],
    'api.rate_limit_telemetry_per_minute'=>['type'=>'int','min'=>1,'max'=>120,'class'=>'sensitive','baseline'=>true],
    'api.rate_limit_global_per_minute'=>['type'=>'int','min'=>100,'max'=>100000,'class'=>'sensitive','baseline'=>true],
    'config.fetch_interval_hours'=>['type'=>'int','min'=>1,'max'=>24,'class'=>'operational'],
    'config.minimum_client_schema_version'=>['type'=>'int','min'=>1,'class'=>'sensitive'],
    'receipt.regular_days'=>['type'=>'positive_int','class'=>'operational'],
    'receipt.unresolved_days'=>['type'=>'positive_int','class'=>'sensitive'],
    'receipt.conflict_days'=>['type'=>'positive_int','class'=>'sensitive'],
    'receipt.failed_days'=>['type'=>'positive_int','class'=>'sensitive'],
    'receipt.idempotency_guard_days'=>['type'=>'int','min'=>31,'class'=>'invariant'],
    'receipt.audit_days'=>['type'=>'positive_int','class'=>'sensitive'],
  ];
  public static function rules(): array { return self::RULES; }
  public static function validate(array $changes,array $current=[]): array {
    $errors=[];$normalized=[];
    foreach($changes as $key=>$value){
      if($key==='protected_windows.windows_computed'){$errors[$key]='Computed value is read-only';continue;}
      $rule=self::RULES[$key]??null;
      if(!$rule){$errors[$key]='Unknown configuration key';continue;}
      if(($rule['baseline']??false)&&(!is_int($value)||$value<=0)){$errors[$key]='A measured production baseline is required';continue;}
      if(($rule['class']??'')==='invariant'){$errors[$key]='Invariant configuration is not editable';continue;}
      $type=$rule['type'];$valid=match($type){
        'int'=>is_int($value),
        'positive_int'=>is_int($value)&&$value>0,
        'bool'=>is_bool($value),
        'timezone'=>is_string($value)&&in_array($value,DateTimeZone::listIdentifiers(),true),
        'time'=>is_string($value)&&preg_match('/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/D',$value)===1,
        'date_or_null'=>$value===null||(is_string($value)&&preg_match('/^\d{4}-\d{2}-\d{2}$/D',$value)===1&&DateTimeImmutable::createFromFormat('!Y-m-d',$value)!==false&&DateTimeImmutable::createFromFormat('!Y-m-d',$value)->format('Y-m-d')===$value),
        'hours'=>is_array($value)&&count($value)>0&&count($value)===count(array_unique($value))&&count(array_filter($value,static fn($v)=>is_int($v)&&$v>=0&&$v<=23))===count($value),
        'telemetry_types'=>self::validTelemetryTypes($value),
        'time_windows'=>self::validTimeWindows($value),
        default=>false
      };
      if(!$valid){$errors[$key]='Invalid value type or format';continue;}
      if(isset($rule['min'])&&$value<$rule['min']){$errors[$key]='Value is below minimum '.$rule['min'];continue;}
      if(isset($rule['max'])&&$value>$rule['max']){$errors[$key]='Value exceeds maximum '.$rule['max'];continue;}
      $normalized[$key]=$value;
    }
    $candidate=array_replace($current,$normalized);
    self::dependency($candidate,$normalized,$errors,'radio.poll_interval_min_sec','radio.poll_interval_max_sec');
    $windows=$candidate['telemetry.upload_windows']??[];
    if(is_array($windows))foreach($windows as $window){$a=self::timeMinute($window['start']??'');$b=self::timeMinute($window['end']??'');foreach(self::computeProtectedWindows($candidate['protected_windows.attendance_hours']??[7,9,13,14,17,21,23],(int)($candidate['protected_windows.margin_minutes']??15)) as $protected){$p=self::timeMinute($protected['start']);$q=self::timeMinute($protected['end']);if($a!==null&&$b!==null&&$p!==null&&$q!==null&&$a<$q&&$p<$b){$errors['telemetry.upload_windows']='Upload windows must not overlap protected attendance windows';break 2;}}}
    self::dependency($candidate,$normalized,$errors,'radio.poll_resume_jitter_min_sec','radio.poll_resume_jitter_max_sec');
    self::dependency($candidate,$normalized,$errors,'protected_windows.resume_jitter_min_sec','protected_windows.resume_jitter_max_sec');
    self::dependency($candidate,$normalized,$errors,'retention.cleanup_jitter_min_sec','retention.cleanup_jitter_max_sec');
    if(isset($candidate['retention.cleanup_window_start'],$candidate['retention.cleanup_window_end'])
      && strcmp((string)$candidate['retention.cleanup_window_start'],(string)$candidate['retention.cleanup_window_end'])>=0)
      $errors['retention.cleanup_window_end']='Cleanup window end must be after start';
    if(isset($candidate['config.minimum_client_schema_version'],$current['config.minimum_client_schema_version'])
      && $candidate['config.minimum_client_schema_version']<$current['config.minimum_client_schema_version'])
      $errors['config.minimum_client_schema_version']='Minimum client schema version cannot decrease';
    if($errors){try{require_once __DIR__.'/RadioV2Metrics.php';RadioV2Metrics::increment('config_validation_failure_total');}catch(Throwable $ignored){}}
    return ['valid'=>count($errors)===0,'errors'=>$errors,'normalized'=>$normalized,'protected_windows'=>self::computeProtectedWindows(
      $candidate['protected_windows.attendance_hours']??[7,9,13,14,17,21,23],
      (int)($candidate['protected_windows.margin_minutes']??15)
    )];
  }
  private static function dependency(array $candidate,array $changed,array &$errors,string $minKey,string $maxKey): void {
    if(isset($candidate[$minKey],$candidate[$maxKey])&&$candidate[$minKey]>$candidate[$maxKey]){
      if(array_key_exists($maxKey,$changed))$errors[$maxKey]=$maxKey.' must be >= '.$minKey;
      else $errors[$minKey]=$minKey.' must be <= '.$maxKey;
    }
  }
  private static function timeMinute($value): ?int {if(!is_string($value)||preg_match('/^([01][0-9]|2[0-3]):([0-5][0-9])$/D',$value)!==1)return null;return (int)substr($value,0,2)*60+(int)substr($value,3,2);}
  private static function validTimeWindows($value): bool {
    if(!is_array($value)||count($value)<1||count($value)>4)return false;$previousEnd=-1;
    foreach($value as $window){if(!is_array($window))return false;$start=self::timeMinute($window['start']??null);$end=self::timeMinute($window['end']??null);if($start===null||$end===null||$start>=$end||$start<$previousEnd)return false;$previousEnd=$end;}
    return true;
  }
  private static function validTelemetryTypes($value): bool {
    $allowed=['app','vpn','gps','network','session'];
    if(!is_array($value)||count($value)>count($allowed))return false;
    foreach($value as $type)if(!is_string($type)||!in_array($type,$allowed,true))return false;
    return count($value)===count(array_unique($value));
  }
  public static function computeProtectedWindows(array $hours,int $margin): array {
    $hours=array_values(array_unique(array_filter($hours,static fn($h)=>is_int($h)&&$h>=0&&$h<=23)));
    sort($hours,SORT_NUMERIC);$groups=[];
    foreach($hours as $hour){
      $last=count($groups)-1;
      if($last>=0&&$hour===$groups[$last]['end_hour']+1)$groups[$last]['end_hour']=$hour;
      else $groups[]=['start_hour'=>$hour,'end_hour'=>$hour];
    }
    $out=[];
    foreach($groups as $g){
      $start=$g['start_hour']*60-$margin;$end=$g['end_hour']*60+$margin;
      $wraps=$start<0||$end>=1440;
      $start=($start%1440+1440)%1440;$end=($end%1440+1440)%1440;
      $fmt=static fn($m)=>sprintf('%02d:%02d',intdiv($m,60),$m%60);
      $window=['start'=>$fmt($start),'end'=>$fmt($end)];
      if($wraps)$window['wraps_day']=true;
      $out[]=$window;
    }
    return $out;
  }
}
