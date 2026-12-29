<?php
// A server-created reference to a validated multipart file. Never deserialize
// this class from the request. Only explicitly audited fields may carry it.
final class KhatyarUploadedJpeg {
  private array $file;
  private string $field;
  private function __construct(array $file,string $field){$this->file=$file;$this->field=$field;}
  public static function fromValidatedUpload(array $file,string $field): self {
    if(!is_uploaded_file((string)($file['tmp_name']??'')))throw new InvalidArgumentException('invalid_upload');
    return new self($file,$field);
  }
  public function __toString(): string {return 'data:image/jpeg;multipart';}
  public function file(): array {return $this->file;}
  public function fingerprintValue(): array {return ['__validated_jpeg_field'=>$this->field];}
  // Only used when reconciling a receipt written by the prior representation.
  public function legacyDataUri(): string {
    $raw=file_get_contents($this->file['tmp_name']);
    if($raw===false)throw new RuntimeException('legacy_upload_fingerprint_unavailable');
    return 'data:image/jpeg;base64,'.base64_encode($raw);
  }
}
class Http {
  public static $currentToken = null;
  private static $clientRequest = null;
  private static $clientRequestReady = false;

  // Only the router may supply the already authenticated actor. Never derive
  // receipt ownership from a request field, unverified token or IP address.
  private static function clientRequestKey($body, ?array $actor) {
    $uuid = is_array($body) ? trim((string)($body['client_uuid'] ?? '')) : '';
    if ($uuid === '' || strlen($uuid) > 191 || !preg_match('/^[A-Za-z0-9._:-]+$/D', $uuid)) return null;
    $id = (int)($actor['id'] ?? 0);
    if (!$id || ($id < 0) !== !empty($actor['sc_only'])) return null;
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'POST'));
    if (!in_array($method,['POST','PUT','PATCH','DELETE'],true)) return null;
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '/';
    $scope = (!empty($actor['sc_only']) ? 'school-complaints:' : 'user:').$id;
    $legacyHash = hash('sha256',$uuid."\n".$method."\n".$path);
    $requestHash = hash('sha256',json_encode(['scoped-v1',$scope,$uuid,$method,$path],JSON_THROW_ON_ERROR));
    return [$uuid,$method,$path,$requestHash,$legacyHash];
  }
  private static function canonicalPayload($value,bool $legacyUploads=false) {
    if($value instanceof KhatyarUploadedJpeg)return $legacyUploads?$value->legacyDataUri():$value->fingerprintValue();
    if (!is_array($value)) return $value;
    if (!array_is_list($value)) ksort($value,SORT_STRING);
    foreach ($value as $key=>$part) $value[$key]=self::canonicalPayload($part,$legacyUploads);
    return $value;
  }
  private static function hasBinaryUpload($value): bool {
    if($value instanceof KhatyarUploadedJpeg)return true;
    if(is_array($value))foreach($value as $part)if(self::hasBinaryUpload($part))return true;
    return false;
  }
  private static function uploadFingerprint(array $file) {
    $walk=static function($tmp,$error) use (&$walk) {
      if(is_array($tmp)){
        $out=[];
        foreach($tmp as $key=>$part)$out[$key]=$walk($part,$error[$key]??UPLOAD_ERR_NO_FILE);
        return self::canonicalPayload($out);
      }
      if((int)$error===UPLOAD_ERR_NO_FILE)return ['error'=>UPLOAD_ERR_NO_FILE];
      if((int)$error!==UPLOAD_ERR_OK || !is_string($tmp) || !is_uploaded_file($tmp))
        self::error('فایل ارسالی برای ثبت امن درخواست معتبر نیست.',422);
      $hash=hash_file('sha256',$tmp);
      if($hash===false)self::error('خواندن فایل برای ثبت امن درخواست ناموفق بود.',503);
      return ['sha256'=>$hash];
    };
    return $walk($file['tmp_name']??'', $file['error']??UPLOAD_ERR_NO_FILE);
  }
  private static function payloadFingerprint($body,bool $legacyUploads=false): string {
    $query=$_GET;
    unset($query['token']);
    $files=[];
    foreach($_FILES as $key=>$file)if(is_array($file))$files[$key]=self::uploadFingerprint($file);
    return hash('sha256',json_encode(self::canonicalPayload([$body,$query,$files],$legacyUploads),
      JSON_THROW_ON_ERROR|JSON_PRESERVE_ZERO_FRACTION));
  }
  private static function domainReplaySafe(string $path, $body): bool {
    if(in_array($path,['/api/my/checkin','/api/my/checkout','/api/attendance','/api/attendance/exit'],true))
      return function_exists('_attendance_receipts_ready')&&_attendance_receipts_ready();
    if($path==='/api/checklist/durable')
      return function_exists('_checklist_receipts_ready')&&_checklist_receipts_ready();
    if($path==='/api/official-visits'&&is_array($body)&&(int)($body['image_receipt_version']??0)===1)
      return function_exists('_official_visit_image_receipts_ready')&&_official_visit_image_receipts_ready();
    if($path==='/api/reports'&&is_array($body)&&(int)($body['image_receipt_version']??0)===1)
      return function_exists('_report_image_receipts_ready')&&_report_image_receipts_ready();
    if($path==='/api/my/presence-check')
      return is_array($body)&&is_string($body['request_id']??null)&&$body['request_id']!=='';
    // The manual handler atomically reserves a per-user UUID and stores the
    // request and provisional punch in one transaction. Other request types
    // do not have that replay guarantee.
    if($path==='/api/my/requests'&&is_array($body)&&($body['type']??null)==='manual')
      return is_string($body['client_uuid']??null)&&preg_match('/^[a-zA-Z0-9_-]{12,110}$/D',$body['client_uuid'])===1;
    return false;
  }
  private static function respondToReceipt(array $row, string $fingerprint, string $requestHash, bool $domainSafe=false,$body=null): bool {
    $receipt=json_decode((string)($row['response_json']??''),true);
    if(!is_array($receipt)||!isset($receipt['fingerprint'])||!is_string($receipt['fingerprint']))
      self::error('شناسه درخواست با اطلاعات متفاوت یا رسید نامعتبر استفاده شده است.',409);
    if(!hash_equals($receipt['fingerprint'],$fingerprint)){
      // Existing receipts retain their old exact-payload meaning. Do the
      // expensive compatibility conversion ONLY when reconciling such a receipt.
      if(!self::hasBinaryUpload($body)||!hash_equals($receipt['fingerprint'],self::payloadFingerprint($body,true)))
        self::error('شناسه درخواست با اطلاعات متفاوت یا رسید نامعتبر استفاده شده است.',409);
      $fingerprint=$receipt['fingerprint'];
    }
    $status=(int)($row['status_code']??0);
    if($status>=200&&$status<300&&array_key_exists('result',$receipt))
      self::json($receipt['result'],$status);
    // Only the explicitly audited domain handlers can safely reconcile an
    // uncertain write; their transactional attendance receipt or challenge
    // lock is the source of truth. Reacquire the generic reservation by CAS.
    $created=(string)($row['created_at']??'');
    $age=$created!==''?time()-(strtotime($created)?:time()):0;
    if($domainSafe&&($status>=400||($status===102&&$age>=600))&&$created!==''){
      $won=Db::exec("UPDATE api_client_requests_v2 SET status_code=102,created_at=NOW() WHERE request_hash=? AND status_code=? AND created_at=?",[$requestHash,$status,$created]);
      if($won===1){self::$clientRequest=[$requestHash,$fingerprint];return true;}
    }
    // A running reservation must be retried later, not treated as a final
    // validation failure. Other uncertain writes remain blocked.
    if($status===102&&!headers_sent())header('Retry-After: 3');
    self::error('نتیجه عملیات قبلی هنوز تأیید نشده است؛ درخواست باید با سرور تطبیق داده شود.',409);
    return false;
  }
  // Keep periodic receipts compact without weakening the business ledger.
  // A UUID must carry a trustworthy, bounded timestamp. Unknown formats,
  // other methods and all business paths retain the existing reservation.
  public static function compactTelemetryExpiryAt(string $method,string $path,$body,?int $now=null): ?int {
    if($method!=='POST'||!is_array($body)||!in_array($path,['/api/locations','/api/activity/telemetry','/api/activity/vpn-status','/api/activity/device-health'],true))return null;
    $uuid=$body['client_uuid']??null;
    if(!is_string($uuid)||!preg_match('/^q_([0-9a-z]{7,11})_[0-9a-z]{1,16}$/D',$uuid,$m))return null;
    $now=$now??time();
    $ts=(int)floor((float)base_convert($m[1],36,10)/1000);
    // The telemetry route shares a UUID namespace across kinds, so preserve
    // heartbeat receipts for 31 days too (a changed kind must not replay).
    $days=$path==='/api/activity/device-health'?8:31;
    if($ts<=0||$ts>$now+600||$ts<$now-($days-1)*86400)return null;
    return $ts+$days*86400;
  }
  private static function compactTelemetryEnabled(): bool {
    $row=Db::one("SELECT value FROM app_settings WHERE ".chr(96)."key".chr(96)."='api_telemetry_receipts_v1_enabled' LIMIT 1");
    return $row!==null&&json_decode((string)$row['value'],true)===true;
  }
  private static function compactReceipt(string $hash): ?array {
    $row=Db::one("SELECT HEX(fingerprint) fingerprint,status_code,result_json FROM api_telemetry_receipts_v1 WHERE request_hash=UNHEX(?) LIMIT 1",[$hash]);
    if(!$row)return null;
    $receipt=['fingerprint'=>strtolower((string)$row['fingerprint'])];
    if((int)$row['status_code']>=200&&(int)$row['status_code']<300&&$row['result_json']!==null)$receipt['result']=json_decode((string)$row['result_json'],true,512,JSON_THROW_ON_ERROR);
    return ['status_code'=>$row['status_code'],'response_json'=>json_encode($receipt,JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE)];
  }
  // Amortized, indexed expiry work. Nonblocking lock prevents a thundering
  // herd; never delete fresh receipts or touch the business ledger here.
  public static function pruneCompactTelemetryReceipts(int $limit=128): int {
    $limit=max(1,min(512,$limit));
    $lock='khatyar.telemetry.receipts.gc.v1';
    if((int)(Db::one("SELECT GET_LOCK(?,0) acquired",[$lock])['acquired']??0)!==1)return 0;
    try{
      return Db::exec("DELETE FROM api_telemetry_receipts_v1 WHERE expires_at_epoch < UNIX_TIMESTAMP() ORDER BY expires_at_epoch LIMIT $limit");
    }finally{Db::one("SELECT RELEASE_LOCK(?) released",[$lock]);}
  }
  private static function reserveCompactTelemetry(string $hash,string $fingerprint,int $expiresAt,$body): void {
    try{
      Db::run("INSERT INTO api_telemetry_receipts_v1(request_hash,fingerprint,status_code,expires_at_epoch) VALUES(UNHEX(?),UNHEX(?),102,?)",[$hash,$fingerprint,$expiresAt]);
    }catch(PDOException $e){
      if((int)($e->errorInfo[1]??0)!==1062)throw $e;
      $row=self::compactReceipt($hash);
      if($row)self::respondToReceipt($row,$fingerprint,$hash,false,$body);
      if(!headers_sent())header('Retry-After: 3');
      self::error('این عملیات هم‌زمان در حال پردازش است.',409);
    }
    self::$clientRequest=[$hash,$fingerprint,'telemetry'];
    // Approximately one in 32 reservations, capacity four times ingestion.
    // A failed cleanup cannot turn an accepted reservation into a failed one.
    if(hexdec(substr($hash,0,2))%32===0){
      try{self::pruneCompactTelemetryReceipts();}catch(Throwable $e){error_log('telemetry receipt expiry unavailable type='.get_class($e));}
    }
  }
  private static function beginClientRequest($body, ?array $actor=null) {
    if (self::$clientRequestReady) return;
    $key = self::clientRequestKey($body,$actor);
    if (!$key || !class_exists('Db')) return;
    self::$clientRequestReady = true;
    [$uuid,$method,$path,$requestHash,$legacyHash] = $key;
    try {
      $fingerprint=self::payloadFingerprint($body);
      $compactExpires=self::compactTelemetryExpiryAt($method,$path,$body);
      $compact=$compactExpires!==null&&self::compactTelemetryEnabled();
      if($compact){
        $compactRow=self::compactReceipt($requestHash);
        if($compactRow)self::respondToReceipt($compactRow,$fingerprint,$requestHash,false,$body);
      }
      // The existing unique request_hash index is the reservation arbiter.
      $domainSafe=self::domainReplaySafe($path,$body);
      if(in_array($path,['/api/my/checkin','/api/my/checkout','/api/attendance','/api/attendance/exit'],true)&&function_exists('_attendance_receipts_ready')&&!$domainSafe){
        if(!headers_sent())header('Retry-After: 3');
        self::error('ساختار ثبت امن تردد هنوز آماده نیست؛ درخواست را در صف حفظ کنید.',503);
      }
      $row=Db::one("SELECT id,status_code,response_json,created_at FROM api_client_requests_v2 WHERE request_hash=? LIMIT 1",[$requestHash]);
      if($row&&self::respondToReceipt($row,$fingerprint,$requestHash,$domainSafe,$body))return;
      // Legacy receipts have no authenticated owner. Do not expose their
      // responses or silently re-execute a possibly committed mutation.
      $legacy=Db::one("SELECT id FROM api_client_requests_v2 WHERE request_hash=? LIMIT 1",[$legacyHash]);
      if($legacy&&!$domainSafe)self::error('رسید قدیمی فاقد مالک تأییدشده است؛ ابتدا وضعیت عملیات را بررسی کنید.',409);
      if($compact&&($path!=='/api/activity/telemetry'||in_array($body['kind']??null,['online','offline','gps_on','gps_off','internet_off','internet_on','heartbeat','session_start','session_end','app_foreground','app_background'],true))){
        self::reserveCompactTelemetry($requestHash,$fingerprint,$compactExpires,$body);return;
      }
      try {
        Db::run("INSERT INTO api_client_requests_v2(request_hash,client_uuid,method,path,status_code,response_json) VALUES(?,?,?,?,102,?)",
          [$requestHash,$uuid,$method,$path,json_encode(['fingerprint'=>$fingerprint],JSON_THROW_ON_ERROR)]);
      } catch(PDOException $e) {
        if((int)($e->errorInfo[1]??0)!==1062)throw $e;
        $row=Db::one("SELECT id,status_code,response_json,created_at FROM api_client_requests_v2 WHERE request_hash=? LIMIT 1",[$requestHash]);
        if($row&&self::respondToReceipt($row,$fingerprint,$requestHash,$domainSafe,$body))return;
        if(!headers_sent())header('Retry-After: 3');
        self::error('این عملیات هم‌زمان در حال پردازش است.',409);
      }
      self::$clientRequest=[$requestHash,$fingerprint];
    } catch(Throwable $e) {
      self::$clientRequest=null;
      error_log('client request reservation unavailable type='.get_class($e).' driver_code='.(int)($e instanceof PDOException?($e->errorInfo[1]??0):0));
      if(method_exists('Db','capacityResponse'))Db::capacityResponse($e);
      if(!headers_sent())header('Retry-After: 3');
      self::error('ثبت امن درخواست موقتاً در دسترس نیست؛ شناسه درخواست را حفظ کنید.',503);
    }
  }
  private static function finishClientRequest($data,$code) {
    if(!self::$clientRequest||!class_exists('Db'))return;
    [$requestHash,$fingerprint]=self::$clientRequest;
    try {
      if((self::$clientRequest[2]??null)==='telemetry'){
        if($code>=200&&$code<300){
          Db::run("UPDATE api_telemetry_receipts_v1 SET status_code=?,result_json=? WHERE request_hash=UNHEX(?) AND status_code=102",
            [$code,json_encode($data,JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE),$requestHash]);
        }else{
          Db::run("UPDATE api_telemetry_receipts_v1 SET status_code=? WHERE request_hash=UNHEX(?) AND status_code=102",[$code,$requestHash]);
        }
        return;
      }
      if($code>=200&&$code<300){
        Db::run("UPDATE api_client_requests_v2 SET status_code=?,response_json=?,completed_at=NOW() WHERE request_hash=?",
          [$code,json_encode(['fingerprint'=>$fingerprint,'result'=>$data],JSON_THROW_ON_ERROR|JSON_INVALID_UTF8_SUBSTITUTE),$requestHash]);
      } else {
        // A non-success response may follow a committed write. Preserve the
        // reservation until explicit reconciliation; never permit a blind replay.
        Db::run("UPDATE api_client_requests_v2 SET status_code=? WHERE request_hash=? AND status_code=102",[$code,$requestHash]);
      }
    } catch(Throwable $e) {
      error_log('client request completion unavailable type='.get_class($e));
    }
  }


  // Only these exact, non-business telemetry endpoints have a finite replay
  // horizon. The mobile q_<base36 millisecond timestamp>_<suffix> identity
  // survives offline retry; expiration must be checked BEFORE reserving it.
  public static function telemetryTimestamp($value): ?int {
    if(is_int($value)||is_float($value)||(is_string($value)&&preg_match('/^[0-9]{9,16}$/D',$value))){
      $n=(float)$value;
      if(!is_finite($n)||$n<=0)return null;
      return (int)($n>=100000000000?$n/1000:$n);
    }
    if(!is_string($value)||!preg_match('/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:?\d{2})?$/D',$value))return null;
    $parsed=date_parse($value);
    if($parsed['error_count']||$parsed['warning_count'])return null;
    $ts=strtotime($value);
    return $ts===false?null:$ts;
  }
  public static function telemetryExpiry(string $path,$body,?int $now=null): array {
    $out=['body'=>$body,'response'=>null,'invalid'=>false];
    $paths=['/api/locations','/api/activity/telemetry','/api/activity/vpn-status','/api/activity/device-health'];
    if(!in_array($path,$paths,true)||!is_array($body))return $out;
    $now=$now??time();
    $days=($path==='/api/activity/device-health'||($path==='/api/activity/telemetry'&&($body['kind']??null)==='heartbeat'))?7:30;
    $cutoff=$now-$days*86400;
    $ack=['ok'=>true,'expired'=>true];
    if($path==='/api/locations')$ack['saved']=0;
    // Expired request IDs never re-enter the generic reservation table.
    // Do not infer an age from other UUID formats or business paths.
    $uuid=$body['client_uuid']??null;
    if(is_string($uuid)&&preg_match('/^q_([0-9a-z]{7,11})_[0-9a-z]{1,16}$/D',$uuid,$m)){
      $ms=(float)base_convert($m[1],36,10);
      if($ms<=0||$ms>($now+600)*1000){$out['invalid']=true;return $out;}
      if($ms<$cutoff*1000){$out['response']=$ack;return $out;}
    }
    foreach(['client_time','client_timestamp_ms'] as $field){
      if(!array_key_exists($field,$body)||$body[$field]===null||$body[$field]==='')continue;
      $ts=self::telemetryTimestamp($body[$field]);
      if($ts===null||$ts>$now+600){$out['invalid']=true;return $out;}
      if($ts<$cutoff){$out['response']=$ack;return $out;}
    }
    if($path==='/api/locations'){
      if(!isset($body['pings'])||!is_array($body['pings']))return $out;
      $fresh=[];
      foreach($body['pings'] as $point){
        if(!is_array($point)||!array_key_exists('captured_at',$point)){
          $out['invalid']=true;return $out;
        }
        $ts=self::telemetryTimestamp($point['captured_at']);
        if($ts===null||$ts>$now+600){$out['invalid']=true;return $out;}
        if($ts>=$cutoff){$point['captured_at']=date('Y-m-d H:i:s',$ts);$fresh[]=$point;}
      }
      if($body['pings']&&!$fresh){$out['response']=$ack;return $out;}
      // The router fingerprints the ORIGINAL request, then gives the
      // handler only the retained points. A retry has the same fingerprint.
      $out['body']['pings']=$fresh;
      return $out;
    }
    $field=['/api/activity/telemetry'=>'at','/api/activity/vpn-status'=>'checked_at','/api/activity/device-health'=>'captured_at'][$path];
    if(isset($body[$field])&&$body[$field]!==''){
      $ts=self::telemetryTimestamp($body[$field]);
      if($ts===null||$ts>$now+600){$out['invalid']=true;return $out;}
      if($ts<$cutoff)$out['response']=$ack;
      else $out['body'][$field]=date('Y-m-d H:i:s',$ts);
    }
    return $out;
  }

  public static function reserveClientRequest($body, ?array $actor=null) { self::beginClientRequest($body,$actor); }

  // Validate before reserving a database receipt. No filename or client MIME
  // is trusted; bounded pixel count protects the full GD decode.
  public static function jpegUploadError(array $file,int $minDimension=1): ?string {
    $tmp=(string)($file['tmp_name']??'');
    $size=(int)($file['size']??0);
    if((int)($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK||!is_uploaded_file($tmp))return 'jpeg_missing';
    if($size<4||$size>120*1024||@filesize($tmp)!==$size)return 'jpeg_size';
    if((new finfo(FILEINFO_MIME_TYPE))->file($tmp)!=='image/jpeg')return 'jpeg_mime';
    $fp=@fopen($tmp,'rb');
    if(!$fp)return 'jpeg_read';
    try{
      if(fread($fp,3)!=="\xFF\xD8\xFF"||fseek($fp,-2,SEEK_END)!==0||fread($fp,2)!=="\xFF\xD9")return 'jpeg_signature';
    }finally{fclose($fp);}
    $dim=@getimagesize($tmp);
    if(!$dim||($dim[2]??0)!==IMAGETYPE_JPEG||$dim[0]<$minDimension||$dim[1]<$minDimension||
      $dim[0]>4096||$dim[1]>4096||$dim[0]*$dim[1]>16777216)return 'jpeg_dimensions';
    if(!function_exists('imagecreatefromjpeg'))return 'jpeg_decoder_unavailable';
    $warning=false;
    set_error_handler(static function()use(&$warning){$warning=true;return true;});
    try{$im=imagecreatefromjpeg($tmp);}catch(Throwable $e){$im=false;}finally{restore_error_handler();}
    if($im!==false)imagedestroy($im);
    return $im===false||$warning?'jpeg_decode':null;
  }
  private static function rejectJpeg(string $code): void {
    $requestId=class_exists('Db')&&method_exists('Db','requestAuditId')?Db::requestAuditId():'unavailable';
    error_log('kh_jpeg_rejected request_id='.$requestId.' code='.$code);
    self::json(['ok'=>false,'error'=>'تصویر JPG معتبر نیست یا قابل پردازش نیست.','error_code'=>$code,'request_id'=>$requestId],
      $code==='jpeg_decoder_unavailable'||$code==='jpeg_read'?503:($code==='jpeg_size'?413:422));
  }
  public static function body(bool $reserve = true) {
    $len = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    $contentType = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
    // Multi-image reports contain multiple compressed JPG parts; retain the
    // tighter JSON limit and a separate bounded multipart request limit.
    $max = strpos($contentType,'multipart/form-data')!==false
      ? 16 * 1024 * 1024 : 5 * 1024 * 1024;
    if ($len > $max) self::error('حجم درخواست بیش از حد مجاز است', 413);
    // Presence photographs arrive as binary multipart JPEGs. Handlers store
    // the validated temporary uploads directly without encoding their bytes.
    if (strpos($contentType, 'multipart/form-data') !== false) {
      // PHP only automatically populates multipart arrays for POST. PHP 8.4
      // provides a bounded parser for the existing Android PUT/PATCH uploads.
      $verb=strtoupper((string)($_SERVER['REQUEST_METHOD']??'POST'));
      if($verb!=='POST'&&empty($_POST)&&empty($_FILES)){
        if(!function_exists('request_parse_body'))self::error('ارسال تصویر با این روش در نسخه PHP سرور پشتیبانی نمی‌شود.',415);
        try{[$_POST,$_FILES]=request_parse_body(['post_max_size'=>'16M','upload_max_filesize'=>'3M','max_file_uploads'=>12]);}
        catch(Throwable $e){self::error('ساختار درخواست چندبخشی نامعتبر است.',422);}
      }
      $body = is_array($_POST) ? $_POST : [];
      $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
      // Transparent binary-JPEG envelope for existing JSON handlers. Rebuild
      // the original nested object only after validating every uploaded image.
      if (array_key_exists('payload_json',$body)) {
        $decoded=json_decode((string)$body['payload_json'],true);
        if (!is_array($decoded) || json_last_error() !== JSON_ERROR_NONE)
          self::error('ساختار اطلاعات همراه تصاویر نامعتبر است.',400);
        $used=[];$imageBytes=0;
        // These exact top-level fields were audited: the handler consumes
        // the image via Media::saveBase64 and stores only its resulting path.
        // Other nested/form/legacy consumers keep their original contract.
        $directFields=[
          '/api/checklist'=>['photo_data'],
          '/api/checklist/durable'=>['photo_data'],
          '/api/school-service/inspections-with-photo'=>['photo_data'],
          '/api/official-visits'=>['photo_data'],
          '/api/my/periodic-renew'=>['photo'],
          '/api/me/photo'=>['photo'],
          '/api/admin/messages'=>['attachment_data'],
          '/api/notices'=>['attachment_data'],
          '/api/line-visits'=>['photo_data'],
          '/api/reports'=>['attachment_data'],
          '/api/company-request/upload'=>['file_base64'],
          '/api/company-document/analyze'=>['file_base64'],
          '/api/company-document/validate'=>['file_base64'],
        ];
        $allowedFields=$verb==='POST'?($directFields[$path]??[]):[];
        if($verb==='POST'&&preg_match('~^/api/admin/users/[0-9]+/photo$~D',(string)$path))$allowedFields=['photo'];
        if($verb==='POST'&&preg_match('~^/api/school-service/inspections/[0-9]+/photos$~D',(string)$path))$allowedFields=['photo_data'];
        if($verb==='POST'&&preg_match('~^/api/school-service/schools/[0-9]+/photo$~D',(string)$path))$allowedFields=['photo_data'];
        $reportAttachments=($verb==='POST'&&$path==='/api/reports')||($verb==='PUT'&&preg_match('~^/api/reports/[0-9]+$~D',(string)$path));
        if($reportAttachments)$allowedFields=['attachment_data'];
        $restore=function($value,array $keys=[]) use (&$restore,&$used,&$imageBytes,$allowedFields,$reportAttachments) {
          if (is_array($value) && count($value)===1 && isset($value['__khatyar_upload_ref'])) {
            $field=(string)$value['__khatyar_upload_ref'];
            if (!preg_match('/^kh_jpeg_(?:[0-9]|1[01])$/D',$field))
              self::error('شناسه فایل تصویر نامعتبر است.',422);
            if (isset($used[$field])) self::error('شناسه تکراری تصویر معتبر نیست.',422);
            $used[$field]=true;
            $file=$_FILES[$field]??null;
            if (!is_array($file) || is_array($file['error']??null)
                || (int)($file['error']??UPLOAD_ERR_NO_FILE)!==UPLOAD_ERR_OK)
              self::error('فایل JPG ارسال نشده است.',422);
            $tmp=(string)$file['tmp_name'];
            if($error=self::jpegUploadError($file))self::rejectJpeg($error);
            $imageBytes+=(int)$file['size'];
            if($imageBytes>12*120*1024)self::rejectJpeg('jpeg_size');
            if((count($keys)===1&&in_array($keys[0],$allowedFields,true))||($reportAttachments&&count($keys)===3&&$keys[0]==='attachments'&&ctype_digit((string)$keys[1])&&in_array($keys[2],['data','attachment_data'],true)))
              return KhatyarUploadedJpeg::fromValidatedUpload($file,$field);
            $raw=file_get_contents($tmp);
            if ($raw===false)self::error('خواندن فایل ارسالی ناموفق بود.',503);
            return 'data:image/jpeg;base64,'.base64_encode($raw);
          }
          if (is_array($value)) foreach ($value as $k=>$part) $value[$k]=$restore($part,array_merge($keys,[$k]));
          return $value;
        };
        $body=$restore($decoded);
        if ($reserve) self::beginClientRequest($body);
        return $body;
      }
      if ($path === '/api/my/presence-check') {
        foreach (['selfie','vehicles_photo'] as $field) {
          $upload = $_FILES[$field] ?? null;
          if (!is_array($upload) || is_array($upload['error'] ?? null)
              || (int)($upload['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK)
            self::error('هر دو تصویر صحت‌سنجی باید به صورت JPG ارسال شوند.',422);
          if($error=self::jpegUploadError($upload,32))self::rejectJpeg($error);
          // Preserve the legacy field validation contract; the handler stores
          // the verified $_FILES binary directly without a base64 round trip.
          $body[$field] = 'data:image/jpeg;base64,';
        }
      }
      if ($reserve) self::beginClientRequest($body);
      return $body;
    }
    if (strpos($contentType, 'application/x-www-form-urlencoded') !== false) {
      $body = is_array($_POST) ? $_POST : [];
      if ($reserve) self::beginClientRequest($body);
      return $body;
    }
    $raw = file_get_contents('php://input');
    if ($raw === '' || $raw === false) { if ($reserve) self::beginClientRequest([]); return []; }
    $j = json_decode($raw, true);
    if (json_last_error() !== JSON_ERROR_NONE) self::error('فرمت JSON نامعتبر است', 400);
    $body = is_array($j) ? $j : [];
    if ($reserve) self::beginClientRequest($body);
    return $body;
  }
  private static function stampMediaUrls($data) {
    if (is_array($data)) { foreach ($data as $k => $v) $data[$k] = self::stampMediaUrls($v); return $data; }
    if (is_string($data) && self::$currentToken && strpos($data, '/api/media?path=') === 0) {
      $query = parse_url($data, PHP_URL_QUERY);
      parse_str(is_string($query) ? $query : '', $params);
      $mediaPath = $params['path'] ?? null;
      if (!is_string($mediaPath) || $mediaPath === '') return $data;
      // Never put the bearer access token in an image URL: URLs leak via logs,
      // history and screenshots. Grant access only to this image for 15 minutes.
      $access = Jwt::verify(self::$currentToken, $GLOBALS['CONFIG']['jwt_secret']);
      if (!is_array($access) || ($access['t'] ?? 'a') !== 'a') return $data;
      unset($params['token']);
      $scopedToken = Jwt::sign([
        't' => 'media', 'sub' => (int)($access['sub'] ?? 0),
        'dt' => (string)($access['dt'] ?? 'web'),
        'device_id' => (string)($access['device_id'] ?? ''),
        'web_idle' => $access['web_idle']??null,
        'path_hash' => hash('sha256', $mediaPath),
      ], $GLOBALS['CONFIG']['jwt_secret'], 900);
      $params['token'] = $scopedToken;
      return '/api/media?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
    }
    return $data;
  }
  // Additive error contract: retain the legacy error message and any domain
  // fields. Retryability is advisory and never grants permission to replay a write.
  public static function normalizeError($data,int $status,string $method,string $requestId) {
    if($status<400||!is_array($data)||!isset($data['error'])||!is_string($data['error']))return $data;
    $codes=[400=>'BAD_REQUEST',401=>'UNAUTHENTICATED',403=>'FORBIDDEN',404=>'NOT_FOUND',
      405=>'METHOD_NOT_ALLOWED',408=>'REQUEST_TIMEOUT',409=>'CONFLICT',410=>'GONE',
      413=>'PAYLOAD_TOO_LARGE',415=>'UNSUPPORTED_MEDIA_TYPE',422=>'VALIDATION_ERROR',
      429=>'RATE_LIMITED',500=>'INTERNAL_ERROR',502=>'BAD_GATEWAY',503=>'SERVICE_UNAVAILABLE',504=>'GATEWAY_TIMEOUT'];
    $data['error_code']=$data['error_code']??($codes[$status]??($status>=500?'SERVER_ERROR':'CLIENT_ERROR'));
    $data['request_id']=$data['request_id']??$requestId;
    $data['retryable']=in_array(strtoupper($method),['GET','HEAD'],true)&&in_array($status,[408,429,502,503,504],true);
    return $data;
  }
  private static function errorRequestId(): string {
    if(class_exists('Db',false)&&method_exists('Db','requestAuditId'))return Db::requestAuditId();
    static $id=null;
    return $id??=bin2hex(random_bytes(12));
  }
  // Direct PHP entrypoints keep their existing success payload and do not
  // use the canonical router's receipt lifecycle or signed-media stamping.
  public static function directJson($data,int $status=200): void {
    if($status>=400&&is_array($data)&&isset($data['error'])&&is_string($data['error'])){
      $id=self::errorRequestId();
      // A legacy GET operation may mutate state; retry advice stays false
      // until the individual operation has a verified read-only contract.
      $data=self::normalizeError($data,$status,'',$id);
      if(!headers_sent())header('X-Request-ID: '.$id);
    }
    $encoded=json_encode($data,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_INVALID_UTF8_SUBSTITUTE);
    if($encoded===false){
      $status=500;
      $id=self::errorRequestId();
      $encoded=json_encode(self::normalizeError(['error'=>'خطای داخلی سرور'],500,'',$id),JSON_UNESCAPED_UNICODE);
      if(!headers_sent())header('X-Request-ID: '.$id);
    }
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo $encoded;
    exit;
  }
  public static function json($data, $code = 200) {
    if($code>=400&&is_array($data)&&isset($data['error'])&&is_string($data['error']))
      $data=self::normalizeError($data,(int)$code,(string)($_SERVER['REQUEST_METHOD']??''),self::errorRequestId());
    $receiptData=$data;
    if (self::$currentToken) $data = self::stampMediaUrls($data);
    $encoded = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($encoded === false) {
      error_log('HTTP JSON serialization failed: '.json_last_error_msg());
      $code = 500;
      $data = self::normalizeError(['error'=>'خطا در تولید پاسخ سرور؛ لطفاً دوباره تلاش کنید.'],500,(string)($_SERVER['REQUEST_METHOD']??''),self::errorRequestId());
      $encoded = json_encode($data, JSON_UNESCAPED_UNICODE);
    }
    self::finishClientRequest($code>=200&&$code<300?$receiptData:$data,$code);
    // Bounded numeric-only diagnostics for image-bearing HTTP requests.
    // Request ID is random, not the operation UUID (legacy UUIDs may contain user IDs).
    if(!empty($_FILES)&&class_exists('Db')&&method_exists('Db','requestAuditId')){
      $count=0;$bytes=0;
      foreach($_FILES as $file){if(is_array($file)&&is_numeric($file['size']??null)){$count++;$bytes+=(int)$file['size'];}}
      $started=(float)($_SERVER['REQUEST_TIME_FLOAT']??microtime(true));
      error_log(sprintf('kh_image_request request_id=%s operation=%s status=%d image_parts=%d uploaded_bytes=%d server_ms=%d receipt_id=%d',
        Db::requestAuditId(),Db::auditOperation((string)($_SERVER['REQUEST_URI']??'')),(int)$code,$count,$bytes,
        (int)round((microtime(true)-$started)*1000),$code>=200&&$code<300&&is_array($receiptData)?(int)($receiptData['id']??0):0));
    }
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo $encoded;
    exit;
  }
  public static function error($msg, $code = 400) { self::json(['error' => $msg], $code); }
  // Only authenticated, stable reference payloads may be conditionally reused.
  public static function referenceEtag(string $path,array $user,$data): ?string {
    if(empty($user['id'])||!is_array($data)||isset($data['error'])||($data['ok']??true)===false)return null;
    $lists=['/api/my/lines','/api/notice-reasons','/api/my/cultural-types','/api/my/cultural-places','/api/my/welfare-items','/api/my/welfare-places'];
    if(in_array($path,$lists,true)){if(!array_is_list($data))return null;}
    elseif($path==='/api/inventory/item-types'){if(!is_array($data['items']??null))return null;}
    elseif($path==='/api/my/app-config'){
      // This field records observation time rather than a database change.
      unset($data['config_revision']);
    }else return null;
    $scope=[$user['id'],$user['role_id']??null,$user['level']??null,$user['is_admin']??null,$user['role_title']??null];
    $encoded=json_encode([$path,$scope,self::canonicalPayload($data)],JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);
    return $encoded===false?null:'"'.hash('sha256',$encoded).'"';
  }
  public static function notModified(string $etag): never {
    if (!preg_match('/^"[a-f0-9]{64}"$/D', $etag)) throw new InvalidArgumentException('Invalid response ETag');
    header('ETag: '.$etag);
    header('Cache-Control: private, no-cache, must-revalidate');
    header('Vary: Origin, Authorization, X-Access-Token');
    http_response_code(304);
    exit;
  }
  // Standalone endpoints bypass index.php, but must enforce the same token
  // purpose, active account, device and session rules before any domain work.
  public static function directAccessUser(string $secret,callable $reject): array {
    $deny=static function(string $message,int $status)use($reject){
      $reject($message,$status);
      throw new LogicException('Authentication rejection must terminate');
    };
    $token=self::bearer();
    $payload=$token?Jwt::verify($token,$secret):null;
    if(!Jwt::isAccessPayload($payload)||empty($payload['sub']))$deny('توکن منقضی یا نامعتبر است',401);
    $dt=$payload['dt']??'web';
    $device=(string)($payload['device_id']??'');
    if(!in_array($dt,['web','android'],true))$deny('دسترسی این دستگاه غیرفعال شده است',403);
    $match=$device!==''?' AND s.device_id=?':'';
    $args=$device!==''?[$dt,$device,$payload['sub']]:[$dt,$payload['sub']];
    $user=Db::one("SELECT u.*,r.title AS role_title,r.level,r.is_admin,
      s.user_id AS __direct_session_uid,s.device_id AS __direct_session_device,s.revoked_at AS __direct_session_revoked
      FROM users u JOIN roles r ON r.id=u.role_id
      LEFT JOIN user_sessions s ON s.user_id=u.id AND s.device_type=?".$match."
      WHERE u.id=? LIMIT 1",$args);
    if(!$user||empty($user['is_active']))$deny('کاربر نامعتبر است',401);
    if(empty($user['allow_'.$dt]))$deny('دسترسی این دستگاه غیرفعال شده است',403);
    $unlimited=$dt==='web'&&in_array($user['role_title']??'', ['مدیر کل','رییس اداره بازرسی','نیروی اداری ارشد'],true);
    if(($user['__direct_session_uid']??null)===null||!empty($user['__direct_session_revoked'])||
      (!$unlimited&&($user['__direct_session_device']??null)!==($payload['device_id']??'')))
      $deny('نشست منقضی یا باطل شده است',401);
    if(!empty($user['must_change_pw']))$deny('برای ادامه ابتدا رمز عبور پیش‌فرض را تغییر دهید',403);
    unset($user['__direct_session_uid'],$user['__direct_session_device'],$user['__direct_session_revoked']);
    if(empty($user['is_admin'])){
      $row=Db::one("SELECT value FROM app_settings WHERE ".chr(96)."key".chr(96)."='maintenance_mode'");
      $maintenance=$row?json_decode($row['value'],true):null;
      if(!empty($maintenance['enabled']))$deny((string)($maintenance['message']??'')?:'سامانه موقتاً برای تعمیرات غیرفعال است',503);
    }
    self::$currentToken=$token;
    return $user;
  }
  // Standalone station APIs must never perform DDL or seed writes.
  public static function requireStationCaptureSchema(): void {
    $row=Db::one("SELECT value FROM app_settings WHERE ".chr(96)."key".chr(96)."=? LIMIT 1",['operational_schema_station_capture_v1']);
    if($row!==null&&json_decode((string)$row['value'],true)===true)return;
    // Existing installations can remain available during rolling deployment.
    $tables=[
      'line_station_locations'=>'id,line_id,station_code,station_status,station_name,latitude,longitude,accuracy_m,physical_address,street,location_photo_path,captured_by,captured_at,updated_at',
      'line_station_signs'=>'id,station_location_id,sign_type_id,photo_path,created_at',
      'station_sign_types'=>'id,title,code,is_active,sort_order,created_at,updated_at',
      'lines'=>'id,latitude,longitude,location_accuracy_m,station_name,location_photo_path,location_updated_by,location_updated_at,station_location_id,station_physical_address,station_street',
      'geofences'=>'id,station_location_id,station_code,purpose,base_radius_m,edge_tolerance_m',
    ];
    try{
      foreach($tables as $table=>$cols){
        $projection=implode(',',array_map(static fn($c)=>chr(96).$c.chr(96),explode(',',$cols)));
        Db::run('SELECT '.$projection.' FROM '.chr(96).$table.chr(96).' LIMIT 0');
      }
    }catch(PDOException $e){
      if(!in_array((int)($e->errorInfo[1]??0),[1054,1146],true))throw $e;
      self::error('ساختار ثبت ایستگاه هنوز آماده نیست؛ کمی بعد دوباره تلاش کنید.',503);
    }
  }
  public static function bearer() {
    $h = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (!$h && function_exists('apache_request_headers')) { $hdrs = apache_request_headers(); $h = $hdrs['Authorization'] ?? ($hdrs['authorization'] ?? ''); }
    if (stripos($h, 'Bearer ') === 0) return trim(substr($h, 7));
    $alt = trim((string)($_SERVER['HTTP_X_ACCESS_TOKEN'] ?? ''));
    if (!$alt && function_exists('apache_request_headers')) {
      $headers = apache_request_headers();
      $alt = trim((string)($headers['X-Access-Token'] ?? ($headers['x-access-token'] ?? '')));
    }
    if ($alt !== '') return $alt;
    if (!empty($_GET['token'])) {
      $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '';
      $allowed = ['#^/api/admin/[^/]+/export$#', '#^/api/admin/.*/export$#', '#^/api/reports/export$#', '#^/api/admin/backup$#', '#^/api/admin/backup-json$#', '#^/api/media$#'];
      if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET') foreach ($allowed as $re) if (preg_match($re, $path)) return $_GET['token'];
    }
    return null;
  }
}
