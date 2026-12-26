<?php
final class DailyTelemetry {
  private const KINDS=['app_active','internet','gps','session','vpn'];
  public static function ingest(array $user,array $body): array {
    $uid=(int)($user['id']??0);if($uid<1)Http::error('نشست کاربر معتبر نیست',401);
    $date=$body['summary_date']??null;$timezone=$body['timezone']??null;$revision=$body['revision']??null;$summaryId=$body['summary_id']??null;$intervals=$body['intervals']??null;
    if(!is_string($date)||!preg_match('/^\d{4}-\d{2}-\d{2}$/D',$date))Http::error('تاریخ خلاصه معتبر نیست',422);
    if(!is_string($timezone)||!in_array($timezone,DateTimeZone::listIdentifiers(),true))Http::error('منطقه زمانی معتبر نیست',422);
    $zone=new DateTimeZone($timezone);$dateObject=DateTimeImmutable::createFromFormat('!Y-m-d',$date,$zone);if(!$dateObject||$dateObject->format('Y-m-d')!==$date)Http::error('تاریخ خلاصه معتبر نیست',422);
    $today=(new DateTimeImmutable('today',$zone));if($dateObject>$today||$dateObject<$today->modify('-7 days'))Http::error('خلاصه خارج از بازه نگهداری آفلاین است',422);
    if(!is_int($revision)||$revision<1||$revision>2147483647)Http::error('نسخه خلاصه معتبر نیست',422);
    if(!is_string($summaryId)||$summaryId!==$uid.':'.$date)Http::error('شناسه خلاصه معتبر نیست',422);
    if(!is_array($intervals)||count($intervals)>256)Http::error('تعداد بازه‌های خلاصه بیش از حد مجاز است',413);
    $start=$dateObject->getTimestamp();$next=$dateObject->modify('+1 day')->getTimestamp();$now=time();$normalized=[];$durations=[];
    $lastEndByKind=[];foreach($intervals as $item){
      if(!is_array($item)||!in_array($item['kind']??null,self::KINDS,true)||!is_int($item['start_ms']??null)||!is_int($item['end_ms']??null))Http::error('ساختار بازه خلاصه معتبر نیست',422);
      $from=intdiv($item['start_ms'],1000);$to=intdiv($item['end_ms'],1000);
      if($from<$start-60||$to<$from||$to>$next+60||$to>$now+60)Http::error('زمان بازه خلاصه خارج از روز انتخابی است',422);
      $kind=$item['kind'];if(isset($lastEndByKind[$kind])&&$from<$lastEndByKind[$kind])Http::error('بازه‌های خلاصه هم‌پوشانی دارند',422);$lastEndByKind[$kind]=$to;
      $normalized[]=['kind'=>$item['kind'],'start_ms'=>$item['start_ms'],'end_ms'=>$item['end_ms']];
      $durations[$item['kind']]=($durations[$item['kind']]??0)+min(86400,max(0,$to-$from));
    }
    foreach($durations as $kind=>$seconds)$durations[$kind]=min(86400,$seconds);
    $schema=$body['schema_version']??null;if(!is_int($schema)||$schema<1||$schema>1){require_once __DIR__.'/RadioV2Metrics.php';RadioV2Metrics::increment('telemetry_schema_reject_total');Http::error('نسخه ساختار خلاصه پشتیبانی نمی‌شود',422);}
    $protectedSkips=$body['protected_window_skips']??0;if(!is_int($protectedSkips)||$protectedSkips<0||$protectedSkips>100000)Http::error('شمارنده پنجره محافظت‌شده معتبر نیست',422);
    $canonical=['schema_version'=>$schema,'timezone'=>$timezone,'intervals'=>$normalized,'durations_seconds'=>$durations,'protected_window_skips'=>$protectedSkips];
    $payload=json_encode($canonical,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    if(strlen($payload)>65536)Http::error('حجم خلاصه بیش از حد مجاز است',413);
    $digest=hash('sha256',$payload);
    $write=Db::run("INSERT INTO mobile_activity_daily_summaries(user_id,summary_date,revision,timezone,payload,payload_sha256,interval_count,received_at)
      VALUES(?,?,?,?,?,?,?,NOW()) ON DUPLICATE KEY UPDATE
      timezone=IF(VALUES(revision)>revision,VALUES(timezone),timezone),
      payload=IF(VALUES(revision)>revision,VALUES(payload),payload),
      payload_sha256=IF(VALUES(revision)>revision,VALUES(payload_sha256),payload_sha256),
      interval_count=IF(VALUES(revision)>revision,VALUES(interval_count),interval_count),
      received_at=IF(VALUES(revision)>revision,NOW(),received_at),
      revision=GREATEST(revision,VALUES(revision))",[$uid,$date,$revision,$timezone,$payload,$digest,count($normalized)]);
    $stored=Db::one('SELECT revision,payload_sha256 FROM mobile_activity_daily_summaries WHERE user_id=? AND summary_date=?',[$uid,$date]);
    if(!$stored)Http::error('ذخیره خلاصه انجام نشد',503);
    if((int)$stored['revision']===$revision&&!hash_equals((string)$stored['payload_sha256'],$digest))Http::error('نسخه خلاصه با محتوای متفاوت تکرار شده است',409);
    $storedRevision=(int)$stored['revision'];$same=$storedRevision===$revision&&hash_equals((string)$stored['payload_sha256'],$digest);
    require_once __DIR__.'/RadioV2Metrics.php';if($write->rowCount()>0){RadioV2Metrics::increment('telemetry_summary_upload_total');if($protectedSkips>0)RadioV2Metrics::increment('protected_window_skip_total',$protectedSkips);}
    return ['ok'=>true,'summary_date'=>$date,'revision'=>$storedRevision,'idempotent'=>$same,'stale'=>$storedRevision>$revision];
  }
}
