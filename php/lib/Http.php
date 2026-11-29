<?php
class Http {
  public static $currentToken = null;
  private static $clientRequest = null;
  private static $clientRequestReady = false;

  private static function clientRequestKey($body) {
    $uuid = is_array($body) ? trim((string)($body['client_uuid'] ?? '')) : '';
    if ($uuid === '' || strlen($uuid) > 191 || !preg_match('/^[A-Za-z0-9._:-]+$/', $uuid)) return null;
    $path = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '/';
    $method = strtoupper((string)($_SERVER['REQUEST_METHOD'] ?? 'POST'));
    return [$uuid, $method, $path, hash('sha256',$uuid."\n".$method."\n".$path)];
  }
  private static function beginClientRequest($body) {
    if (self::$clientRequestReady) return;
    self::$clientRequestReady = true;
    $key = self::clientRequestKey($body);
    if (!$key || !class_exists('Db')) return;
    [$uuid,$method,$path,$requestHash] = $key;
    try {
      // Idempotency table is created by deployment, not once per POST.
      $row = Db::one("SELECT id,status_code,response_json,created_at FROM api_client_requests_v2 WHERE request_hash=? LIMIT 1",[$requestHash]);
      if ($row) {
        $age = time() - (strtotime((string)$row['created_at']) ?: time());
        if ((int)$row['status_code'] >= 200 && (int)$row['status_code'] < 300 && !empty($row['response_json'])) {
          $data = json_decode($row['response_json'], true);
          if (json_last_error() === JSON_ERROR_NONE) self::json($data,(int)$row['status_code']);
        }
        if ((int)$row['status_code'] === 102 && $age < 600) self::error('این عملیات هم‌زمان در حال پردازش است. لطفاً کمی بعد دوباره تلاش کنید.',409);
        Db::run("DELETE FROM api_client_requests_v2 WHERE id=?",[$row['id']]);
      }
      try { Db::run("INSERT INTO api_client_requests_v2(request_hash,client_uuid,method,path,status_code) VALUES(?,?,?,?,102)",[$requestHash,$uuid,$method,$path]); }
      catch (PDOException $e) {
        // A concurrent insert may win after the initial SELECT. Only the
        // successful INSERT owns the reservation and may execute the handler.
        // Do not allow the loser to overwrite or delete the winner's receipt.
        if ((int)($e->errorInfo[1] ?? 0) !== 1062) throw $e;
        $row = Db::one("SELECT id,status_code,response_json FROM api_client_requests_v2 WHERE request_hash=? LIMIT 1",[$requestHash]);
        if ($row && (int)$row['status_code'] >= 200 && (int)$row['status_code'] < 300 && !empty($row['response_json'])) {
          $data = json_decode($row['response_json'], true);
          if (json_last_error() === JSON_ERROR_NONE) self::json($data,(int)$row['status_code']);
        }
        if (!headers_sent()) header('Retry-After: 3');
        self::error('این عملیات هم‌زمان در حال پردازش است. لطفاً کمی بعد دوباره تلاش کنید.',409);
      }
      self::$clientRequest = [$requestHash,$uuid,$method,$path];
    } catch (Throwable $e) {
      self::$clientRequest = null;
      // Fail closed: an unavailable receipt store is not permission to replay
      // an offline mutation without its idempotency guarantee.
      error_log('client request reservation unavailable type='.get_class($e).' driver_code='.(int)($e instanceof PDOException ? ($e->errorInfo[1] ?? 0) : 0));
      if (method_exists('Db','capacityResponse')) Db::capacityResponse($e);
      else if (!headers_sent()) header('Retry-After: 3');
      self::error('ثبت امن درخواست موقتاً در دسترس نیست؛ درخواست را با همان شناسه دوباره ارسال کنید.',503);
    }
  }
  private static function finishClientRequest($data,$code) {
    if (!self::$clientRequest || !class_exists('Db')) return;
    [$requestHash,$uuid,$method,$path] = self::$clientRequest;
    try {
      if ($code >= 200 && $code < 300) {
        Db::run("UPDATE api_client_requests_v2 SET status_code=?,response_json=?,completed_at=NOW() WHERE request_hash=?",[$code,json_encode($data,JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE),$requestHash]);
      } else {
        Db::run("DELETE FROM api_client_requests_v2 WHERE request_hash=?",[$requestHash]);
      }
    } catch (Throwable $e) {}
  }

  public static function reserveClientRequest($body) { self::beginClientRequest($body); }

  public static function body(bool $reserve = true) {
    $len = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
    $contentType = strtolower((string)($_SERVER['CONTENT_TYPE'] ?? ''));
    // Multi-image reports contain multiple compressed JPG parts; retain the
    // tighter JSON limit and a separate bounded multipart request limit.
    $max = strpos($contentType,'multipart/form-data')!==false
      ? 16 * 1024 * 1024 : 5 * 1024 * 1024;
    if ($len > $max) self::error('حجم درخواست بیش از حد مجاز است', 413);
    // Presence photographs arrive as binary multipart JPEGs. Translate the
    // two validated temporary uploads into the existing Media::saveBase64
    // contract, without sending base64 over the network or recompressing it.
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
        $used=[];
        $restore=function($value) use (&$restore,&$used) {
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
            $tmp=(string)($file['tmp_name']??'');
            $size=(int)($file['size']??0);
            if (!$tmp || !is_uploaded_file($tmp) || $size<1 || $size>3*1024*1024
                || (new finfo(FILEINFO_MIME_TYPE))->file($tmp)!=='image/jpeg')
              self::error('تصویر ارسالی باید JPG معتبر و کم‌حجم باشد.',422);
            $dim=@getimagesize($tmp);
            if(!$dim||($dim[2]??0)!==IMAGETYPE_JPEG||$dim[0]<1||$dim[1]<1||$dim[0]>4096||$dim[1]>4096)self::error('ابعاد تصویر JPG معتبر نیست.',422);
            $raw=file_get_contents($tmp);
            if ($raw===false)self::error('خواندن فایل ارسالی ناموفق بود.',503);
            return 'data:image/jpeg;base64,'.base64_encode($raw);
          }
          if (is_array($value)) foreach ($value as $k=>$part) $value[$k]=$restore($part);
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
          $tmp = (string)($upload['tmp_name'] ?? '');
          $size = (int)($upload['size'] ?? 0);
          if (!$tmp || !is_uploaded_file($tmp) || $size < 1 || $size > 3 * 1024 * 1024)
            self::error('فایل تصویر صحت‌سنجی نامعتبر یا بیش از حد مجاز است.',413);
          $type = (new finfo(FILEINFO_MIME_TYPE))->file($tmp);
          if ($type !== 'image/jpeg') self::error('فقط تصویر JPG پذیرفته می‌شود.',422);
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
  public static function json($data, $code = 200) {
    if (self::$currentToken) $data = self::stampMediaUrls($data);
    $encoded = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    if ($encoded === false) {
      error_log('HTTP JSON serialization failed: '.json_last_error_msg());
      $code = 500;
      $data = ['error'=>'خطا در تولید پاسخ سرور؛ لطفاً دوباره تلاش کنید.'];
      $encoded = json_encode($data, JSON_UNESCAPED_UNICODE);
    }
    self::finishClientRequest($data,$code);
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo $encoded;
    exit;
  }
  public static function error($msg, $code = 400) { self::json(['error' => $msg], $code); }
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
