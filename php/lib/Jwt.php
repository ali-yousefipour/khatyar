<?php
class Jwt {
  public const WEB_IDLE_SECONDS=1800;
  public const WEB_IMPORT_IDLE_SECONDS=3600;
  public const WEB_OPERATION_IDLE_SECONDS=3600;
  public const WEB_OPERATION_MAX_ACTIVE=16;
  // Store one lease per signed browser/device identity outside the document root.
  // No SQL or request-time schema changes. Failure to read/write is fail-closed.
  private static function webIdleFile(array $p,string $secret): ?string {
    $uid=(int)($p['sub']??0);$dev=$p['device_id']??null;
    if($uid<1||!is_string($dev)||$dev===''||strlen($dev)>512)return null;
    $dir=dirname(__DIR__).'/.web-idle-sessions';
    if(!is_dir($dir)&&!@mkdir($dir,0700,true)&&!is_dir($dir))return null;
    if(is_link($dir))return null;
    return $dir.'/'.hash_hmac('sha256',json_encode([$uid,$dev]),$secret).'.lease';
  }
  private static function webIdleRecord(array $p,string $secret,string $action,int $now,?int $activityAt=null,?string $job=null,int $duration=0): bool {
    $id=$p['web_idle']??null;
    if(!is_string($id)||!preg_match('/^[a-f0-9]{32}$/D',$id))return false;
    $file=self::webIdleFile($p,$secret);
    if(!$file||is_link($file))return false;
    $handle=@fopen($file,$action==='start'?'c+':($action==='check'?'r':'r+'));
    if(!$handle)return false;
    try {
      if(!flock($handle,$action==='check'?LOCK_SH:LOCK_EX))return false;
      $raw=stream_get_contents($handle,4096);
      $record=json_decode((string)$raw,true);
      $same=is_array($record)&&is_string($record['id']??null)&&hash_equals($record['id'],$id)&&is_int($record['at']??null)&&$record['at']>0&&$record['at']<=$now;
      $idleValid=$same&&$now-$record['at']<self::WEB_IDLE_SECONDS;
      $importActive=$same&&is_string($record['import_job']??null)&&preg_match('/^[a-f0-9]{32}$/D',$record['import_job'])===1&&is_int($record['import_until']??null)&&$record['import_until']>$now&&$record['import_until']<=$now+self::WEB_IMPORT_IDLE_SECONDS;
      $operations=[];
      if($same&&is_array($record['operations']??null))foreach($record['operations'] as $operationId=>$until){
        if(is_string($operationId)&&preg_match('/^o[a-f0-9]{32}$/D',$operationId)===1&&is_int($until)&&$until>$now&&$until<=$now+self::WEB_OPERATION_IDLE_SECONDS)$operations[$operationId]=$until;
      }
      $valid=$idleValid||$importActive||count($operations)>0;
      if($action==='check')return $valid;
      if($action!=='start'&&!$valid)return false;
      if($action==='import_begin'){
        if(!$idleValid||$importActive||!is_string($job)||!preg_match('/^[a-f0-9]{32}$/D',$job))return false;
        $nextRecord=['id'=>$id,'at'=>$record['at'],'import_job'=>$job,'import_until'=>$now+max(1,min(self::WEB_IMPORT_IDLE_SECONDS,$duration))];
        if($operations)$nextRecord['operations']=$operations;
      }elseif($action==='import_finish'||$action==='import_abort'){
        if(!$importActive||!is_string($job)||!hash_equals($record['import_job'],$job))return false;
        $nextRecord=['id'=>$id,'at'=>$action==='import_finish'?$now:$record['at']];
        if($operations)$nextRecord['operations']=$operations;
      }elseif($action==='operation_begin'){
        if(!is_string($job)||!preg_match('/^o[a-f0-9]{32}$/D',$job))return false;
        if(isset($operations[$job]))return true;
        if(!$idleValid||count($operations)>=self::WEB_OPERATION_MAX_ACTIVE)return false;
        $operations[$job]=$now+max(1,min(self::WEB_OPERATION_IDLE_SECONDS,$duration));
        $nextRecord=['id'=>$id,'at'=>$now,'operations'=>(object)$operations];
        if($importActive){$nextRecord['import_job']=$record['import_job'];$nextRecord['import_until']=$record['import_until'];}
      }elseif($action==='operation_finish'||$action==='operation_abort'){
        if(!is_string($job)||!isset($operations[$job]))return false;
        unset($operations[$job]);
        $nextRecord=['id'=>$id,'at'=>$action==='operation_finish'?$now:$record['at']];
        if($operations)$nextRecord['operations']=(object)$operations;
        if($importActive){$nextRecord['import_job']=$record['import_job'];$nextRecord['import_until']=$record['import_until'];}
      }else{
        $at=$action==='end'?0:($action==='touch'?max((int)$record['at'],min($now,$activityAt??$now)):$now);
        if($action==='touch'&&$at===$record['at'])return true;
        $nextRecord=['id'=>$id,'at'=>$at];
        if($action!=='end'&&$importActive){$nextRecord['import_job']=$record['import_job'];$nextRecord['import_until']=$record['import_until'];}
        if($action!=='end'&&$operations)$nextRecord['operations']=(object)$operations;
      }
      $next=json_encode($nextRecord);
      rewind($handle);
      if(!ftruncate($handle,0)||fwrite($handle,$next)!==strlen($next)||!fflush($handle))return false;
      @chmod($file,0600);
      return true;
    }finally{flock($handle,LOCK_UN);fclose($handle);}
  }
  public static function webIdleStart(int $uid,string $device,string $secret): ?string {
    $id=bin2hex(random_bytes(16));
    return self::webIdleRecord(['sub'=>$uid,'device_id'=>$device,'web_idle'=>$id],$secret,'start',time())?$id:null;
  }
  public static function webIdleTouch(array $p,string $secret,int $ageSeconds=0): bool {
    $now=time();$age=max(0,min(30,$ageSeconds));
    return ($p['dt']??'')==='web'&&self::isAccessPayload($p)&&self::webIdleRecord($p,$secret,'touch',$now,$now-$age);
  }
  public static function webIdleEnd(array $p,string $secret): bool {
    return ($p['dt']??'')==='web'&&self::webIdleRecord($p,$secret,'end',time());
  }
  // Only authenticated import route handlers can create this bounded lease.
  // Ordinary requests, status polling and token renewal cannot start it.
  public static function webImportBegin(array $u,string $secret,int $duration): ?string {
    if(($u['device_type']??'')!=='web'||empty($u['is_admin']))return null;
    $p=['sub'=>(int)$u['id'],'device_id'=>$u['device_id']??null,'web_idle'=>$u['web_idle']??null];
    $job=bin2hex(random_bytes(16));
    return self::webIdleRecord($p,$secret,'import_begin',time(),null,$job,$duration)?$job:null;
  }
  public static function webImportFinish(array $u,string $secret,string $job,bool $success): bool {
    if(($u['device_type']??'')!=='web'||empty($u['is_admin']))return false;
    $p=['sub'=>(int)$u['id'],'device_id'=>$u['device_id']??null,'web_idle'=>$u['web_idle']??null];
    return self::webIdleRecord($p,$secret,$success?'import_finish':'import_abort',time(),null,$job);
  }
  // Only authenticated browser report/export requests can create
  // a bounded operation hold. The explicit start renews activity atomically
  // with the hold; it cannot start after the ordinary idle lease has expired.
  public static function webOperationBegin(array $p,string $secret,string $job): bool {
    return ($p['dt']??'')==='web'&&self::isAccessPayload($p)&&self::webIdleRecord($p,$secret,'operation_begin',time(),null,$job,self::WEB_OPERATION_IDLE_SECONDS);
  }
  public static function webOperationFinish(array $p,string $secret,string $job,bool $success): bool {
    return ($p['dt']??'')==='web'&&self::isAccessPayload($p)&&self::webIdleRecord($p,$secret,$success?'operation_finish':'operation_abort',time(),null,$job);
  }
  private static function b64($d){ return rtrim(strtr(base64_encode($d), '+/', '-_'), '='); }
  private static function b64d($d){ return base64_decode(strtr($d, '-_', '+/')); }
  public static function sign($payload, $secret, $ttl) {
    $payload['iat'] = time(); $payload['exp'] = time() + $ttl;
    $h = self::b64(json_encode(['alg'=>'HS256','typ'=>'JWT']));
    $p = self::b64(json_encode($payload, JSON_UNESCAPED_UNICODE));
    $sig = self::b64(hash_hmac('sha256', "$h.$p", $secret, true));
    return "$h.$p.$sig";
  }
  public static function verify($token, $secret, $allowExpiredAndroidRefresh = false) {
    if (!is_string($token) || $token === '' || strlen($token)>8192) return null;
    $parts = explode('.', $token);
    if (count($parts) !== 3) return null;
    [$h, $p, $sig] = $parts;
    $header = json_decode(self::b64d($h), true);
    if (!is_array($header)) return null;
    if (($header['alg'] ?? '') !== 'HS256' || ($header['typ'] ?? 'JWT') !== 'JWT') return null;
    $expected = self::b64(hash_hmac('sha256', "$h.$p", $secret, true));
    if (!hash_equals($expected, $sig)) return null;
    $payload = json_decode(self::b64d($p), true);
    if (!is_array($payload)) return null;
    // Android refresh credentials are non-expiring only at the dedicated
    // renewal endpoint. Signature, token purpose and exact server-side device
    // session MUST still be verified. Access/web/media tokens always expire.
    $androidRefresh = $allowExpiredAndroidRefresh === true
      && ($payload['dt'] ?? '') === 'android'
      && ($payload['t'] ?? '') === 'r'
      && is_string($payload['device_id'] ?? null)
      && strlen($payload['device_id']) >= 6
      && (int)($payload['sub'] ?? 0) > 0;
    if (!$androidRefresh && ($payload['exp'] ?? 0) < time()) return null;
    // Passive polling, media reads and token renewal never renew the idle lease.
    if (($payload['dt'] ?? 'web')==='web' && in_array($payload['t']??'a',['a','r','media','presence-image'],true)
        && !self::webIdleRecord($payload,$secret,'check',time())) return null;
    return $payload;
  }
  // Legacy access tokens have no type claim. Refresh tokens must never authorize API reads.
  public static function isAccessPayload($payload) {
    return is_array($payload) && in_array($payload['t'] ?? 'a', ['a'], true);
  }
}
