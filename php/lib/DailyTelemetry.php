<?php
final class DailyTelemetry {
  private const KINDS=['app_active','internet','gps','session','vpn','network_wifi','network_cellular','network_3g','network_4g','network_5g','network_other'];
  private const DEFAULT_TYPES=['app','vpn','gps','network','session'];
  private const SUMMARY_TYPES=['app_foreground_seconds'=>'app','app_background_seconds'=>'app','session_active_seconds'=>'session','session_idle_seconds'=>'session','vpn_on_seconds'=>'vpn','vpn_transitions'=>'vpn','gps_on_seconds'=>'gps','gps_transitions'=>'gps','network_online_seconds'=>'network','network_transitions'=>'network','wifi_seconds'=>'network','cellular_seconds'=>'network','network_3g_seconds'=>'network','network_4g_seconds'=>'network','network_5g_seconds'=>'network'];

  private static function category(string $kind): ?string {
    if($kind==='app_active')return 'app';if($kind==='session')return 'session';if($kind==='vpn')return 'vpn';if($kind==='gps')return 'gps';
    if($kind==='internet'||str_starts_with($kind,'network_'))return 'network';return null;
  }
  private static function settings(): array {
    $values=[];
    foreach(Db::all("SELECT config_key,config_value FROM mobile_config WHERE config_key IN ('telemetry.enabled_types','telemetry.max_intervals_per_day','telemetry.max_payload_kb')") as $row)$values[(string)$row['config_key']]=json_decode((string)$row['config_value'],true);
    $types=$values['telemetry.enabled_types']??self::DEFAULT_TYPES;
    if(!is_array($types)||count(array_filter($types,static fn($type)=>is_string($type)&&in_array($type,self::DEFAULT_TYPES,true)))!==count($types)||count($types)!==count(array_unique($types)))$types=[];
    return ['types'=>$types,'max_intervals'=>max(24,min(256,(int)($values['telemetry.max_intervals_per_day']??256))),'max_payload_bytes'=>max(16384,min(1048576,(int)($values['telemetry.max_payload_kb']??256)*1024))];
  }

