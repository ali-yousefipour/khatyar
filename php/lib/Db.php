<?php
class Db {
  private static $pdo = null;
  private static $capacityFailure = null;
  private static $allowConnectionRetry = true;
  private static $requestAuditId = null;
  public static function requestAuditId(): string {
    if(self::$requestAuditId===null)self::$requestAuditId=bin2hex(random_bytes(12));
    return self::$requestAuditId;
  }
  private static function logDriverFailure(PDOException $e,string $stage,int $retry=0): void {
    if(PHP_SAPI==='cli'&&!isset($_SERVER['REQUEST_METHOD']))return;
    error_log('kh_db_event request_id='.self::requestAuditId().' operation='.self::auditOperation((string)($_SERVER['REQUEST_URI']??'')).' stage='.$stage.' retry='.$retry.' driver_code='.(int)($e->errorInfo[1]??0));
  }

  // Uniform sampling: no extra SQL, no request body, raw URL, token, or raw IP.
  // The hosting error log must remain private. Disable with KHATYAR_API_AUDIT_SAMPLE=0.
  private static $auditStarted = false;
  private static $audit = null;
  public static function auditFamily(string $uri): string {
    $path = strtolower((string)(parse_url($uri, PHP_URL_PATH) ?: ''));
    if (preg_match('~^/(?:api/)?radio(?:[-/.]|$)~',$path)) return 'radio';
    if (preg_match('~^/api/(?:auth|session)(?:/|$)~',$path)) return 'auth_session';
    if (in_array($path,['/health','/api/health','/api/live','/public-stats.php','/api/settings/public'],true)) return 'health_settings';
    if (preg_match('~^/api/(?:my/)?(?:attendance|presence|checkin|checkout|check-in|check-out)~',$path)) return 'attendance_presence';
    if (preg_match('~^/api/(?:my/)?(?:notifications|messages|unread-counts|inbox)~',$path)) return 'messages_notifications';
    if (str_starts_with($path,'/api/admin/')) return 'admin_api';
    if (str_starts_with($path,'/api/')) return 'other_api';
    return 'other';
  }
  // Fixed operation allowlist, never log raw route fragments or query strings.
  public static function auditOperation(string $uri, $op=null): string {
    $path=strtolower((string)(parse_url($uri,PHP_URL_PATH)?:''));
    if(self::auditFamily($uri)==='radio'){
      $allowed=['poll','poll-all','channels','policy','presence','bootstrap','state','monitor','archive','audio','monitor-audio','responsible-recent','latest-three','channel-list','access','take','release','send','settings','shift-limit-get','shift-limit-set','realtime-ticket'];
      return is_string($op)&&in_array($op,$allowed,true)?'radio_'.$op:'radio_other';
    }
    $map=['/api/live'=>'liveness','/public-stats.php'=>'public_stats','/api/health'=>'readiness','/health'=>'readiness',
      '/api/session/app-login-config'=>'app_login_config','/api/session/web-login-config'=>'web_login_config',
      '/api/admin/settings'=>'admin_settings','/api/auth/me'=>'auth_me','/api/admin/attendance-report'=>'attendance_report',
      '/api/admin/users/full-report-export'=>'users_full_report','/api/my/mobile-bootstrap'=>'mobile_bootstrap',
      '/api/my/inbox-sync'=>'inbox_sync',
      '/api/my/dashboard'=>'dashboard','/api/my/notifications'=>'notifications','/api/my/unread-counts'=>'unread_counts','/api/my/messages'=>'messages',
      '/api/operations/my-mission'=>'my_mission','/api/operations/visit-program'=>'visit_program','/api/my/visit-program'=>'visit_program','/api/operations/my-dashboard'=>'operations_dashboard',
      '/api/auth/login'=>'auth_login','/api/session/start'=>'session_start','/api/session/renew'=>'session_renew','/api/media'=>'media','/api/my/checkin'=>'checkin','/api/my/checkout'=>'checkout',
      '/api/my/presence-check'=>'presence_check','/api/my/shift-schedule'=>'shift_schedule',
      '/api/my/work-timer'=>'work_timer','/api/my/app-config'=>'app_config','/api/my/lines'=>'my_lines',
      '/api/my/app-items'=>'app_items','/api/me/full-profile'=>'full_profile','/api/locations'=>'location',
      '/api/activity/telemetry'=>'telemetry','/api/activity/device-health'=>'device_health',
      '/api/my/checkin-config'=>'checkin_config','/api/my/payslip'=>'payslip','/api/subscription/status'=>'subscription_status',
      '/api/school-service/access'=>'school_access','/api/my/daily-performance'=>'daily_performance',
      '/api/my/selfie-commands'=>'selfie_commands','/api/my/screenshot-commands'=>'screenshot_commands',
      '/api/my/covert-selfie-request'=>'selfie_request','/api/my/field-alerts'=>'field_alerts',
      '/api/my/team'=>'team','/api/my/requests'=>'requests','/api/my/shift-cover-status'=>'shift_cover_status'];
    if(in_array($path,['/api/checklist','/api/checklist/durable'],true))return 'checklist';
    if($path==='/api/reports')return 'reports';
    if($path==='/api/my/delivery-receipt')return 'delivery_receipt';
    return $map[$path]??'other';
  }
  public static function auditSource(string $address, string $secret, string $day): string {
    $packed = @inet_pton($address);
    if ($packed === false || strlen($secret)<16) return '-';
    return substr(hash_hmac('sha256',"khatyar-api-audit\n".$day."\n".$packed,$secret),0,24);
  }
  // Private, bounded hourly ring outside app/ (document root).
  // No SQL, no blocking lock, no path or request input in filenames.
  private const AUDIT_SLOT_BYTES=2097152;
  private const AUDIT_SLOTS=24;
  private static function auditDirectory(): string {
    // Test override is restricted to CLI with an explicit test directory.
    $test=PHP_SAPI==='cli'?getenv('KHATYAR_API_AUDIT_TEST_DIR'):false;
    return is_string($test)&&$test!==''?$test:dirname(__DIR__).'/.api-audit';
  }
  private static function writeAuditRecord(string $record): bool {
    if(strlen($record)>1024||str_contains($record,"\n")||str_contains($record,"\r"))return false;
    $dir=self::auditDirectory();
    if(is_link($dir))return false;
    if(!is_dir($dir)&&!@mkdir($dir,0700,true)&&!is_dir($dir))return false;
    if(!is_dir($dir)||is_link($dir)||!@chmod($dir,0700))return false;
    $hour=intdiv(time(),3600);
    $file=$dir.'/slot-'.sprintf('%02d',$hour%self::AUDIT_SLOTS).'.log';
    if(is_link($file))return false;
    $fp=@fopen($file,'c+b');
    if(!$fp)return false;
    try {
      if(!@flock($fp,LOCK_EX|LOCK_NB))return false;
      if(!@chmod($file,0600))return false;
      $header='kh_api_audit_slot_v1 hour='.$hour."\n";
      rewind($fp);
      if(fgets($fp,128)!==$header){
        if(!ftruncate($fp,0))return false;
        rewind($fp);
        if(fwrite($fp,$header)!==strlen($header))return false;
      }
      $size=fstat($fp)['size']??self::AUDIT_SLOT_BYTES;
      if($size+strlen($record)+1>self::AUDIT_SLOT_BYTES)return false;
      if(fseek($fp,0,SEEK_END)!==0)return false;
      $written=fwrite($fp,$record."\n");
      if($written===strlen($record)+1)return true;
      // A short write cannot leave a corrupt record at the end of the slot.
      @ftruncate($fp,$size);
      return false;
    } finally { fclose($fp); }
  }
  // Read only current slots, newest first, under a strict total byte budget.
  // The protected deployment diagnostic consumes sanitized aggregates only.
  public static function readApiAuditTail(int $budget=2097152): array {
    $budget=max(0,min(2097152,$budget));$remaining=$budget;
    $dir=self::auditDirectory();$hour=intdiv(time(),3600);
    $tail='';$files=0;$limited=false;
    if(!is_dir($dir)||is_link($dir))return ['tail'=>'','files'=>0,'bytes'=>0,'limited'=>false];
    for($age=0;$age<self::AUDIT_SLOTS;$age++){
      $slotHour=$hour-$age;
      $file=$dir.'/slot-'.sprintf('%02d',$slotHour%self::AUDIT_SLOTS).'.log';
      if(!is_file($file)||is_link($file))continue;
      if($remaining<=0){$limited=true;break;}
      $fp=@fopen($file,'rb');if(!$fp)continue;
      try {
        if(!@flock($fp,LOCK_SH|LOCK_NB))continue;
        if(fgets($fp,128)!=='kh_api_audit_slot_v1 hour='.$slotHour."\n")continue;
        $offset=ftell($fp);$size=fstat($fp)['size']??0;
        if($size-$offset>$remaining){
          $limited=true;
          if(fseek($fp,-$remaining,SEEK_END)!==0)continue;
          fgets($fp,1025);
        }
        $chunk=stream_get_contents($fp,$remaining);
        if(!is_string($chunk))continue;
        $files++;$remaining-=strlen($chunk);
        $tail=$chunk.$tail;
      } finally { fclose($fp); }
    }
    return ['tail'=>$tail,'files'=>$files,'bytes'=>$budget-$remaining,'limited'=>$limited];
  }
  private static function startApiAudit(): void {
    if (self::$auditStarted) return;
    self::$auditStarted = true;
    if (PHP_SAPI === 'cli' && !isset($_SERVER['REQUEST_METHOD'])) return;
    $uri=(string)($_SERVER['REQUEST_URI']??'');
    $family=self::auditFamily($uri);
    if ($family==='other') return;
    $setting=getenv('KHATYAR_API_AUDIT_SAMPLE');
    $oneIn=$setting===false?10:max(0,min(1000,(int)$setting));
    if (!$oneIn || random_int(1,$oneIn)!==1) return;
    $method=strtoupper((string)($_SERVER['REQUEST_METHOD']??'GET'));
    if (!in_array($method,['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'],true)) $method='OTHER';
    self::$audit=['family'=>$family,'operation'=>self::auditOperation($uri,$_GET['op']??null),'method'=>$method,'one_in'=>$oneIn,'started'=>microtime(true),
      'connect_attempts'=>0,'capacity_errors'=>0,'connect_ms'=>0,'query_count'=>0,'query_ms'=>0,'max_query_ms'=>0,
      'held_since'=>null,'held_ms'=>0];
    register_shutdown_function(static function(): void {
      try {
        $a=self::$audit;
        if (!$a) return;
        $now=microtime(true);
        $held=$a['held_ms']+($a['held_since']===null?0:($now-$a['held_since'])*1000);
        // REMOTE_ADDR only; forwarded headers are attacker-controlled unless the host sanitizes them.
        $config=$GLOBALS['CONFIG']??[];
        $source=self::auditSource((string)($_SERVER['REMOTE_ADDR']??''),(string)($config['jwt_secret']??''),gmdate('Y-m-d'));
        $status=(int)(http_response_code()?:200);
        $record=sprintf('kh_api_audit_v1 minute=%s family=%s method=%s status=%d source=%s one_in=%d elapsed_ms=%d connects=%d capacity=%d connect_ms=%d queries=%d query_ms=%d max_query_ms=%d held_ms=%d operation=%s',
          gmdate('YmdHi'),$a['family'],$a['method'],$status,$source,$a['one_in'],(int)round(($now-$a['started'])*1000),
          $a['connect_attempts'],$a['capacity_errors'],(int)round($a['connect_ms']),$a['query_count'],(int)round($a['query_ms']),
          (int)round($a['max_query_ms']),(int)round($held),$a['operation']);
        if(!self::writeAuditRecord($record))error_log($record);
      } catch(Throwable $ignored) { /* diagnostics must never break a response */ }
    });
  }

  // Only connection-capacity failures are eligible for reconnect backoff.
  // Do not confuse hourly quotas, lock timeouts or lost writes with capacity.
  public static function isCapacityError(Throwable $e): bool {
    if (!($e instanceof PDOException)) return false;
    $code = (int)($e->errorInfo[1] ?? 0);
    if (in_array($code, [1040, 1203], true)) return true;
    $message = $e->getMessage();
    return preg_match('/\[(?:1040|1203)\]|max_user_connections|too many connections/i', $message) === 1
      && stripos($message, 'max_connections_per_hour') === false;
  }

  // Classify read-side infrastructure failures without replaying any statement.
  public static function isTransientReadError(Throwable $e): bool {
    if (!($e instanceof PDOException)) return false;
    if (self::isCapacityError($e)) return true;
    return in_array((int)($e->errorInfo[1] ?? 0), [1205,1213,2002,2003,2006,2013,3024], true);
  }

  public static function capacityResponse(Throwable $e): bool {
    if (!self::isCapacityError($e)) return false;
    if (!headers_sent()) {
      header('Retry-After: ' . random_int(3, 5));
      header('Cache-Control: no-store, max-age=0');
    }
    return true;
  }

  // Standalone API entry points do not share the main router's catch block.
  public static function installApiExceptionHandler(bool $retryConnections = true): void {
    self::startApiAudit();
    if(!headers_sent())header('X-Request-ID: '.self::requestAuditId());
    self::$allowConnectionRetry = $retryConnections;
    set_exception_handler(static function(Throwable $e): void {
      $capacity = self::capacityResponse($e);
      error_log('api_uncaught type='.get_class($e).' capacity='.(int)$capacity
        .' driver_code='.(int)($e instanceof PDOException ? ($e->errorInfo[1] ?? 0) : 0));
      if (headers_sent()) return;
      http_response_code($capacity ? 503 : 500);
      header('Content-Type: application/json; charset=utf-8');
      header('Cache-Control: no-store, max-age=0');
      $status=$capacity?503:500;
      $payload=['ok'=>false,'error'=>$capacity
        ? 'سرور موقتاً شلوغ است؛ لطفاً کمی بعد دوباره تلاش کنید.'
        : 'خطای داخلی سرور'];
      if(class_exists('Http',false)&&method_exists('Http','directJson'))Http::directJson($payload,$status);
      // Early bootstrap failures may precede loading Http.php.
      $payload['error_code']=$capacity?'SERVICE_UNAVAILABLE':'INTERNAL_ERROR';
      $payload['request_id']=self::requestAuditId();
      $payload['retryable']=false;
      echo json_encode($payload,JSON_UNESCAPED_UNICODE);
    });
  }
  // Release idle read connections before polling waits or slow media clients.
  // Never disconnect an active transaction (that would roll it back).
  public static function releaseIdle() {
    if (self::$pdo && self::$pdo->inTransaction()) return false;
    if (self::$audit && self::$audit['held_since'] !== null) {
      self::$audit['held_ms'] += (microtime(true)-self::$audit['held_since'])*1000;
      self::$audit['held_since']=null;
    }
    self::$pdo = null;
    return true;
  }
  public static function pdo(bool $retry = true) {
    self::startApiAudit();
    if (self::$pdo) return self::$pdo;
    // A failed connection must not be retried again by optional queries, audit
    // logging or fallback code within the same PHP request.
    if (self::$capacityFailure !== null) throw self::$capacityFailure;
    $c = require __DIR__ . '/../config.php';
    $dsn = "mysql:host={$c['db_host']};dbname={$c['db_name']};charset=utf8mb4";
    // The DSN already negotiates utf8mb4. Keep session settings as separate,
    // portable statements instead of combining SET NAMES with a variable assignment.
    $options = [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
      PDO::ATTR_EMULATE_PREPARES => false,
      // Shared hosting: never keep idle database connections across PHP requests.
      PDO::ATTR_PERSISTENT => false,
      // MySQL connect timeout, not a timeout or retry of an executed statement.
      PDO::ATTR_TIMEOUT => max(1, min(10, (int)(getenv('KHATYAR_DB_CONNECT_TIMEOUT') ?: 3))),
    ];
    // MySQL 1203 is a per-account connection limit. A short, randomized,
    // bounded backoff can bridge transient spikes without retrying SQL writes.
    // Never retry arbitrary SQL after execution (it could have committed).
    for ($attempt = 0; ; ++$attempt) {
      $connectionStarted=microtime(true);
      if (self::$audit) self::$audit['connect_attempts']++;
      try {
        $pdo = new PDO($dsn, $c['db_user'], $c['db_pass'], $options);
        if (self::$audit) {
          self::$audit['connect_ms']+=(microtime(true)-$connectionStarted)*1000;
          self::$audit['held_since']=microtime(true);
        }
        break;
      } catch (PDOException $e) {
        if (self::$audit) self::$audit['connect_ms']+=(microtime(true)-$connectionStarted)*1000;
        self::logDriverFailure($e,'connect',$attempt);
        if (!self::isCapacityError($e)) { self::$capacityFailure = $e; throw $e; }
        if (self::$audit) self::$audit['capacity_errors']++;
        if (!$retry || !self::$allowConnectionRetry || $attempt >= 1) {
          self::$capacityFailure = $e;
          error_log('db connection capacity reached; connection attempts exhausted');
          throw $e;
        }
        error_log('db connection capacity reached; retry attempt=1');
        usleep(random_int(100000, 250000));
      }
    }
    // Some shared-host MySQL accounts reject SESSION variable changes even
    // though connecting and querying are permitted. Do not convert an optional
    // connection preference into a complete login / API outage.
    self::$pdo = $pdo;
    foreach ([
      "SET SESSION collation_connection = 'utf8mb4_unicode_ci'",
      "SET SESSION time_zone = '+03:30'",
    ] as $statement) {
      try { $pdo->exec($statement); }
      catch (PDOException $error) {
        error_log('db session preference unavailable: '.(str_contains($statement,'time_zone')?'timezone':'collation').' sqlstate='.$error->getCode());
      }
    }
    return self::$pdo;
  }
  private static function queryTiming($sql, $start) {
    $ms = (int)round((microtime(true) - $start) * 1000);
    if (self::$audit) {
      self::$audit['query_count']++;
      self::$audit['query_ms']+=$ms;
      self::$audit['max_query_ms']=max(self::$audit['max_query_ms'],$ms);
    }
    $threshold = max(100, (int)(getenv('KHATYAR_SLOW_SQL_MS') ?: 350));
    if ($ms < $threshold) return;
    // Never log SQL parameters, personal data or raw dynamic query text.
    $verb = strtoupper(strtok(ltrim((string)$sql), " \t\r\n") ?: 'SQL');
    error_log("slow_sql operation={$verb} hash=".substr(hash('sha256',(string)$sql),0,12)." elapsed_ms={$ms} request_id=".self::requestAuditId()." route_operation=".self::auditOperation((string)($_SERVER['REQUEST_URI']??''),$_GET['op']??null));
  }
  public static function all($sql, $params = []) {
    $start=microtime(true);
    try { $st=self::pdo()->prepare($sql); $st->execute($params); return $st->fetchAll(); }
    catch(PDOException $e){self::logDriverFailure($e,'query');throw $e;}
    finally { self::queryTiming($sql,$start); }
  }
  public static function one($sql, $params = []) {
    $start=microtime(true);
    try { $st=self::pdo()->prepare($sql); $st->execute($params); $r=$st->fetch(); return $r === false ? null : $r; }
    catch(PDOException $e){self::logDriverFailure($e,'query');throw $e;}
    finally { self::queryTiming($sql,$start); }
  }
  public static function run($sql, $params = []) {
    $start=microtime(true);
    try { $st=self::pdo()->prepare($sql); $st->execute($params); return $st; }
    catch(PDOException $e){self::logDriverFailure($e,'query');throw $e;}
    finally { self::queryTiming($sql,$start); }
  }
  public static function exec($sql, $params = []) { return self::run($sql, $params)->rowCount(); }
  public static function insert($sql, $params = []) { self::run($sql, $params); return (int) self::pdo()->lastInsertId(); }
  public static function lastId() { return (int) self::pdo()->lastInsertId(); }
  public static function query($sql, $params = []) { return self::run($sql, $params); }
  public static function lastInsertId() { return (int) self::pdo()->lastInsertId(); }
}