  public static function ingest(array $user,array $body): array {
    $uid=(int)($user['id']??0);
    if($uid<1)Http::error('نشست کاربر معتبر نیست',401);
    $deviceId=$body['device_id']??null;
    if(!is_string($deviceId)||$deviceId===''||strlen($deviceId)>120||!preg_match('/^[A-Za-z0-9._:-]+$/D',$deviceId)||
       !is_string($user['device_id']??null)||!hash_equals((string)$user['device_id'],$deviceId)||
       !in_array((string)($user['device_type']??''),['android','app','mobile'],true))Http::error('دستگاه خلاصه با نشست معتبر مطابقت ندارد',403);
    $date=$body['local_date']??$body['summary_date']??null;
    $timezone=$body['timezone']??null;$revision=$body['revision']??null;
    $summaryId=$body['summary_id']??null;$intervals=$body['intervals']??null;
    if(!is_string($date)||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$date))Http::error('تاریخ خلاصه معتبر نیست',422);
    if(!is_string($timezone)||!in_array($timezone,DateTimeZone::listIdentifiers(),true))Http::error('منطقه زمانی معتبر نیست',422);
    $zone=new DateTimeZone($timezone);$dateObject=DateTimeImmutable::createFromFormat('!Y-m-d',$date,$zone);
    if(!$dateObject||$dateObject->format('Y-m-d')!==$date)Http::error('تاریخ خلاصه معتبر نیست',422);
    $today=new DateTimeImmutable('today',$zone);
    if($dateObject>$today||$dateObject<$today->modify('-7 days'))Http::error('خلاصه خارج از بازه نگهداری آفلاین است',422);
    if(!is_int($revision)||$revision<1||$revision>2147483647)Http::error('نسخه خلاصه معتبر نیست',422);
    if(!is_string($summaryId)||$summaryId!==$uid.':'.$deviceId.':'.$date)Http::error('شناسه خلاصه معتبر نیست',422);
    $policy=self::settings();$enabled=$policy['types'];
    if(!is_array($intervals)||count($intervals)>$policy['max_intervals'])Http::error('تعداد بازه‌های خلاصه بیش از حد مجاز است',413);
    $dayStart=$dateObject->getTimestamp();$dayEnd=$dateObject->modify('+1 day')->getTimestamp();$now=time();
    $dayLength=$dayEnd-$dayStart;$normalized=[];$durations=[];$lastEndByKind=[];
    foreach($intervals as $item){
      if(!is_array($item)||!in_array($item['kind']??null,self::KINDS,true)||
         !is_int($item['start_ms']??null)||!is_int($item['end_ms']??null)||
         !is_string($item['start_at']??null)||!is_string($item['end_at']??null)||
         !in_array($item['confidence']??null,['observed','estimated','unknown'],true))Http::error('ساختار بازه خلاصه معتبر نیست',422);
      $from=intdiv($item['start_ms'],1000);$to=intdiv($item['end_ms'],1000);
      try{$isoStart=new DateTimeImmutable($item['start_at']);$isoEnd=new DateTimeImmutable($item['end_at']);}catch(Throwable $e){Http::error('زمان ISO بازه معتبر نیست',422);}
      $isoPattern='/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/D';
      if(!preg_match($isoPattern,$item['start_at'])||!preg_match($isoPattern,$item['end_at'])||
         abs($isoStart->getTimestamp()-$from)>1||abs($isoEnd->getTimestamp()-$to)>1||
         $zone->getOffset($isoStart)!==$isoStart->getOffset()||$zone->getOffset($isoEnd)!==$isoEnd->getOffset())Http::error('زمان ISO و UTC بازه هم‌خوان نیستند',422);
      $duration=$item['duration_seconds']??null;
      if(!is_int($duration)||$duration<0||$duration!==$to-$from)Http::error('مدت بازه با زمان آن هم‌خوان نیست',422);
      if($from<$dayStart||$to<$from||$to>$dayEnd||$to>$now+60)Http::error('زمان بازه خارج از روز انتخابی است',422);
      if($isoStart->setTimezone($zone)->format('Y-m-d')!==$date||($duration>0&&$isoEnd->modify('-1 second')->setTimezone($zone)->format('Y-m-d')!==$date))Http::error('منطقه زمانی بازه با تاریخ خلاصه هم‌خوان نیست',422);
      $kind=$item['kind'];if(!in_array(self::category($kind),$enabled,true))continue;if(isset($lastEndByKind[$kind])&&$from<$lastEndByKind[$kind])Http::error('بازه‌های خلاصه هم‌پوشانی دارند',422);$lastEndByKind[$kind]=$to;
      $normalizedItem=['kind'=>$kind,'type'=>is_string($item['type']??null)?substr($item['type'],0,40):$kind,'start_ms'=>$item['start_ms'],'end_ms'=>$item['end_ms'],'start_at'=>$item['start_at'],'end_at'=>$item['end_at'],'duration_seconds'=>$duration,'confidence'=>$item['confidence']];
      $normalized[]=$normalizedItem;
      if($item['confidence']!=='unknown')$durations[$kind]=($durations[$kind]??0)+$duration;
    }
    foreach($durations as $seconds)if($seconds>$dayLength)Http::error('مجموع مدت از طول واقعی روز بیشتر است',422);
    $transitions=$body['transitions']??[];if(!is_array($transitions)||count($transitions)>count(self::KINDS))Http::error('شمارنده انتقال‌ها معتبر نیست',422);
    $safeTransitions=[];foreach($transitions as $kind=>$count){if(!is_string($kind)||!in_array($kind,self::KINDS,true)||!is_int($count)||$count<0||$count>100000)Http::error('شمارنده انتقال‌ها معتبر نیست',422);if(in_array(self::category($kind),$enabled,true))$safeTransitions[$kind]=$count;}
    $schema=$body['schema_version']??null;if(!is_int($schema)||$schema!==1){require_once __DIR__.'/RadioV2Metrics.php';RadioV2Metrics::increment('telemetry_schema_reject_total');Http::error('نسخه ساختار خلاصه پشتیبانی نمی‌شود',422);}
    $skips=$body['protected_window_skips']??0;if(!is_int($skips)||$skips<0||$skips>100000)Http::error('شمارنده پنجره محافظت‌شده معتبر نیست',422);
    $truncated=$body['intervals_truncated']??false;if(!is_bool($truncated))Http::error('وضعیت کوتاه‌سازی خلاصه معتبر نیست',422);
    $summary=$body['summary']??[];if(!is_array($summary)||count($summary)>64)Http::error('ساختار آمار خلاصه معتبر نیست',422);
    $safeSummary=[];foreach($summary as $key=>$value){if(!is_string($key)||!preg_match('/^[a-z][a-z0-9_]{0,63}$/D',$key)||!is_int($value)||$value<0||$value>$dayLength)Http::error('مقدار آمار خلاصه معتبر نیست',422);if(isset(self::SUMMARY_TYPES[$key])&&in_array(self::SUMMARY_TYPES[$key],$enabled,true))$safeSummary[$key]=$value;}
    foreach($safeSummary as $seconds)if($seconds>$dayLength)Http::error('مجموع مدت از طول واقعی روز بیشتر است',422);
    $canonical=['schema_version'=>$schema,'local_date'=>$date,'device_id'=>$deviceId,'timezone'=>$timezone,'enabled_types'=>$enabled,'intervals'=>$normalized,'durations_seconds'=>$durations,'summary'=>$safeSummary,'transitions'=>$safeTransitions,'intervals_truncated'=>$truncated,'protected_window_skips'=>$skips];
    $payload=json_encode($canonical,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    if(strlen($payload)>$policy['max_payload_bytes'])Http::error('حجم خلاصه بیش از حد مجاز است',413);
    $digest=hash('sha256',$payload);
    $write=Db::run("INSERT INTO user_activity_daily_summaries(user_id,device_id,local_date,timezone,schema_version,revision,summary_json,interval_count,payload_hash,received_at)
      VALUES(?,?,?,?,?,?,?,?,?,NOW()) ON DUPLICATE KEY UPDATE
      timezone=IF(VALUES(revision)>revision,VALUES(timezone),timezone),schema_version=IF(VALUES(revision)>revision,VALUES(schema_version),schema_version),
      summary_json=IF(VALUES(revision)>revision,VALUES(summary_json),summary_json),payload_hash=IF(VALUES(revision)>revision,VALUES(payload_hash),payload_hash),
      interval_count=IF(VALUES(revision)>revision,VALUES(interval_count),interval_count),received_at=IF(VALUES(revision)>revision,NOW(),received_at),
      updated_at=IF(VALUES(revision)>revision,NOW(),updated_at),revision=GREATEST(revision,VALUES(revision))",
      [$uid,$deviceId,$date,$timezone,$schema,$revision,$payload,count($normalized),$digest]);
    $stored=Db::one('SELECT revision,payload_hash FROM user_activity_daily_summaries WHERE user_id=? AND device_id=? AND local_date=?',[$uid,$deviceId,$date]);
    if(!$stored)Http::error('ذخیره خلاصه انجام نشد',503);
    if((int)$stored['revision']===$revision&&!hash_equals((string)$stored['payload_hash'],$digest))Http::error('نسخه خلاصه با محتوای متفاوت تکرار شده است',409);
    $storedRevision=(int)$stored['revision'];$same=$storedRevision===$revision&&hash_equals((string)$stored['payload_hash'],$digest);
    require_once __DIR__.'/RadioV2Metrics.php';if($write->rowCount()>0){RadioV2Metrics::increment('telemetry_summary_upload_total');if($skips>0)RadioV2Metrics::increment('protected_window_skip_total',$skips);}
    return ['ok'=>true,'summary_date'=>$date,'revision'=>$storedRevision,'idempotent'=>$same,'stale'=>$storedRevision>$revision];
  }
}
