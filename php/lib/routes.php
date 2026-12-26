Warning: truncated output (original token count: 391558)
... 517654 bytes omitted ...

<?php
require_once __DIR__.'/AttendanceGate.php';
require_once __DIR__.'/GpsWorkIntervals.php';
require_once __DIR__.'/Seniority.php';
require_once __DIR__.'/SeniorityPeriods.php';
// ============ تعریف همهٔ مسیرهای API ============
const ADMIN = 3; // سطح ۳ و بالاتر = مدیریتی
// از این نسخه به بعد، به‌درخواست کارفرما، شمارهٔ نسخهٔ سایت و اپ اندروید و نام فایل زیپ پروژه
// همیشه یکسان و هماهنگ نگه داشته می‌شوند (به‌جای دو شمارندهٔ جداگانه مثل قبل).
const SITE_VERSION = '2.0.48';   // نسخهٔ سایت — همیشه با نسخهٔ اپ و نام فایل پروژه یکی است
const APP_VERSION = '2.0.48'; // نسخهٔ اپ اندروید — با هر تغییر افزایش می‌یابد
// Public update fallback must only advance after a signed APK is published.
const PUBLISHED_APP_VERSION = '2.0.48';

/* Radio v2 public, client-safe configuration. Sensitive and invariant values are never exposed. */
route('GET', '/api/mobile/config', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfig.php';
  require_once __DIR__.'/RadioV2Metrics.php';
  RadioV2Metrics::increment('config_fetch_total');
  try{return MobileConfig::publicPayload();}
  catch(Throwable $error){RadioV2Metrics::increment('config_fetch_error_total');$message=strtolower($error->getMessage());if(str_contains($message,'schema')||str_contains($message,'invalid mobile config json'))RadioV2Metrics::increment('config_schema_reject_total');throw $error;}
}, false);
route('POST', '/api/activity/daily-summary', static function($p,$b,$u) {
  require_once __DIR__.'/DailyTelemetry.php';
  try{return DailyTelemetry::ingest($u,is_array($b)?$b:[]);}
  catch(Throwable $error){require_once __DIR__.'/RadioV2Metrics.php';RadioV2Metrics::increment('telemetry_summary_upload_error_total');throw $error;}
});
route('GET', '/api/admin/mobile-config', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::list($u);
}, false, 3);
route('POST', '/api/admin/mobile-config', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::save($u,is_array($b)?$b:[]);
}, false, 3);
route('DELETE', '/api/admin/mobile-config/{key}', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::remove($u,$p,is_array($b)?$b:[]);
}, false, 3);

route('POST', '/api/admin/mobile-config/draft', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::draft($u,is_array($b)?$b:[]);
}, false, 3);
route('POST', '/api/admin/mobile-config/{id}/validate', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::validateProposal($u,$p);
}, false, 3);
route('POST', '/api/admin/mobile-config/{id}/preview', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::preview($u,$p);
}, false, 3);
route('POST', '/api/admin/mobile-config/{id}/approve', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::approve($u,$p,is_array($b)?$b:[]);
}, false, 3);
route('POST', '/api/admin/mobile-config/{id}/reject', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::reject($u,$p,is_array($b)?$b:[]);
}, false, 3);
route('POST', '/api/admin/mobile-config/{id}/publish', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::publishProposal($u,$p);
}, false, 3);
route('POST', '/api/admin/mobile-config/{id}/rollback', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::rollbackProposal($u,$p,is_array($b)?$b:[]);
}, false, 3);
route('GET', '/api/admin/mobile-config/proposals', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::proposals($u);
}, false, 3);
route('GET', '/api/admin/mobile-config/audit', static function($p,$b,$u) {
  require_once __DIR__.'/MobileConfigAdmin.php';
  return MobileConfigAdmin::audit($u);
}, false, 3);
route('GET', '/api/admin/mobile-config/monitoring', static function($p,$b,$u) {
  if(empty($u['is_admin']))Http::error('دسترسی مدیریتی لازم است',403);
  require_once __DIR__.'/RadioV2Metrics.php';
  $retention=Db::all("SELECT started_at,finished_at,status,table_name,deleted_rows,duration_ms,error_code FROM database_log_retention_runs ORDER BY id DESC LIMIT 100");
  return ['metrics'=>RadioV2Metrics::snapshot(),'retention_runs'=>$retention];
}, false, 3);




/* Phase 7.8 — زمان واقعی ثبت کلاینت برای عملیات آفلاین/آنلاین */
function _app_en_digits($s){
  $fa = ['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9'];
  return strtr((string)$s, $fa);
}
function _app_client_time($b, $fallback=null){
  if (!is_array($b)) $b = [];
  $v = $b['client_time'] ?? $b['client_timestamp_ms'] ?? $b['created_at'] ?? $b['captured_at'] ?? $b['at'] ?? $fallback;
  if ($v === null || $v === '') return date('Y-m-d H:i:s');
  if (is_numeric($v)) { $n=(float)$v; if ($n > 200000000000) $n = $n/1000; $ts=(int)$n; }
  else { $ts = strtotime(_app_en_digits((string)$v)); }
  if (!$ts) return date('Y-m-d H:i:s');
  $min = time() - 14*86400; $max = time() + 600;
  if ($ts < $min) $ts = $min;
  if ($ts > $max) $ts = time();
  return date('Y-m-d H:i:s', $ts);
}
function _app_jdate_from_time($dt){
  $ts = strtotime($dt ?: 'now'); if (!$ts) $ts = time();
  [$jy,$jm,$jd] = gregorian_to_jalali((int)date('Y',$ts),(int)date('m',$ts),(int)date('d',$ts));
  return sprintf('%04d/%02d/%02d',$jy,$jm,$jd);
}
function _app_normalize_jdate($v, $fallbackTime=null){
  $s = trim(_app_en_digits((string)$v));
  if ($s === '' || stripos($s,'undefined') !== false || stripos($s,'nan') !== false || stripos($s,'null') !== false) return _app_jdate_from_time($fallbackTime);
  $s = str_replace(['-','.','_',' '], '/', $s);
  if (preg_match('/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/', $s, $m)) {
    $jy=(int)$m[1]; $jm=(int)$m[2]; $jd=(int)$m[3];
    if ($jy>=1300 && $jy<=1500 && $jm>=1 && $jm<=12 && $jd>=1 && $jd<=31) return sprintf('%04d/%02d/%02d',$jy,$jm,$jd);
  }
  return _app_jdate_from_time($fallbackTime);
}


function _repair_jdate_value($value,$createdAt=null){
  $v=trim((string)$value);
  if($v!=='' && stripos($v,'nan')===false && stripos($v,'undefined')===false && preg_match('/^\d{4}[\/\-]\d{1,2}[\/\-]\d{1,2}$/',$v)) return str_replace('-','/',$v);
  return _app_jdate_from_time($createdAt ?: date('Y-m-d H:i:s'));
}
function _repair_jdate_rows(&$rows,$field){ foreach($rows as &$r){ $r[$field]=_repair_jdate_value($r[$field]??'', $r['created_at']??null); } unset($r); }
function issueTokens($uid, $dev, $dtype, $idleId=null) {
  $c = $GLOBALS['CONFIG'];
  $identity=['sub'=>$uid,'device_id'=>$dev,'dt'=>$dtype];
  if($dtype==='web'){
    // Only successful credential login creates a lease; renewal preserves it.
    $identity['web_idle']=$idleId??Jwt::webIdleStart((int)$uid,(string)$dev,$c['jwt_secret']);
    if(!$identity['web_idle'])Http::error('ایجاد نشست امن مرورگر ممکن نیست؛ دوباره تلاش کنید.',503);
  }
  return [
    'access'  => Jwt::sign($identity+['t'=>'a'], $c['jwt_secret'], $dtype === 'web' ? (int)($c['web_access_ttl'] ?? 8 * 3600) : $c['access_ttl']),
    'refresh' => Jwt::sign($identity+['t'=>'r'], $c['jwt_secret'], $c['refresh_ttl']),
  ];
}

// Browser refresh credentials never need to be readable from JavaScript.
function _web_refresh_cookie($refresh = '') {
  $value = is_string($refresh) ? $refresh : '';
  setcookie('__Host-khatyar_refresh', $value, [
    'expires' => $value !== '' ? time() + (int)$GLOBALS['CONFIG']['refresh_ttl'] : time() - 3600,
    'path' => '/', 'secure' => true, 'httponly' => true, 'samesite' => 'Strict',
  ]);
}
function _web_cookie_same_origin() {
  $origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
  $configured = (string)($GLOBALS['CONFIG']['public_url'] ?? '');
  $url = $configured !== '' ? $configured : 'https://app.yousefipour.ir';
  $parts = parse_url($url);
  $expected = is_array($parts) && isset($parts['scheme'], $parts['host'])
    ? $parts['scheme'].'://'.$parts['host'].(isset($parts['port'])?':'.$parts['port']:'') : '';
  // Cookie-authenticated POSTs must originate from the canonical panel origin.
  if ($origin === '' || $expected === '' || !in_array($origin, [$expected, 'https://admin.yousefipour.ir'], true)) Http::error('مبدأ درخواست نامعتبر است', 403);
}

// Only one verification image can be opened with this scoped, expiring URL token.
function _presence_image_token($user, $id, $kind, $ttl = 900) {
  return Jwt::sign([
    't' => 'presence-image', 'sub' => (int)$user['id'],
    'dt' => (string)($user['device_type'] ?? 'web'),
    'device_id' => (string)($user['device_id'] ?? ''),
    'web_idle' => $user['web_idle']??null,
    'image_id' => (int)$id, 'kind' => $kind,
  ], $GLOBALS['CONFIG']['jwt_secret'], $ttl);
}
function _presence_image_review_allowed($actor) {
  return is_array($actor) && (int)($actor['is_active']??0)===1
    && (int)($actor['level']??0)>=1 && (int)$actor['level']<=4;
}

// اعتبارسنجی مختصات جغرافیایی
function _ssv_require_inspection_core($b){
  if(!is_array($b)) Http::error('اطلاعات بازدید نامعتبر است.',422);
  $schoolId=(int)($b['school_id']??0);
  if($schoolId<=0) Http::error('انتخاب مدرسه الزامی است.',422);
  $school=Db::one("SELECT id,latitude,longitude FROM school_service_schools WHERE id=? AND is_active=1",[$schoolId]);
  if(!$school) Http::error('مدرسه انتخاب‌شده معتبر یا فعال نیست.',422);
  $dg=trim((string)($b['driver_gender']??''));
  if(!in_array($dg,['خانم','آقا'],true)) Http::error('جنسیت راننده الزامی است.',422);
  foreach(['passenger_front_count','passenger_rear_count'] as $k){
    if(!array_key_exists($k,$b) || trim((string)$b[$k])==='') Http::error('تعداد سرنشین جلو و عقب الزامی است.',422);
    $v=_digits_only($b[$k]); if($v==='' || !preg_match('/^\\d+$/',$v)) Http::error('تعداد سرنشین جلو و عقب باید عددی و صفر یا بیشتر باشد.',422);
  }
  if($school['latitude']===null || $school['longitude']===null) Http::error('موقعیت مکانی مدرسه ثبت نشده است؛ ابتدا موقعیت مدرسه را ثبت کنید.',422);
  $useSchool=!empty($b['use_school_location']);
  $loc=trim((string)($b['location_text']??''));
  if($useSchool){ return; }
  if($loc==='') Http::error('محل بازدید الزامی است.',422);
  if(!isset($b['latitude'],$b['longitude']) || !is_numeric($b['latitude']) || !is_numeric($b['longitude'])) Http::error('مختصات محل بازدید الزامی است.',422);
}

function validGeo($lat, $lng) {
  if ($lat === null && $lng === null) return [null, null];
  $lat = is_numeric($lat) ? (float)$lat : null;
  $lng = is_numeric($lng) ? (float)$lng : null;
  if ($lat === null || $lng === null || $lat < -90 || $lat > 90 || $lng < -180 || $lng > 180)
    Http::error('مختصات جغرافیایی نامعتبر است', 400);
  return [$lat, $lng];
}

function _digits_only($v){
  $v = strtr((string)$v, ['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']);
  return preg_replace('/\D+/', '', $v);
}

function _taxi12_plate_norm($value){
  $raw = trim(_app_en_digits((string)$value));
  $raw = str_replace(['ي','ك'], ['ی','ک'], $raw);
  if (preg_match('/(\d{2})\s*ت\s*(\d{3})/u', $raw, $m)) return $m[1].'ت'.$m[2].'-12';
  $d = _digits_only($raw);
  if (strlen($d) >= 7 && substr($d, -2) === '12') $d = substr($d, 0, 5);
  elseif (strlen($d) >= 7 && substr($d, 0, 2) === '12') $d = substr($d, 2, 5);
  elseif (strlen($d) >= 5) $d = substr($d, 0, 5);
  else return null;
  return substr($d,0,2).'ت'.substr($d,2,3).'-12';
}
function _fa_digits_str($s){
  return strtr((string)$s, ['0'=>'۰','1'=>'۱','2'=>'۲','3'=>'۳','4'=>'۴','5'=>'۵','6'=>'۶','7'=>'۷','8'=>'۸','9'=>'۹']);
}

function _db_table_exists_safe($table){
  static $cache=[]; $table=(string)$table;
  if($table==='') return false; if(array_key_exists($table,$cache)) return $cache[$table];
  try { $r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table]); return $cache[$table]=((int)($r['c']??0)>0); }
  catch(Throwable $e){ return $cache[$table]=false; }
}
function _db_col_exists_safe($table,$col){
  static $cache=[]; $key=$table.'.'.$col;
  if(array_key_exists($key,$cache)) return $cache[$key];
  if(!_db_table_exists_safe($table)) return $cache[$key]=false;
  try { $r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?",[$table,$col]); return $cache[$key]=((int)($r['c']??0)>0); }
  catch(Throwable $e){ return $cache[$key]=false; }
}
function _sql_col_or_null($table,$alias,$col,$as=null){
  $as=$as ?: $col;
  return _db_col_exists_safe($table,$col) ? "$alias.`$col` AS `$as`" : "NULL AS `$as`";
}
function _safe_line_join_sql($vehicleAlias='v'){
  $join=''; $selects=['NULL AS line_code','NULL AS line_origin','NULL AS line_destination'];
  if(_db_table_exists_safe('lines') && _db_col_exists_safe('vehicles','line_id')){
    $join=" LEFT JOIN `lines` l ON l.id={$vehicleAlias}.line_id";
    $code=_db_col_exists_safe('lines','code') ? 'l.`code`' : 'NULL';
    $origin=_db_col_exists_safe('lines','origin') ? 'l.`origin`' : 'NULL';
    $dest=_db_col_exists_safe('lines','destination') ? 'l.`destination`' : 'NULL';
    $lineText=_db_col_exists_safe('vehicles','line_text') ? "{$vehicleAlias}.`line_text`" : 'NULL';
    $selects=["COALESCE($code,$lineText) AS line_code", "$origin AS line_origin", "$dest AS line_destination"];
  } elseif(_db_col_exists_safe('vehicles','line_text')) {
    $selects=["{$vehicleAlias}.`line_text` AS line_code", 'NULL AS line_origin', 'NULL AS line_destination'];
  }
  return [$join, implode(',', $selects)];
}
function _driver_national_where_sql($alias='d'){
  $parts=[];
  if(_db_col_exists_safe('drivers','national_id')) $parts[]="REPLACE(REPLACE({$alias}.`national_id`,'-',''),' ','') IN (?,?)";
  if(_db_col_exists_safe('drivers','national_code')) $parts[]="REPLACE(REPLACE({$alias}.`national_code`,'-',''),' ','') IN (?,?)";
  return $parts ? '('.implode(' OR ',$parts).')' : '0=1';
}
function _driver_national_args($nid){
  $args=[]; $nidFa=_fa_digits_str($nid);
  if(_db_col_exists_safe('drivers','national_id')) array_push($args,$nid,$nidFa);
  if(_db_col_exists_safe('drivers','national_code')) array_push($args,$nid,$nidFa);
  return $args;
}
function _user_display_name_sql($alias='u',$as='user_name'){
  if(_db_col_exists_safe('users','full_name')) return "$alias.`full_name` AS `$as`";
  $first=_db_col_exists_safe('users','first_name') ? "$alias.`first_name`" : "''";
  $last=_db_col_exists_safe('users','last_name') ? "$alias.`last_name`" : "''";
  return "TRIM(CONCAT($first,' ',$last)) AS `$as`";
}

function _taxi12_plate_variants($plate){
  $n = _taxi12_plate_norm($plate); if (!$n) return [];
  $d = _digits_only($n); $a=substr($d,0,2); $c=substr($d,2,3); $r='12';
  $list = [
    "{$a}ت{$c}-{$r}", "{$a} ت {$c}-{$r}", "{$a} ت {$c} - {$r}", "{$a}ت{$c}{$r}", "{$a} ت {$c} {$r}",
    _fa_digits_str("{$a}ت{$c}-{$r}"), _fa_digits_str("{$a} ت {$c}-{$r}"), _fa_digits_str("{$a} ت {$c} - {$r}"), _fa_digits_str("{$a}ت{$c}{$r}"), _fa_digits_str("{$a} ت {$c} {$r}"),
  ];
  return array_values(array_unique(array_filter($list, fn($x)=>$x!=='')));
}
function _ensure_plate_scan_samples(){
  try { Db::run("CREATE TABLE IF NOT EXISTS plate_scan_samples (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    vehicle_id INT NULL,
    original_image_path VARCHAR(255) NULL,
    crop_image_path VARCHAR(255) NULL,
    detected_plate VARCHAR(30) NULL,
    corrected_plate VARCHAR(30) NOT NULL,
    detected_digits_2 VARCHAR(2) NULL,
    detected_digits_3 VARCHAR(3) NULL,
    corrected_digits_2 VARCHAR(2) NULL,
    corrected_digits_3 VARCHAR(3) NULL,
    fixed_letter VARCHAR(5) NOT NULL DEFAULT 'ت',
    region_code VARCHAR(5) NOT NULL DEFAULT '12',
    confidence DECIMAL(5,2) NULL,
    ocr_source VARCHAR(80) NULL,
    raw_text TEXT NULL,
    status ENUM('verified','pending','rejected') NOT NULL DEFAULT 'verified',
    review_note TEXT NULL,
    reviewed_by INT NULL,
    reviewed_at DATETIME NULL,
    exported_at DATETIME NULL,
    client_time DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pss_plate(corrected_plate),
    INDEX idx_pss_user_time(user_id,created_at),
    INDEX idx_pss_vehicle(vehicle_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"); } catch (Throwable $e) {}

}

/* Phase 7.10 — آموزش واقعی OCR پلاک تاکسی ۱۲/ت */
function _ensure_plate_training(){
  _ensure_plate_scan_samples();
  // ساختار جدول نمونه‌های پلاک باید روی دیتابیس‌های قدیمی هم کامل شود.
  // اگر جدول از نسخه‌های قبلی ناقص ساخته شده باشد، endpoint مدیریت نمونه‌ها نباید 500 بدهد.
  $neededCols = [
    'user_id' => "INT NULL",
    'vehicle_id' => "INT NULL",
    'original_image_path' => "VARCHAR(255) NULL",
    'crop_image_path' => "VARCHAR(255) NULL",
    'detected_plate' => "VARCHAR(30) NULL",
    'corrected_plate' => "VARCHAR(30) NULL",
    'detected_digits_2' => "VARCHAR(2) NULL",
    'detected_digits_3' => "VARCHAR(3) NULL",
    'corrected_digits_2' => "VARCHAR(2) NULL",
    'corrected_digits_3' => "VARCHAR(3) NULL",
    'fixed_letter' => "VARCHAR(5) NOT NULL DEFAULT 'ت'",
    'region_code' => "VARCHAR(5) NOT NULL DEFAULT '12'",
    'confidence' => "DECIMAL(5,2) NULL",
    'ocr_source' => "VARCHAR(80) NULL",
    'raw_text' => "TEXT NULL",
    'status' => "VARCHAR(20) NOT NULL DEFAULT 'pending'",
    'review_note' => "TEXT NULL",
    'reviewed_by' => "INT NULL",
    'reviewed_at' => "DATETIME NULL",
    'exported_at' => "DATETIME NULL",
    'client_time' => "DATETIME NULL",
    'created_at' => "DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP"
  ];
  foreach($neededCols as $col=>$def){
    try{ if(!_db_col_exists_safe('plate_scan_samples',$col)) Db::run("ALTER TABLE plate_scan_samples ADD COLUMN `$col` $def"); }catch(Throwable $e){}
  }
  $indexes = [
    'idx_pss_plate' => "corrected_plate",
    'idx_pss_user_time' => "user_id,created_at",
    'idx_pss_vehicle' => "vehicle_id",
    'idx_pss_status_time' => "status,created_at",
    'idx_pss_reviewed' => "reviewed_by,reviewed_at"
  ];
  foreach($indexes as $idx=>$cols){
    try{
      $r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='plate_scan_samples' AND INDEX_NAME=?",[$idx]);
      if((int)($r['c']??0)===0) Db::run("CREATE INDEX `$idx` ON plate_scan_samples ($cols)");
    }catch(Throwable $e){}
  }
}
function _plate_model_status_payload(){
  _ensure_plate_training();
  $counts = [];
  try {
    $counts = Db::one("SELECT COUNT(*) total,
      SUM(CASE WHEN status='verified' THEN 1 ELSE 0 END) verified,
      SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) pending,
      SUM(CASE WHEN status='rejected' THEN 1 ELSE 0 END) rejected,
      SUM(CASE WHEN crop_image_path IS NOT NULL AND crop_image_path<>'' THEN 1 ELSE 0 END) with_crop
      FROM plate_scan_samples") ?: [];
  } catch(Throwable $e) { $counts = ['total'=>0,'verified'=>0,'pending'=>0,'rejected'=>0,'with_crop'=>0]; }
  return [
    'site_version'=>SITE_VERSION,'app_version'=>APP_VERSION,
    'samples'=>[
      'total'=>(int)($counts['total']??0),'verified'=>(int)($counts['verified']??0),'pending'=>(int)($counts['pending']??0),'rejected'=>(int)($counts['rejected']??0),'with_crop'=>(int)($counts['with_crop']??0)
    ],
    // آموزش/پیش‌بینی مبتنی بر Python از سامانه حذف شده است؛ تشخیص پلاک به‌طور
    // کامل روی گوشی (ML Kit) انجام می‌شود و این نمونه‌ها صرفاً برای بازبینی و
    // آرشیو نگهداری می‌شوند.
    'training_available'=>false
  ];
}
function _vehicle_candidates_by_taxi12_plate($plate,$limit=5){
  if(!_db_table_exists_safe('vehicles') || !_db_col_exists_safe('vehicles','plate')) return [];
  $n = _taxi12_plate_norm($plate); if(!$n) return [];
  $limit=max(1,min(20,(int)$limit));
  [$join,$lineSelect]=_safe_line_join_sql('v');
  $rows=[]; $vars=_taxi12_plate_variants($n);
  try{
    if($vars){
      $in=implode(',', array_fill(0,count($vars),'?'));
      $rows = Db::all("SELECT v.*, $lineSelect FROM vehicles v $join WHERE v.plate IN ($in) LIMIT $limit", $vars);
    }
  }catch(Throwable $e){ $rows=[]; }
  $d = _digits_only($n); if(strlen($d)<5) return $rows;
  $a=substr($d,0,2); $c=substr($d,2,3); $aFa=_fa_digits_str($a); $cFa=_fa_digits_str($c);
  if(count($rows)<$limit){
    try{
      $more = Db::all("SELECT v.*, $lineSelect FROM vehicles v $join
        WHERE ((v.plate LIKE ? AND v.plate LIKE ?) OR (v.plate LIKE ? AND v.plate LIKE ?))
        ORDER BY v.id DESC LIMIT $limit", ['%'.$a.'%','%'.$c.'%','%'.$aFa.'%','%'.$cFa.'%']);
      $ids=array_column($rows,'id'); foreach($more as $r){ if(!in_array($r['id']??null,$ids,true)){ $rows[]=$r; $ids[]=$r['id']??null; if(count($rows)>=$limit) break; } }
    }catch(Throwable $e){}
  }
  return $rows;
}
function _vehicle_by_taxi12_plate($plate){
  if(!_db_table_exists_safe('vehicles') || !_db_col_exists_safe('vehicles','plate')) return null;
  $vars = _taxi12_plate_variants($plate); if (!$vars) return null;
  [$join,$lineSelect]=_safe_line_join_sql('v');
  try{
    $in = implode(',', array_fill(0, count($vars), '?'));
    $v = Db::one("SELECT v.*, $lineSelect FROM vehicles v $join WHERE v.plate IN ($in) LIMIT 1", $vars);
    if ($v) return $v;
  }catch(Throwable $e){}
  $n = _taxi12_plate_norm($plate); if (!$n) return null;
  $d = _digits_only($n); if(strlen($d)<5) return null;
  $a=substr($d,0,2); $c=substr($d,2,3); $aFa=_fa_digits_str($a); $cFa=_fa_digits_str($c);
  try{
    $candidates=Db::all("SELECT v.*, $lineSelect FROM vehicles v $join
      WHERE ((v.plate LIKE ? AND v.plate LIKE ?) OR (v.plate LIKE ? AND v.plate LIKE ?))
      ORDER BY v.id DESC LIMIT 100", ['%'.$a.'%','%'.$c.'%','%'.$aFa.'%','%'.$cFa.'%']);
    foreach($candidates as $candidate)if(_taxi12_plate_norm($candidate['plate']??'')===$n)return $candidate;
    return null;
  }catch(Throwable $e){ throw $e; }
}


function _temp_driver_log($action,$tempId,$driverId,$lineId,$userId,$meta=[]){
  _ensure_temp_line_drivers();
  try { Db::run("INSERT INTO temp_line_driver_history(action,temp_line_driver_id,driver_id,line_id,user_id,meta) VALUES(?,?,?,?,?,?)", [$action,$tempId,$driverId,$lineId,$userId,json_encode($meta,JSON_UNESCAPED_UNICODE)]); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
}
function _attendance_reject_log($userId,$lineId,$method,$lat,$lng,$accuracy,$reason,$extra=[]){
  try { Db::run("INSERT INTO attendance_reject_logs(user_id,line_id,method,lat,lng,accuracy_m,reason,meta) VALUES(?,?,?,?,?,?,?,?)", [$userId,$lineId?:null,$method,$lat,$lng,$accuracy,$reason,json_encode($extra,JSON_UNESCAPED_UNICODE)]); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
}

/* ---------------- احراز هویت ---------------- */
// نکته دربارهٔ مسیر دوم (/api/session/start):
// روی برخی هاست‌ها/فایروال‌های امنیتی (WAF)، مسیرهایی که کلمهٔ «login» را در خود دارند
// به‌طور پیش‌فرض و برای جلوگیری از حملات brute-force مسدود می‌شوند و یک صفحهٔ خطای ۴۰۳
// (HTML، نه JSON) برمی‌گردانند؛ همین باعث خطای «پاسخ سرور JSON نیست» در اپ می‌شود، هرچند
// خودِ کد PHP کاملاً سالم است. مسیر دوم بدون کلمات حساس (login/auth) این مشکل را دور
// می‌زند. مسیر اول برای سازگاری با نسخه‌های قدیمی‌تر اپ که هنوز نصب هستند نگه داشته شده.
function _login_method($deviceType) {
  $key = $deviceType === 'android' ? 'app_login_method' : 'web_login_method';
  $fallback = $deviceType === 'android' ? 'password' : 'sms_otp';
  // A broken or partially migrated settings table must not turn the entire
  // login screen into HTTP 500. Invalid *explicit* settings remain an error.
  try { $method = _req_setting($key, $fallback); }
  catch (Throwable $error) {
    error_log('login_method_settings_unavailable key='.$key.' class='.get_class($error));
    // Fail closed: guessing password would bypass an administrator's OTP-only policy.
    Http::error('تنظیمات ورود موقتاً از سرور دریافت نمی‌شود؛ لطفاً دوباره تلاش کنید.', 503);
  }
  if ($method === null || $method === '') $method = $fallback;
  if (!in_array($method, ['password', 'sms_otp', 'bale_otp'], true)) Http::error('روش ورود تنظیم‌شده معتبر نیست؛ با مدیر سامانه تماس بگیرید.', 503);
  return $method;
}
// Verified from the signed Myket APK build (run 41664455563, job 126015940947).
// This public SMS Retriever identifier depends on the signing certificate and package name.
// Administrators may override it after changing the release signing certificate.
const KHATYAR_MYKET_SMS_APP_HASH = 'ccku0ertOIb';
function _android_sms_hash() {
  // The app hash enables automatic SMS retrieval only; it is not an authentication policy.
  // If its optional setting cannot be read, use SMS User Consent rather than fail login bootstrap.
  try { $hash = trim((string)_req_setting('android_sms_app_hash', KHATYAR_MYKET_SMS_APP_HASH)); }
  catch (Throwable $error) {
    error_log('android_sms_hash_settings_unavailable class='.get_class($error));
    return '';
  }
  return preg_match('~^[A-Za-z0-9+/]{11}$~D', $hash) ? $hash : '';
}
route('GET', '/api/session/app-login-config', fn()=>['method'=>_login_method('android'), 'sms_auto_mode'=>_android_sms_hash() !== '' ? 'retriever' : 'consent'], true);
route('GET', '/api/session/web-login-config', fn()=>['method'=>_login_method('web')], true);

// The fourth argument is internal only: the router never obtains it from a request.
$loginHandler = function ($p, $b, $unused = null, $verifiedOtpUserId = null) {
  // نکتهٔ حیاتی: چون بدنهٔ ورود اکنون به‌جای JSON با فرم urlencoded ارسال می‌شود (برای دورزدن
  // مسدودسازی WAF)، همهٔ مقادیر رشته‌ای هستند — یعنی JS مقدار boolean مثل false را به رشتهٔ
  // غیرخالیِ "false" تبدیل می‌کند که در PHP با !empty() به‌اشتباه «true» شمرده می‌شود. بدون
  // این نرمال‌سازی، بررسی‌های امنیتی زیر (VPN/حالت توسعه‌دهنده/GPS) حتی وقتی همه‌چیز سالم
  // است هم به‌اشتباه ورود را مسدود می‌کردند. تابع کمکی زیر رشته‌های "false"/"0"/"" را false
  // و بقیه را طبق قانون معمول PHP در نظر می‌گیرد؛ مقادیر boolean واقعی (حالت JSON) دست‌نخورده می‌مانند.
  $strBool = function ($v) {
    if (is_bool($v)) return $v;
    if ($v === null) return false;
    $s = strtolower(trim((string)$v));
    return !in_array($s, ['', '0', 'false', 'null', 'undefined'], true);
  };
  foreach (['vpn_on', 'dev_options_on', 'mock_location', 'gps_on'] as $__bk) {
    if (array_key_exists($__bk, $b)) $b[$__bk] = $strBool($b[$__bk]);
  }
  $username = trim($b['username'] ?? ''); $password = $b['password'] ?? '';
  $dev = $b['device_id'] ?? ''; if (strlen($dev) < 6) Http::error('ورودی نامعتبر', 400);
  $dtype = (($b['device_type'] ?? 'web') === 'android') ? 'android' : 'web';
  $method = _login_method($dtype);
  if ($verifiedOtpUserId === null && $method !== 'password') Http::error('ورود با رمز عبور فعال نیست؛ از روش ورود تنظیم‌شده استفاده کنید.', 403);
  if ($verifiedOtpUserId !== null && $method === 'password') Http::error('ورود با کد یک‌بارمصرف فعال نیست.', 403);
  // محدودیت ورود بر اساس IP با جدول ایندکس‌دار؛ از JSON_EXTRACT روی activity_logs در مسیر ورود استفاده نمی‌شود
  // تا جست‌وجوی نام‌کاربری در دیتابیس باعث کندی/هنگ شدن ورود نشود.
  $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '';
  if ($ip) $ip = trim(explode(',', $ip)[0]);
  if ($ip !== '') {
    try {
      $ipFails = (int)(Db::one("SELECT COUNT(*) n FROM login_ip_attempts WHERE ip=? AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)", [$ip])['n'] ?? 0);
      if ($ipFails >= 20) Http::error('تعداد تلاش‌های ورود از این آدرس بیش از حد مجاز است. ۱۵ دقیقه بعد دوباره تلاش کنید.', 429);
    } catch (\Throwable $e) {
      // نبودن جدول قدیمیِ محدودیت IP نباید ورود را از کار بیندازد.
    }
  }

  // ابتدا کاربر را احراز هویت می‌کنیم؛ سپس معافیت امنیتی همان رکورد قطعی اعمال می‌شود.
  // این ترتیب از نادیده‌گرفته‌شدن معافیت به‌علت جست‌وجوی مقدماتی نام کاربری جلوگیری می‌کند.
  // Fast path first: exact username lookup can use the normal username index.
  // Only legacy rows containing incidental whitespace fall back to TRIM().
  try { $u = Db::one("SELECT u.*, r.title AS role_title, r.level, r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE u.username=? LIMIT 1", [$username]); } catch (Throwable $e) { error_log("login role lookup failed: ".$e->getMessage()); $u = Db::one("SELECT u.* FROM users u WHERE u.username=? LIMIT 1", [$username]); if($u){$u["role_title"]="";$u["level"]=0;$u["is_admin"]=0;} }
  if (!$u) {
    try { $u = Db::one("SELECT u.*, r.title AS role_title, r.level, r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE TRIM(u.username)=? LIMIT 1", [$username]); } catch (Throwable $e) { error_log("login trimmed role lookup failed: ".$e->getMessage()); $u = Db::one("SELECT u.* FROM users u WHERE TRIM(u.username)=? LIMIT 1", [$username]); if($u){$u["role_title"]="";$u["level"]=0;$u["is_admin"]=0;} }
  }
  if (!$u || !$u['is_active'] || ($verifiedOtpUserId === null ? !password_verify($password, $u['password_hash']) : (int)$u['id'] !== (int)$verifiedOtpUserId)) {
    Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'login_failed', ?)", [$u['id'] ?? null, json_encode(['username'=>$username], JSON_UNESCAPED_UNICODE)]);
    if (!empty($ip)) { try { Db::run("INSERT INTO login_ip_attempts(ip) VALUES(?)", [$ip]); } catch (\Throwable $e) {} }
    Http::error('نام کاربری یا رمز عبور اشتباه است', 401);
  }
  // قوانین امنیتی ورود؛ کاربر معاف از VPN، حالت توسعه‌دهنده، موقعیت جعلی و الزام GPS مستثنا است.
  $securityExempt = ((int)($u['security_exempt'] ?? 0) === 1);
  if ($dtype === 'android' && !$securityExempt) {
    $secCfg = function($k,$d=true){ try { $r = Db::one("SELECT value FROM app_settings WHERE `key`=?", [$k]); return $r ? json_decode($r['value'], true) : $d; } catch (Throwable $e) { error_log('login settings fallback: '.$e->getMessage()); return $d; } };
    $block_vpn = $secCfg('block_vpn', true);
    $block_dev = $secCfg('block_dev_options', true);
    $block_mock = $secCfg('block_mock_location', true);
    $require_gps = $secCfg('require_gps', true);
    $reason = null;
    if ($block_vpn && !empty($b['vpn_on'])) $reason = 'VPN روشن است';
    elseif ($block_dev && !empty($b['dev_options_on'])) $reason = 'حالت توسعه‌دهنده فعال است';
    elseif ($block_mock && !empty($b['mock_location'])) $reason = 'موقعیت جعلی (Mock Location) فعال است';
    elseif ($require_gps && array_key_exists('gps_on',$b) && $b['gps_on'] === false) $reason = 'GPS خاموش است';
    if ($reason !== null) {
      $securityMeta = $b;
      unset($securityMeta['password'], $securityMeta['code']);
      $securityMeta['username'] = $username;
      $securityMeta['reason'] = $reason;
      Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'login_blocked_security', ?)", [$u['id'], json_encode($securityMeta, JSON_UNESCAPED_UNICODE)]);
      Http::error("ورود مجاز نیست: $reason", 403);
    }
  }
  if (empty($u['is_admin'])) {
    $mcfg = _maintenance_status();
    if (!empty($mcfg['enabled'])) Http::error($mcfg['message'] ?: 'نرم‌افزار موقتاً برای تعمیرات غیرفعال است.', 503);
  }
  // در صورت فعال بودن تنظیم «الزام تکمیل اطلاعات هویتی برای ورود»، کاربرانی که فیلدهای سفارشیِ الزامی
  // را کامل نکرده یا هنوز امضای خود را در برنامه ثبت نکرده‌اند، اجازهٔ ورود نخواهند داشت.
  if (empty($u['is_admin']) && _req_setting('require_complete_profile_login', false)) {
    $missing = [];
    $reqFields = Db::all("SELECT id,label FROM custom_fields WHERE is_active=1 AND required=1 ORDER BY sort_order,id");
    if ($reqFields) {
      $vals = Db::all("SELECT field_id,value FROM custom_field_values WHERE user_id=?", [$u['id']]);
      $vmap = []; foreach ($vals as $vv) $vmap[$vv['field_id']] = $vv['value'];
      foreach ($reqFields as $rf) {
        if (!isset($vmap[$rf['id']]) || trim((string)$vmap[$rf['id']]) === '') $missing[] = $rf['label'];
      }
    }
    if (empty($u['signature_data'])) $missing[] = 'امضای پرسنلی';
    if ($missing) {
      Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'login_blocked_incomplete_profile', ?)", [$u['id'], json_encode(['missing'=>$missing], JSON_UNESCAPED_UNICODE)]);
      Http::error('اطلاعات هویتی شما تکمیل نشده و امکان ورود وجود ندارد. موارد ناقص: '.implode('، ', $missing).'. برای تکمیل، به مدیر سامانه مراجعه کنید.', 403);
    }
  }
  if ($dtype === 'android' && !$u['allow_android']) Http::error('ورود با اپ اندروید برای این حساب مجاز نیست', 403);
  if ($dtype === 'web' && !$u['allow_web']) Http::error('ورود با وب‌اپلیکیشن برای این حساب مجاز نیست', 403);
  $sess = Db::one("SELECT device_id, revoked_at FROM user_sessions WHERE user_id=? AND device_type=?", [$u['id'], $dtype]);
  // A user may have only one active Android device, including administrator roles.
  // Browser sessions retain their existing independent behavior.
  $unlimited = $dtype === 'web' && in_array($u['role_title']??'', ['مدیر کل','رییس اداره بازرسی','نیروی اداری ارشد'], true);
  if (!$sess || $sess['revoked_at'] || $unlimited) {
    Db::run("INSERT INTO user_sessions(user_id,device_type,device_id,device_model) VALUES(?,?,?,?)
             ON DUPLICATE KEY UPDATE device_id=VALUES(device_id),device_model=VALUES(device_model),revoked_at=NULL,created_at=NOW()",
            [$u['id'], $dtype, $dev, $b['device_model'] ?? null]);
  } elseif ($sess['device_id'] !== $dev) {
    // وب یک کلاینت مرورگری است؛ پس از احراز هویت موفق، ورود از مرورگر جدید باید نشست وب قبلی را جابه‌جا کند.
    if ($dtype === 'web') {
      Db::run("UPDATE user_sessions SET device_id=?, device_model=?, revoked_at=NULL, created_at=NOW() WHERE user_id=? AND device_type=?", [$dev, $b['device_model'] ?? null, $u['id'], $dtype]);
    } else {
      Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'device_mismatch', ?)", [$u['id'], json_encode(['tried'=>$dev,'type'=>$dtype])]);
      Http::error('این حساب روی یک گوشی اندروید دیگر فعال است. برای تعویض، مدیر باید آن دستگاه را حذف کند.', 409);
    }
  }
  // اگر رمز هنوز پیش‌فرض (۱۲۳۴۶۶) باشد، کاربر باید رمز و ایمیل را تغییر دهد
  $mustChange = (bool)($u['must_change_pw'] ?? 0) || ($password === '123456');
  $t = issueTokens($u['id'], $dev, $dtype);
  if ($dtype === 'web') _web_refresh_cookie($t['refresh']);
  // New browser clients opt in to cookie-only refresh; legacy clients keep
  // receiving the old field during a rolling deployment.
  if ($dtype === 'web' && ($_SERVER['HTTP_X_KHATYAR_COOKIE_SESSION'] ?? '') === '1') unset($t['refresh']);
  try { Db::run("INSERT INTO activity_logs(user_id,event) VALUES(?, ?)", [$u['id'], $verifiedOtpUserId === null ? 'login' : 'login_otp']); } catch (Throwable $e) { error_log('login activity log suppressed: '.$e->getMessage()); }
  return array_merge($t, ['user'=>[
    'id'=>(int)$u['id'],'username'=>$u['username'],'name'=>trim((string)($u['first_name']??'').' '.(string)($u['last_name']??'')),
    'role'=>$u['role_title'],'role_id'=>(int)$u['role_id'],'level'=>(int)$u['level'],'is_admin'=>(bool)$u['is_admin'],'must_change_pw'=>$mustChange,
    'email'=>$u['email']??null,'photo'=>_user_photo_url($u['photo_path'] ?? null, $u['photo'] ?? null),'security_exempt'=>$securityExempt,
    'rank_stars'=>isset($u['rank_stars']) && $u['rank_stars']!==null ? (int)$u['rank_stars'] : null,
    'can_send_sms'=>(bool)$u['is_admin'] || (bool)($u['can_send_sms'] ?? 0),
  ]]);
};
route('POST', '/api/auth/login', $loginHandler, true);
route('POST', '/api/session/start', $loginHandler, true);

$refreshHandler = function ($p, $b) {
  $providedRefresh = $b['refresh'] ?? '';
  $fromCookie = !is_string($providedRefresh) || $providedRefresh === '';
  if ($fromCookie) {
    _web_cookie_same_origin();
    $providedRefresh = (string)($_COOKIE['__Host-khatyar_refresh'] ?? '');
  }
  // Only this route may authenticate a signed, expired Android refresh token.
  // Its continued validity is controlled by user_sessions; admin revocation
  // and device mismatch take precedence over any JWT lifetime.
  $payload = Jwt::verify($providedRefresh, $GLOBALS['CONFIG']['jwt_secret'], true);
  if (!$payload || ($payload['t'] ?? '') !== 'r') Http::error('توکن تمدید نامعتبر است', 401);
  $dt = $payload['dt'] ?? 'web';
  $deviceId = (string)($payload['device_id'] ?? '');
  if (!in_array($dt, ['web','android'], true) || $deviceId === '') Http::error('نشست نامعتبر است', 401);
  $user = Db::one("SELECT id,is_active,allow_web,allow_android FROM users WHERE id=? LIMIT 1", [(int)$payload['sub']]);
  if (!$user || !(int)$user['is_active'] || !(int)$user['allow_'.$dt]) Http::error('نشست نامعتبر است', 401);
  // A refresh token may renew only the exact, non-revoked device session.
  $s = Db::one("SELECT device_id,revoked_at FROM user_sessions WHERE user_id=? AND device_type=? AND device_id=? LIMIT 1", [(int)$user['id'], $dt, $deviceId]);
  if (!$s || $s['revoked_at']) Http::error('نشست نامعتبر است', 401);
  $issued = issueTokens((int)$user['id'], $deviceId, $dt, $payload['web_idle']??null);
  if ($dt === 'web') _web_refresh_cookie($issued['refresh']);
  if ($dt === 'web' && ($fromCookie || ($_SERVER['HTTP_X_KHATYAR_COOKIE_SESSION'] ?? '') === '1')) unset($issued['refresh']);
  return $issued;
};
route('POST', '/api/auth/refresh', $refreshHandler, true);
// همان مسیر بدون کلمهٔ حساس «auth» — برای دورزدن مسدودسازی احتمالی WAF (نگاه کنید به توضیح بالای لاگین)
route('POST', '/api/session/renew', $refreshHandler, true);
route('POST', '/api/session/web-signout', function () {
  _web_cookie_same_origin();
  $bearer = Http::bearer();
  $payload = $bearer ? Jwt::verify($bearer, $GLOBALS['CONFIG']['jwt_secret']) : null;
  if (is_array($payload) && ($payload['t'] ?? '') === 'a' && ($payload['dt'] ?? '') === 'web') {
    $uid = (int)($payload['sub'] ?? 0);
    $device = (string)($payload['device_id'] ?? '');
    if ($uid > 0 && $device !== '') {
      Jwt::webIdleEnd($payload,$GLOBALS['CONFIG']['jwt_secret']);
      try { Db::run("UPDATE user_sessions SET revoked_at=NOW() WHERE user_id=? AND device_type='web' AND device_id=?", [$uid, $device]); }
      catch (Throwable $e) { error_log('web session revoke failed: '.$e->getMessage()); }
    }
  }
  _web_refresh_cookie('');
  return ['ok'=>true];
}, true);

/* ================= ورود با کد یک‌بارمصرف پیامکی (OTP) ================= */
// OTP schema is provisioned by the deployment migration.
// Avoid runtime DDL and metadata locks at peak login time.
function _otp_tables() { return; }
// Platform is selected by the route, never by the request body.
function _login_otp_request($b, $dtype) {
  $username = trim((string)($b['username'] ?? ''));
  if ($username === '') Http::error('نام کاربری را وارد کنید', 400);
  $method = _login_method($dtype);
  if ($method === 'password') Http::error('ورود با کد یک‌بارمصرف فعال نیست.', 403);
  $u = Db::one("SELECT id,is_active,phone,allow_android,allow_web FROM users WHERE username=? LIMIT 1", [$username]);
  $channel = $method === 'bale_otp' ? 'bale' : 'sms';
  if (!$u || !$u['is_active'] || empty($u['allow_'.$dtype])) return ['ok'=>true,'channel'=>$channel];
  $mobile = preg_replace('/\D/', '', trim((string)($u['phone'] ?? '')));
  if ($channel === 'sms' && strlen($mobile) < 10) Http::error('برای این کاربر شماره همراه معتبر ثبت نشده است.', 400);
  if ($mobile !== '' && strpos($mobile, '0') !== 0) $mobile = '0'.ltrim($mobile, '0');
  $chat = $channel === 'bale' ? BaleBot::findChatForUser((int)$u['id']) : null;
  if ($channel === 'bale' && (!BaleBot::isEnabled() || !$chat)) Http::error('اتصال حساب به ربات بله فعال نیست؛ با مدیر سامانه تماس بگیرید.', 400);
  $recent = Db::one("SELECT id FROM login_otp WHERE user_id=? AND created_at > DATE_SUB(NOW(), INTERVAL 60 SECOND)", [$u['id']]);
  if ($recent) Http::error('لطفاً ۶۰ ثانیه صبر کنید و دوباره تلاش کنید.', 429);
  $hourly = (int)(Db::one("SELECT COUNT(*) n FROM login_otp WHERE user_id=? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)", [$u['id']])['n'] ?? 0);
  if ($hourly >= 5) Http::error('تعداد درخواست‌های کد در این ساعت بیش از حد مجاز است.', 429);
  $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
  // Bind challenges to both platform and configured channel without changing schema.
  // New Android clients bind each challenge to the device that requested it.
  // Keep older Android and web clients compatible with the existing hash format.
  $deviceBinding = _otp_device_binding($b, $dtype);
  $hash = hash('sha256', $dtype.':'.$method.$deviceBinding.':'.$code);
  Db::run("INSERT INTO login_otp(user_id,mobile,code_hash,expires_at) VALUES(?,?,?,DATE_ADD(NOW(), INTERVAL 3 MINUTE))", [$u['id'], $mobile, $hash]);
  $text = "کد ورود خطیار: {$code}\nاین کد تا ۳ دقیقه معتبر است.";
  $appHash = '';
  if ($channel === 'bale') $r = BaleBot::sendMessage($chat, $text);
  else {
    $appHash = $dtype === 'android' ? _android_sms_hash() : '';
    if ($appHash) $text .= "\n\n".$appHash;
    $r = Sms::send([$mobile], $text, 'login_otp', null);
  }
  if (empty($r['ok'])) Http::error('ارسال کد ورود ناموفق بود؛ دوباره تلاش کنید.', 502);
  return ['ok'=>true,'channel'=>$channel, 'sms_auto_mode'=>$dtype === 'android' && $appHash !== '' ? 'retriever' : 'consent'];
}
function _otp_device_binding($body, $dtype) {
  $id = trim((string)($body['device_id'] ?? ''));
  return $dtype === 'android' && strlen($id) >= 6 && strlen($id) <= 128 ? ':device:'.$id : '';
}
function _login_otp_verify($b, $dtype, $loginHandler) {
  $method = _login_method($dtype);
  if ($method === 'password') Http::error('ورود با کد یک‌بارمصرف فعال نیست.', 403);
  $username = trim((string)($b['username'] ?? ''));
  $code = _app_en_digits(trim((string)($b['code'] ?? '')));
  if ($username === '' || !preg_match('/^[0-9]{6}$/D', $code) || strlen((string)($b['device_id'] ?? '')) < 6) Http::error('ورودی نامعتبر', 400);
  $u = Db::one("SELECT id,is_active FROM users WHERE username=? LIMIT 1", [$username]);
  if (!$u || !$u['is_active']) Http::error('کد واردشده صحیح یا منقضی شده است.', 401);
  $row = Db::one("SELECT * FROM login_otp WHERE user_id=? AND consumed_at IS NULL ORDER BY id DESC LIMIT 1", [$u['id']]);
  if (!$row || strtotime($row['expires_at']) <= time()) Http::error('کد واردشده صحیح یا منقضی شده است.', 401);
  // Reserve each attempt atomically, including concurrent incorrect submissions.
  $attempt = Db::run("UPDATE login_otp SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5 AND expires_at>NOW()", [$row['id']]);
  if ($attempt->rowCount() !== 1) Http::error('کد منقضی شده یا تعداد تلاش‌های مجاز تمام شده است.', 429);
  $deviceBinding = _otp_device_binding($b, $dtype);
  $boundHash = hash('sha256', $dtype.':'.$method.$deviceBinding.':'.$code);
  $legacyHash = hash('sha256', $dtype.':'.$method.':'.$code);
  if (!hash_equals($row['code_hash'], $boundHash) && !hash_equals($row['code_hash'], $legacyHash)) Http::error('کد واردشده نادرست است', 401);
  $consume = Db::run("UPDATE login_otp SET consumed_at=NOW() WHERE id=? AND consumed_at IS NULL AND expires_at>NOW()", [$row['id']]);
  if ($consume->rowCount() !== 1) Http::error('این کد قبلاً استفاده شده یا منقضی شده است.', 401);
  $b['device_type'] = $dtype;
  unset($b['password']);
  return $loginHandler([], $b, null, (int)$u['id']);
}
route('POST', '/api/session/otp-request', fn($p,$b)=>_login_otp_request($b,'web'), true);
route('POST', '/api/session/otp-verify', fn($p,$b)=>_login_otp_verify($b,'web',$loginHandler), true);
route('POST', '/api/session/app-login-request', fn($p,$b)=>_login_otp_request($b,'android'), true);
route('POST', '/api/session/app-login-verify', fn($p,$b)=>_login_otp_verify($b,'android',$loginHandler), true);

route('POST', '/api/auth/logout', function($p, $b, $u) {
  // بررسی اجازهٔ خروج و محدودیت ماهانه
  $allow = _req_setting('allow_logout', true) !== false;
  if (!$allow) Http::error('خروج از حساب کاربری توسط مدیر سامانه غیرفعال شده است.', 403);
  $limit = (int)_req_setting('logout_monthly_limit', 0);
  if ($limit > 0) {
    $used = (int)(Db::one("SELECT COUNT(*) n FROM activity_logs WHERE user_id=? AND event='logout' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [$u['id']])['n'] ?? 0);
    if ($used >= $limit) Http::error("شما در ۳۰ روز اخیر {$used} بار خارج شده‌اید و به سقف مجاز ({$limit} بار) رسیده‌اید.", 403);
  }
  $dt = $u['device_type'] ?? 'web';
  Db::run("UPDATE user_sessions SET revoked_at=NOW() WHERE user_id=? AND device_type=?", [$u['id'], $dt]);
  Db::run("INSERT INTO activity_logs(user_id,event) VALUES(?, 'logout')", [$u['id']]);
  return ['ok'=>true];
});

// ثبت «فراموشی خروج/ورود» — وقتی کاربر فراموش کرده ثبت تردد بزند، با محدودیت ماهانه
route('POST', '/api/me/forget-checkin', function($p,$b,$u){
  $limit = (int)_req_setting('forget_checkin_monthly_limit', 0);
  $used = (int)(Db::one("SELECT COUNT(*) n FROM activity_logs WHERE user_id=? AND event='forget_checkin' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [$u['id']])['n'] ?? 0);
  if ($limit > 0 && $used >= $limit) {
    Http::error("شما در ۳۰ روز اخیر {$used} بار از فراموشی ثبت تردد استفاده کرده‌اید و به سقف مجاز ({$limit} بار) رسیده‌اید.", 403);
  }
  // ثبت رویداد فراموشی
  $note = trim($b['note'] ?? '');
  Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'forget_checkin', ?)", [$u['id'], $note ? json_encode(['note'=>$note], JSON_UNESCAPED_UNICODE) : null]);
  // This notice has no driver/session identity. Only the scoped checkout
  // handlers can close an attendance record.
  $remaining = $limit > 0 ? max(0, $limit - $used - 1) : null;
  return ['ok'=>true, 'remaining'=>$remaining];
});

// وضعیت فراموشی ثبت تردد (چند بار باقی مانده)
route('GET', '/api/me/forget-status', function($p,$b,$u){
  $limit = (int)_req_setting('forget_checkin_monthly_limit', 0);
  $used = (int)(Db::one("SELECT COUNT(*) n FROM activity_logs WHERE user_id=? AND event='forget_checkin' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [$u['id']])['n'] ?? 0);
  return ['limit'=>$limit, 'used'=>$used, 'remaining'=>$limit > 0 ? max(0, $limit - $used) : null];
});

// وضعیت خروج کاربر: آیا مجاز است + چند بار در ۳۰ روز اخیر باقی مانده
route('GET', '/api/me/logout-status', function($p,$b,$u){
  $allow = _req_setting('allow_logout', true) !== false;
  $limit = (int)_req_setting('logout_monthly_limit', 0);
  $used = (int)(Db::one("SELECT COUNT(*) n FROM activity_logs WHERE user_id=? AND event='logout' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [$u['id']])['n'] ?? 0);
  return [
    'allow' => $allow,
    'limit' => $limit, // 0 = بدون محدودیت
    'used' => $used,
    'remaining' => $limit > 0 ? max(0, $limit - $used) : null,
  ];
});
// ---------------- صحت‌سنجی حضور ----------------

function _presence_today_jdate() {
  if (function_exists('gregorian_to_jalali')) {
    [$jy,$jm,$jd] = gregorian_to_jalali((int)date('Y'), (int)date('n'), (int)date('j'));
    return sprintf('%04d-%02d-%02d', $jy, $jm, $jd);
  }
  return date('Y-m-d');
}
function _presence_user_in_shift($userId, $jdate=null, $ts=null) {
  $jdate = $jdate ?: _presence_today_jdate();
  $ts = $ts ?: time();
  if (!class_exists('ShiftCalc') || !function_exists('_active_user_shift_assignment')) return true;
  try {
    $shift = _active_user_shift_assignment((int)$userId, $jdate);
    if (!$shift) return false;
    $dr = (($shift['type'] ?? '') === 'advanced' && function_exists('_shift_day_row')) ? _shift_day_row($shift['shift_id'] ?? $shift['id'], $jdate) : null;
    $segs = ShiftCalc::daySegments($shift, $jdate, $dr);
    if (!$segs && (($shift['type'] ?? '') !== 'floating')) return false;
    if (($shift['type'] ?? '') === 'floating') return true;
    $base = ShiftCalc::jdateToTs($jdate);
    if ($base === null) return true;
    foreach ($segs as $seg) {
      $win = ShiftCalc::segmentWindow($seg, $base);
      if (!$win) continue;
      [$a,$b] = $win;
      // ۳۰ دقیقه تلورانس قبل و بعد برای صحت‌سنجی در ابتدای/انتهای شیفت
      if ($ts >= ($a - 1800) && $ts <= ($b + 1800)) return true;
    }
    return false;
  } catch (\Throwable $e) { return true; }
}
function _presence_is_required_for_user($userId, $cfg, $presenceRequired=true, $jdate=null, $ts=null) {
  if (!$presenceRequired) return false;
  $aud = $cfg['audience'] ?? 'all_required';
  if ($aud === 'shift_only') return _presence_user_in_shift($userId, $jdate, $ts);
  return true;
}

// حداکثر ۳ نوبت در هر بلوک ۴ ساعته و ۶ نوبت در ۲۴ ساعت پس از ورود.
const PRESENCE_RANDOM_DAILY_LIMIT=6;
const PRESENCE_RANDOM_BLOCK_LIMIT=3;
function _ensure_presence_random_schedule_schema(){
  try{
    Db::run("CREATE TABLE IF NOT EXISTS presence_random_schedules(
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      user_id INT NOT NULL,
      attendance_id BIGINT UNSIGNED NOT NULL,
      checkin_at DATETIME NOT NULL,
      schedule_json LONGTEXT NOT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY(id),
      UNIQUE KEY uq_prs_attendance(attendance_id),
      KEY idx_prs_user_attendance(user_id,attendance_id),
      KEY idx_prs_checkin(checkin_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  }catch(Throwable $e){}
}
function _presence_random_schedule_enabled($cfg){
  return !empty($cfg['enabled']) && !empty($cfg['random_enabled']);
}
function _presence_random_generate_schedule($checkinAt,$windowMinutes=1,$blocks=2){
  $ts=strtotime((string)$checkinAt);
  if(!$ts)return [];
  $window=max(1,min(10,(int)$windowMinutes));
  $out=[];
  // حداکثر ۲۴ ساعت بعد از ورود؛ وضعیت باز بودن حضور در کرون تعیین می‌کند که بعد از خروج چیزی ارسال نشود.
  for($b=0;$b<min(2,max(1,(int)$blocks));$b++){
    $base=$ts+($b*4*3600);
    $candidates=[];
    $attempts=0;
    while(count($candidates)<PRESENCE_RANDOM_BLOCK_LIMIT && $attempts<80){
      $attempts++;
      $offset=random_int(10*60,230*60);
      $candidate=$base+$offset;
      $ok=true;
      foreach($candidates as $x)if(abs($candidate-$x)<30*60){$ok=false;break;}
      if($ok)$candidates[]=$candidate;
    }
    sort($candidates,SORT_NUMERIC);
    foreach($candidates as $idx=>$at){
      $out[]=[
        'id'=>($b*3)+$idx+1,
        'at'=>date('Y-m-d H:i:s',$at),
        'ts'=>$at,
        'slot'=>date('H:i',$at),
        'window_minutes'=>$window,
        'block'=>$b+1
      ];
    }
  }
  usort($out,fn($a,$b)=>($a['ts']??0)<=>($b['ts']??0));
  return array_slice($out,0,PRESENCE_RANDOM_DAILY_LIMIT);
}
// Also cap schedules persisted before the fix (which contained 18 entries).
function _presence_random_limited_schedule($items){
  if(!is_array($items))return [];
  usort($items,static fn($a,$b)=>(int)($a['ts']??0)<=>(int)($b['ts']??0));
  $perBlock=[];$limited=[];
  foreach($items as $item){
    $block=(int)($item['block']??(int)floor(((int)($item['ts']??0)-(int)($items[0]['ts']??0))/(4*3600))+1);
    if($block<1||$block>2||($perBlock[$block]??0)>=PRESENCE_RANDOM_BLOCK_LIMIT)continue;
    $limited[]=$item;$perBlock[$block]=($perBlock[$block]??0)+1;
    if(count($limited)>=PRESENCE_RANDOM_DAILY_LIMIT)break;
  }
  return $limited;
}
function _presence_random_available_schedule(int $userId,string $checkinAt,array $items): array {
  $prior=Db::one("SELECT COUNT(*) n FROM notifications WHERE user_id=? AND created_at>=DATE_SUB(?,INTERVAL 24 HOUR) AND created_at<? AND data LIKE ?",[
    $userId,$checkinAt,$checkinAt,'%"random":true%'
  ]);
  $remaining=max(0,PRESENCE_RANDOM_DAILY_LIMIT-(int)($prior['n']??0));
  return array_slice(_presence_random_limited_schedule($items),0,$remaining);
}
function _presence_random_schedule_for_attendance($userId,$attendanceId,$checkinAt,$cfg){
  _ensure_presence_random_schedule_schema();
  if(!_presence_random_schedule_enabled($cfg))return [];
  $existing=Db::one("SELECT schedule_json FROM presence_random_schedules WHERE attendance_id=? LIMIT 1",[$attendanceId]);
  if($existing){
    $j=json_decode($existing['schedule_json']??'',true);
    return _presence_random_available_schedule((int)$userId,(string)$checkinAt,is_array($j)?$j:[]);
  }
  $win=max(1,min(10,(int)($cfg['window_minutes']??1)));
  $items=_presence_random_generate_schedule($checkinAt,$win,2);
  Db::run("INSERT IGNORE INTO presence_random_schedules(user_id,attendance_id,checkin_at,schedule_json) VALUES(?,?,?,?)",[
    $userId,$attendanceId,$checkinAt,json_encode($items,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)
  ]);
  // Cron and Android may initialize this attendance concurrently. Always return
  // the winning persisted schedule so both use identical random timestamps.
  $stored=Db::one("SELECT schedule_json FROM presence_random_schedules WHERE attendance_id=? LIMIT 1",[$attendanceId]);
  $persisted=$stored?json_decode($stored['schedule_json']??'',true):null;
  return _presence_random_available_schedule((int)$userId,(string)$checkinAt,is_array($persisted)?$persisted:$items);
}
function _presence_random_schedule_payload($items){
  return array_values(array_map(function($x){
    return [
      'id'=>(int)($x['id']??0),
      'at'=>(string)($x['at']??''),
      'ts'=>(int)($x['ts']??0),
      'slot'=>(string)($x['slot']??''),
      'window_minutes'=>max(1,(int)($x['window_minutes']??1)),
      'block'=>(int)($x['block']??0)
    ];
  },_presence_random_limited_schedule($items)));
}
function _presence_random_daily_sent_count(int $userId): int {
  $row=Db::one('SELECT COUNT(*) n FROM notifications WHERE user_id=? AND created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) AND data LIKE ?',[
    $userId,'%"random":true%'
  ]);
  return (int)($row['n']??0);
}

// پیکربندی برای اپ موبایل: آیا فعال است، آیا این کاربر مشمول است، بازه‌های ساعتی، مهلت
route('GET', '/api/my/presence-config', function($p,$b,$u){
  $cfgRow = Db::one("SELECT value FROM app_settings WHERE `key`='presence_check'");
  $cfg = $cfgRow ? json_decode($cfgRow['value'], true) : [];
  $presenceRequired = false;
  try { $r = Db::one("SELECT presence_required FROM users WHERE id=?", [$u['id']]); $presenceRequired = (bool)($r['presence_required'] ?? 0); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  $required = _presence_is_required_for_user($u['id'], $cfg, $presenceRequired);
  $immediate = [];
  $now = time();
  $rows = Db::all("SELECT data,created_at FROM notifications
    WHERE user_id=? AND created_at>=? AND data LIKE ? ORDER BY id DESC LIMIT 10",
    [(int)$u['id'],date('Y-m-d H:i:s',$now-180),'%"immediate":true%']);
  foreach ($rows as $row) {
    $data = json_decode($row['data'],true);
    if (($data['type']??null)!=='presence_check' || ($data['immediate']??false)!==true || empty($data['request_id'])) continue;
    $data['ts'] = (int)($data['ts']??strtotime($data['immediate_at']??$row['created_at']));
    if ($data['ts']>0 && $now<$data['ts']+max(1,(int)($data['window_minutes']??1))*60) $immediate[]=$data;
  }
  return [
    'enabled' => !empty($cfg['enabled']),
    'required' => $required,
    'assigned' => $presenceRequired, // Stable across pre/post check-in; used by the device once per day
    'slots' => $cfg['slots'] ?? [],
    'window_minutes' => (int)($cfg['window_minutes'] ?? 1),
    'grace_minutes' => (int)($cfg['grace_minutes'] ?? 15),
    'alarm' => !isset($cfg['alarm']) ? true : !empty($cfg['alarm']), // صدای آلارم هنگام صحت‌سنجی
    'audience' => $cfg['audience'] ?? 'all_required', // all_required | shift_only
    'server_push' => !isset($cfg['server_push']) ? true : !empty($cfg['server_push']),
    // Older Android builds retain local random fallback in smart mode.
    'random_enabled' => !empty($cfg['random_enabled']) || !empty($cfg['smart_enabled']),
    'smart_enable…232152 tokens truncated…UNT(*) n FROM school_service_vehicles WHERE is_active=1 GROUP BY vehicle_type ORDER BY n DESC LIMIT 10");
 $certificates=Db::all("SELECT i.certificate_status label,COUNT(*) n FROM school_service_inspections i WHERE $where GROUP BY i.certificate_status ORDER BY n DESC",$a);
 // بازهٔ نمودار بر اساس ماه شمسی جاری تعیین می‌شود، نه ماه میلادی.
 $today=new DateTimeImmutable('today');
 $jalaliParts=function(DateTimeImmutable $date){
   $gy=(int)$date->format('Y');$gm=(int)$date->format('n');$gd=(int)$date->format('j');
   $gdm=[0,31,59,90,120,151,181,212,243,273,304,334];
   if($gy>1600){$jy=979;$gy-=1600;}else{$jy=0;$gy-=621;}
   $gy2=$gm>2?$gy+1:$gy;
   $days=365*$gy+(int)floor(($gy2+3)/4)-(int)floor(($gy2+99)/100)+(int)floor(($gy2+399)/400)-80+$gd+$gdm[$gm-1];
   $jy+=33*(int)floor($days/12053);$days%=12053;
   $jy+=4*(int)floor($days/1461);$days%=1461;
   if($days>365){$jy+=(int)floor(($days-1)/365);$days=($days-1)%365;}
   $jm=$days<186?1+(int)floor($days/31):7+(int)floor(($days-186)/30);
   $jd=1+($days<186?$days%31:($days-186)%30);
   return [$jy,$jm,$jd];
 };
 [$currentJYear,$currentJMonth]=$jalaliParts($today);
 $monthStart=$today;
 for($step=0;$step<31;$step++){
   $prev=$monthStart->modify('-1 day');[$py,$pm]=$jalaliParts($prev);
   if($py!==$currentJYear||$pm!==$currentJMonth)break;
   $monthStart=$prev;
 }
 $monthEnd=$today;
 for($step=0;$step<31;$step++){
   $next=$monthEnd->modify('+1 day');[$ny,$nm]=$jalaliParts($next);
   if($ny!==$currentJYear||$nm!==$currentJMonth)break;
   $monthEnd=$next;
 }
 $trendRows=Db::all("SELECT DATE(i.created_at) day_key,COUNT(*) n FROM school_service_inspections i WHERE i.created_at>=? AND i.created_at<? AND $where GROUP BY DATE(i.created_at) ORDER BY day_key ASC",array_merge([$monthStart->format('Y-m-d 00:00:00'),$monthEnd->modify('+1 day')->format('Y-m-d 00:00:00')],$a));
 $trendCounts=[];
 foreach($trendRows as $tr){$trendCounts[(string)$tr['day_key']]=(int)$tr['n'];}
 $trend=[];
 for($day=$monthStart;$day<=$monthEnd;$day=$day->modify('+1 day')){
   $key=$day->format('Y-m-d');
   $trend[]=['ym'=>$key,'n'=>$trendCounts[$key]??0];
 }
 $districtSchools=Db::all("SELECT COALESCE(NULLIF(TRIM(educational_district),''),'نامشخص') label,COUNT(*) n,COALESCE(SUM(student_count),0) students FROM school_service_schools WHERE is_active=1 GROUP BY educational_district ORDER BY n DESC");
 $activeInspectors=[];$activeInspectorCount=0;
 // در دیتابیس‌های قدیمی شناسهٔ ثبت‌کننده ممکن است با نام دیگری ذخیره شده باشد؛ ستون موجود را از خود schema تشخیص بده.
 $inspectionColumns=[];
 try{foreach(Db::all("SHOW COLUMNS FROM school_service_inspections") as $column){$field=(string)($column['Field']??$column['field']??'');if($field!=='')$inspectionColumns[$field]=true;}}catch(Throwable $e){error_log('School service inspector schema inspection failed: '.$e->getMessage());}
 $inspectorFields=[];
 foreach(['inspector_user_id','inspector_id','user_id','created_by_user_id','created_by'] as $field){if(isset($inspectionColumns[$field]))$inspectorFields[]='NULLIF(i.`'.$field.'`,0)';}
 $inspectorExpr=count($inspectorFields)?'COALESCE('.implode(',',$inspectorFields).')':'NULL';
 if($inspectorExpr!=='NULL'){
   try{
     $activeInspectorCount=(int)(Db::one("SELECT COUNT(DISTINCT $inspectorExpr) n FROM school_service_inspections i WHERE $inspectorExpr IS NOT NULL AND i.created_at>=DATE_SUB(NOW(),INTERVAL 30 DAY) AND $where",$a)['n']??0);
   }catch(Throwable $e){error_log('School service active inspector count failed: '.$e->getMessage());}
   try{
     $activeInspectors=Db::all("SELECT $inspectorExpr id,
       COALESCE(NULLIF(TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,''))),''),CONCAT('بازرس #',$inspectorExpr)) name,
       COALESCE(r.title,'') role_title,COUNT(*) inspection_count,
       SUM(CASE WHEN i.created_at>=DATE_SUB(NOW(),INTERVAL 30 DAY) THEN 1 ELSE 0 END) inspection_count_30d
       FROM school_service_inspections i
       LEFT JOIN users u ON u.id=$inspectorExpr
       LEFT JOIN roles r ON r.id=u.role_id
       WHERE $inspectorExpr IS NOT NULL AND i.created_at>=DATE_SUB(NOW(),INTERVAL 30 DAY) AND $where
       GROUP BY $inspectorExpr,u.first_name,u.last_name,r.title
       ORDER BY inspection_count_30d DESC,inspection_count DESC,name ASC",$a);
     if(!$activeInspectorCount)$activeInspectorCount=count($activeInspectors);
   }catch(Throwable $e){$activeInspectors=[];error_log('School service active inspector list failed: '.$e->getMessage());}
 }
 return ['cards'=>['active_schools'=>$activeSchools,'students'=>$studentTotal,'active_companies'=>$activeCompanies,'active_vehicles'=>$activeVehicles,'inspections'=>$inspections,'inspections_30d'=>$inspections30,'active_inspectors'=>$activeInspectorCount,'violations'=>$violations,'invalid_certificates'=>$invalidCert,'avg_violations_per_inspection'=>$avgViol],
   'by_district'=>$byDistrict,'by_company'=>$byCompany,'by_violation'=>$byViolation,'by_school'=>$bySchool,'vehicle_types'=>$vehicleTypes,'certificates'=>$certificates,'trend'=>$trend,'district_schools'=>$districtSchools,'active_inspectors'=>$activeInspectors,'generated_at'=>date('Y-m-d H:i:s')];
});
route('GET','/api/school-service/meta',function($p,$b,$u){
  _ssv_need($u,'view'); _ssv_tables();
  // فهرست نواحی از خود دادهٔ مدارس خوانده می‌شود؛ جدول تنظیمات فقط تنظیمات
  // کمکی است و نباید باعث حذف نواحی واقعی موجود در school_service_schools شود.
  $districtRows=Db::all("SELECT DISTINCT TRIM(educational_district) AS title
    FROM school_service_schools
    WHERE is_active=1
      AND educational_district IS NOT NULL
      AND TRIM(educational_district)<>''
    ORDER BY title");
  $districts=[];
  foreach($districtRows as $row){
    $title=_ssv_norm($row['title']??'');
    if($title!=='' && !in_array($title,$districts,true)) $districts[]=$title;
  }
  return [
    'districts'=>$districts,
    'genders'=>['دخترانه','پسرانه','نامشخص'],
    'driver_genders'=>['خانم','آقا','نامشخص'],
    'vehicle_types'=>array_column(Db::all("SELECT title FROM school_service_vehicle_types WHERE is_active=1 ORDER BY sort_order,id"),'title'),
    'vehicle_colors'=>array_column(Db::all("SELECT title FROM school_service_vehicle_colors WHERE is_active=1 ORDER BY sort_order,id"),'title'),
    'violations'=>Db::all("SELECT id,title FROM school_service_violation_types WHERE is_active=1 ORDER BY sort_order,id")
  ];
});
route('GET','/api/school-service/companies',function($p,$b,$u){_ssv_need($u,'view');_ssv_tables();$q=_ssv_norm($_GET['search']??'');$page=max(1,(int)($_GET['page']??1));$limit=max(1,min(500,(int)($_GET['limit']??500)));$where=$q!==''?'WHERE c.is_active=1 AND c.name LIKE ?':'WHERE c.is_active=1';$args=$q!==''?['%'.$q.'%']:[];$total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_companies c $where",$args)['n']??0);$offset=($page-1)*$limit;$items=Db::all("SELECT c.id,c.name,c.manager_name,c.manager_mobile,c.landline_phone,c.phone,c.address,c.latitude,c.longitude,c.registered_school_count,c.representative_count,c.status,c.profile_complete,c.is_active,COUNT(DISTINCT sc.school_id) school_count FROM school_service_companies c LEFT JOIN school_service_school_companies sc ON sc.company_id=c.id $where GROUP BY c.id ORDER BY c.name LIMIT $limit OFFSET $offset",$args);return ['items'=>$items,'page'=>$page,'limit'=>$limit,'total'=>$total,'pages'=>max(1,(int)ceil($total/$limit))];});
route('GET','/api/school-service/schools',function($p,$b,$u){_ssv_need($u,'view');_ssv_tables();_ssv_autoseed_schools();$q=_ssv_norm($_GET['search']??'');$company=(int)($_GET['company_id']??0);$district=_ssv_district_key($_GET['district']??'');$page=max(1,(int)($_GET['page']??1));$limit=max(1,min(500,(int)($_GET['limit']??500)));$c=['s.is_active=1'];$args=[];if($q!==''){$c[]='(s.name LIKE ? OR s.code LIKE ?)';$args[]='%'.$q.'%';$args[]='%'.$q.'%';}if($company){$c[]='EXISTS(SELECT 1 FROM school_service_school_companies x WHERE x.school_id=s.id AND x.company_id=?)';$args[]=$company;}if($district!==''){$c[]=_ssv_district_sql('s.educational_district').'=?';$args[]=_ssv_district_normalized($district);}$where=implode(' AND ',$c);$total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_schools s WHERE $where",$args)['n']??0);$offset=($page-1)*$limit;$items=Db::all("SELECT s.id,s.code,s.name,s.educational_district,s.gender,s.address,s.latitude,s.longitude,s.location_registered_at,(SELECT scx.company_id FROM school_service_school_companies scx WHERE scx.school_id=s.id ORDER BY scx.is_primary DESC,scx.company_id ASC LIMIT 1) company_id,GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ') company_names FROM school_service_schools s LEFT JOIN school_service_school_companies sc ON sc.school_id=s.id LEFT JOIN school_service_companies c ON c.id=sc.company_id WHERE $where GROUP BY s.id ORDER BY s.name LIMIT $limit OFFSET $offset",$args);return ['items'=>$items,'page'=>$page,'limit'=>$limit,'total'=>$total,'pages'=>max(1,(int)ceil($total/$limit))];});
function _ssv_sync_vehicle_from_inspection($id){
  _ssv_tables(); $id=(int)$id; if($id<=0)return;
  $r=Db::one("SELECT plate_two,plate_letter,plate_three,plate_region_code,vehicle_type,vehicle_color,passenger_front_count,passenger_rear_count,driver_gender,certificate_status,created_at FROM school_service_inspections WHERE id=?",[$id]);
  if(!$r || trim((string)$r['plate_two'])==='' || trim((string)$r['plate_three'])==='' || trim((string)$r['plate_letter'])==='' || trim((string)$r['plate_region_code'])==='') return;
  Db::run("INSERT INTO school_service_vehicles(plate_two,plate_letter,plate_three,plate_region_code,vehicle_type,vehicle_color,passenger_front_count,passenger_rear_count,driver_gender,certificate_status,last_inspection_id,last_inspection_at,is_active)
    VALUES(?,?,?,?,?,?,?,?,?,?,?, ?,1)
    ON DUPLICATE KEY UPDATE vehicle_type=VALUES(vehicle_type),vehicle_color=VALUES(vehicle_color),passenger_front_count=VALUES(passenger_front_count),passenger_rear_count=VALUES(passenger_rear_count),driver_gender=VALUES(driver_gender),certificate_status=VALUES(certificate_status),last_inspection_id=VALUES(last_inspection_id),last_inspection_at=VALUES(last_inspection_at),is_active=1",
    [$r['plate_two'],$r['plate_letter'],$r['plate_three'],$r['plate_region_code'],$r['vehicle_type'],$r['vehicle_color'],(int)$r['passenger_front_count'],(int)$r['passenger_rear_count'],$r['driver_gender'],$r['certificate_status'],$id,$r['created_at']]);
}
function _ssv_backfill_vehicles(){
  _ssv_tables();
  try{
    $rows=Db::all("SELECT i.id,i.plate_two,i.plate_letter,i.plate_three,i.plate_region_code,i.vehicle_type,i.vehicle_color,i.passenger_front_count,i.passenger_rear_count,i.driver_gender,i.certificate_status,i.created_at
      FROM school_service_inspections i
      INNER JOIN (SELECT plate_two,plate_letter,plate_three,plate_region_code,MAX(id) max_id FROM school_service_inspections GROUP BY plate_two,plate_letter,plate_three,plate_region_code) z ON z.max_id=i.id
      WHERE COALESCE(i.plate_two,'')<>'' AND COALESCE(i.plate_three,'')<>'' AND COALESCE(i.plate_letter,'')<>'' AND COALESCE(i.plate_region_code,'')<>''");
    foreach($rows as $r){
      Db::run("INSERT INTO school_service_vehicles(plate_two,plate_letter,plate_three,plate_region_code,vehicle_type,vehicle_color,passenger_front_count,passenger_rear_count,driver_gender,certificate_status,last_inspection_id,last_inspection_at,is_active)
        VALUES(?,?,?,?,?,?,?,?,?,?,?, ?,1) ON DUPLICATE KEY UPDATE last_inspection_id=IF(COALESCE(last_inspection_id,0)<VALUES(last_inspection_id),VALUES(last_inspection_id),last_inspection_id),last_inspection_at=IF(COALESCE(last_inspection_id,0)<VALUES(last_inspection_id),VALUES(last_inspection_at),last_inspection_at),is_active=1",
        [$r['plate_two'],$r['plate_letter'],$r['plate_three'],$r['plate_region_code'],$r['vehicle_type'],$r['vehicle_color'],(int)$r['passenger_front_count'],(int)$r['passenger_rear_count'],$r['driver_gender'],$r['certificate_status'],(int)$r['id'],$r['created_at']]);
    }
  }catch(Throwable $e){error_log('school-service vehicle backfill: '.$e->getMessage());}
}

route('GET','/api/school-service/vehicles',function($p,$b,$u){
  _ssv_need($u,'view'); _ssv_backfill_vehicles(); _ssv_sepand_schema();
  $q=_ssv_norm($_GET['search']??''); $page=max(1,(int)($_GET['page']??1)); $limit=max(1,min(200,(int)($_GET['limit']??50)));
  $where=['v.is_active=1'];$args=[];
  if($q!==''){
    $plateQuery=preg_replace('/[\s\-]+/u','',_ssv_en($q));
    $where[]="(CONCAT(v.plate_two,v.plate_letter,v.plate_three,v.plate_region_code) LIKE ? OR v.vehicle_type LIKE ? OR v.vehicle_color LIKE ? OR d.first_name LIKE ? OR d.last_name LIKE ? OR v.sepand_driver_national_code LIKE ?)";
    $args[]='%'.$plateQuery.'%';$args[]='%'.$q.'%';$args[]='%'.$q.'%';$args[]='%'.$q.'%';$args[]='%'.$q.'%';$args[]='%'.$q.'%';
  }
  foreach(['plate_two','plate_letter','plate_three','plate_region_code'] as $segment){
    $value=_ssv_norm(_ssv_en($_GET[$segment]??''));
    if($segment!=='plate_letter')$value=preg_replace('/\D/','',$value);
    if($value!==''){$where[]="v.$segment LIKE ?";$args[]='%'.$value.'%';}
  }
  foreach(['vehicle_type','vehicle_color','driver_gender','certificate_status'] as $field){
    $value=_ssv_norm($_GET[$field]??'');
    if($value!==''){$where[]="v.$field=?";$args[]=$value;}
  }
  $w=implode(' AND ',$where);$join=' LEFT JOIN school_service_sepand_drivers d ON d.national_code=v.sepand_driver_national_code ';
  $sortColumns=[
    'plate'=>'CONCAT(v.plate_two,v.plate_letter,v.plate_three,v.plate_region_code)',
    'type'=>'v.vehicle_type','color'=>'v.vehicle_color',
    'passengers'=>'(COALESCE(v.passenger_front_count,0)+COALESCE(v.passenger_rear_count,0))',
    'driver'=>"TRIM(CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,'')))",
    'certificate'=>'v.certificate_status','inspection_count'=>'inspection_count',
    'last_inspection'=>'COALESCE(v.last_inspection_at,v.created_at)'
  ];
  $sortBy=(string)($_GET['sort_by']??'last_inspection');
  $sortExpr=$sortColumns[$sortBy]??$sortColumns['last_inspection'];
  $sortDir=strtolower((string)($_GET['sort_dir']??'desc'))==='asc'?'ASC':'DESC';
  $total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_vehicles v $join WHERE $w",$args)['n']??0);$off=($page-1)*$limit;
  $items=Db::all("SELECT v.*, TRIM(CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,''))) sepand_driver_name,d.mobile sepand_driver_mobile,d.sepand_status sepand_driver_status, (SELECT COUNT(*) FROM school_service_inspections i WHERE i.plate_two=v.plate_two AND i.plate_letter=v.plate_letter AND i.plate_three=v.plate_three AND i.plate_region_code=v.plate_region_code) inspection_count
    FROM school_service_vehicles v $join WHERE $w ORDER BY $sortExpr $sortDir,v.id DESC LIMIT $limit OFFSET $off",$args);
  foreach($items as &$r){$r['plate']=$r['plate_two'].' '.$r['plate_letter'].' '.$r['plate_three'].' - ایران '.$r['plate_region_code'];}unset($r);
  return ['items'=>$items,'page'=>$page,'limit'=>$limit,'total'=>$total,'pages'=>max(1,(int)ceil($total/$limit))];
});
route('PUT','/api/school-service/vehicles/{id}',function($p,$b,$u){
  _ssv_need($u,'edit');_ssv_tables();$id=(int)$p['id'];$v=Db::one("SELECT * FROM school_service_vehicles WHERE id=?",[$id]);if(!$v)Http::error('خودرو یافت نشد.',404);
  $type=_ssv_norm($b['vehicle_type']??'');$color=_ssv_norm($b['vehicle_color']??'');
  if($type!==''&&!_ssv_valid_option('school_service_vehicle_types',$type)&&$type!=='سایر')Http::error('نوع خودرو معتبر نیست.',422);
  if($color!==''&&!_ssv_valid_option('school_service_vehicle_colors',$color)&&$color!=='سایر')Http::error('رنگ خودرو معتبر نیست.',422);
  $dg=in_array($b['driver_gender']??'', ['خانم','آقا','نامشخص'],true)?$b['driver_gender']:'نامشخص';
  $cert=in_array($b['certificate_status']??'', ['معتبر','نامعتبر','ارائه نشد'],true)?$b['certificate_status']:'ارائه نشد';
  $front=max(0,(int)($b['passenger_front_count']??0));$rear=max(0,(int)($b['passenger_rear_count']??0));
  Db::run("UPDATE school_service_vehicles SET vehicle_type=?,vehicle_color=?,passenger_front_count=?,passenger_rear_count=?,driver_gender=?,certificate_status=?,is_active=1 WHERE id=?",[$type?:null,$color?:null,$front,$rear,$dg,$cert,$id]);
  return ['ok'=>true,'id'=>$id];
});
route('DELETE','/api/school-service/vehicles/{id}',function($p,$b,$u){
  _ssv_need($u,'delete');_ssv_tables();$id=(int)$p['id'];if(!Db::one("SELECT id FROM school_service_vehicles WHERE id=?",[$id]))Http::error('خودرو یافت نشد.',404);Db::run("UPDATE school_service_vehicles SET is_active=0 WHERE id=?",[$id]);return ['ok'=>true];
});
// Unauthorised school transport is recorded independently of Sepand profiles
// and inspection history. Re-imports and repeated visits cannot clear alerts.
function _ssv_unauthorized_schema(){
  Db::run("CREATE TABLE IF NOT EXISTS school_service_unauthorized_vehicles (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    plate_two VARCHAR(2) NOT NULL, plate_letter VARCHAR(12) NOT NULL,
    plate_three VARCHAR(3) NOT NULL, plate_region_code VARCHAR(2) NOT NULL,
    vehicle_type VARCHAR(100) NOT NULL, vehicle_color VARCHAR(80) NOT NULL,
    reporting_company_id INT NOT NULL, registered_by_user_id INT NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_ssv_unauthorized_plate(plate_two,plate_letter,plate_three,plate_region_code),
    KEY idx_ssv_unauthorized_active(is_active),
    KEY idx_ssv_unauthorized_company(reporting_company_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}
function _ssv_unauthorized_plate($two,$letter,$three,$region){
  try{return Db::one("SELECT v.id,v.vehicle_type,v.vehicle_color,v.created_at,v.updated_at,c.name reporting_company_name
    FROM school_service_unauthorized_vehicles v
    JOIN school_service_companies c ON c.id=v.reporting_company_id
    WHERE v.plate_two=? AND v.plate_letter=? AND v.plate_three=? AND v.plate_region_code=? AND v.is_active=1 LIMIT 1",
    [$two,$letter,$three,$region]);}
  catch(PDOException $e){
    // During rolling deployment the new table may not exist yet.
    if(in_array((string)$e->getCode(),['42S02'],true))return null;
    throw $e;
  }
}
route('GET','/api/school-service/unauthorized-vehicles',function($p,$b,$u){
  _ssv_need($u,'view');_ssv_unauthorized_schema();
  $page=max(1,(int)($_GET['page']??1));
  $pageSize=max(5,min(100,(int)($_GET['page_size']??25)));
  $search=preg_replace('/[\s\-]+/u','',_ssv_en(_ssv_norm($_GET['search']??'')));
  $where='v.is_active=1';$args=[];
  if($search!==''){$where.=' AND CONCAT(v.plate_two,v.plate_letter,v.plate_three,v.plate_region_code) LIKE ?';$args[]='%'.$search.'%';}
  foreach(['plate_two','plate_letter','plate_three','plate_region_code'] as $segment){
    $value=_ssv_norm(_ssv_en($_GET[$segment]??''));
    if($segment!=='plate_letter')$value=preg_replace('/\D/','',$value);
    if($value!==''){$where.=" AND v.$segment LIKE ?";$args[]='%'.$value.'%';}
  }
  $sortColumns=['updated'=>'v.updated_at','plate'=>'CONCAT(v.plate_two,v.plate_letter,v.plate_three,v.plate_region_code)','type'=>'v.vehicle_type','color'=>'v.vehicle_color','company'=>'c.name'];
  $sortBy=(string)($_GET['sort_by']??'updated');
  $sortExpr=$sortColumns[$sortBy]??$sortColumns['updated'];
  $sortDir=strtolower((string)($_GET['sort_dir']??'desc'))==='asc'?'ASC':'DESC';
  $total=(int)(Db::one("SELECT COUNT(*) total FROM school_service_unauthorized_vehicles v WHERE $where",$args)['total']??0);
  $pages=max(1,(int)ceil($total/$pageSize));
  $page=min($page,$pages);
  $offset=($page-1)*$pageSize;
  return ['items'=>Db::all("SELECT v.id,v.plate_two,v.plate_letter,v.plate_three,v.plate_region_code,v.vehicle_type,v.vehicle_color,v.created_at,v.updated_at,
    c.name reporting_company_name FROM school_service_unauthorized_vehicles v
    JOIN school_service_companies c ON c.id=v.reporting_company_id WHERE $where ORDER BY $sortExpr $sortDir,v.id DESC LIMIT $pageSize OFFSET $offset",$args),
    'page'=>$page,'page_size'=>$pageSize,'pages'=>$pages,'total'=>$total];
});
route('POST','/api/school-service/unauthorized-vehicles',function($p,$b,$u){
  _ssv_need($u,'edit');_ssv_unauthorized_schema();
  [$three,$letter,$two,$region]=_ssv_plate($b);
  if(!$three||!$letter||!$two||!$region)Http::error('شماره پلاک باید به‌صورت کامل وارد شود.',422);
  $type=_ssv_norm($b['vehicle_type']??'');$color=_ssv_norm($b['vehicle_color']??'');
  $company=(int)($b['reporting_company_id']??0);
  if(!$type||!$color||mb_strlen($type)>100||mb_strlen($color)>80)Http::error('نوع و رنگ خودرو الزامی است.',422);
  if(!Db::one('SELECT id FROM school_service_companies WHERE id=? AND is_active=1',[$company]))Http::error('شرکت اعلام‌کننده معتبر نیست.',422);
  Db::run("INSERT INTO school_service_unauthorized_vehicles
    (plate_two,plate_letter,plate_three,plate_region_code,vehicle_type,vehicle_color,reporting_company_id,registered_by_user_id,is_active)
    VALUES(?,?,?,?,?,?,?,?,1) ON DUPLICATE KEY UPDATE vehicle_type=VALUES(vehicle_type),vehicle_color=VALUES(vehicle_color),
    reporting_company_id=VALUES(reporting_company_id),registered_by_user_id=VALUES(registered_by_user_id),is_active=1",
    [$two,$letter,$three,$region,$type,$color,$company,(int)$u['id']]);
  return ['ok'=>true];
});
route('DELETE','/api/school-service/unauthorized-vehicles/{id}',function($p,$b,$u){
  _ssv_need($u,'edit');_ssv_unauthorized_schema();
  Db::run('UPDATE school_service_unauthorized_vehicles SET is_active=0 WHERE id=?',[(int)$p['id']]);
  return ['ok'=>true];
});
route('GET','/api/school-service/vehicle-lookup',function($p,$b,$u){
  _ssv_need($u,'view'); _ssv_backfill_vehicles(); _ssv_sepand_schema();
  $plateTwo=preg_replace('/\\D/','',_ssv_en($_GET['plate_two']??''));$plateThree=preg_replace('/\\D/','',_ssv_en($_GET['plate_three']??''));$region=preg_replace('/\\D/','',_ssv_en($_GET['plate_region_code']??''));$letter=_ssv_norm($_GET['plate_letter']??'');
  if(strlen($plateTwo)!==2||strlen($plateThree)!==3||strlen($region)!==2||$letter==='')Http::error('برای استعلام، پلاک را کامل وارد کنید.',422);
  $unauthorized=_ssv_unauthorized_plate($plateTwo,$letter,$plateThree,$region);
  $row=Db::one("SELECT v.* FROM school_service_vehicles v WHERE v.plate_two=? AND v.plate_three=? AND v.plate_letter=? AND v.plate_region_code=? AND v.is_active=1 LIMIT 1",[$plateTwo,$plateThree,$letter,$region]);
  $history=Db::all("SELECT i.id,i.school_id,i.company_id,i.violation_date,i.violation_time,i.vehicle_type,i.vehicle_color,i.certificate_status,s.name school_name,c.name company_name FROM school_service_inspections i LEFT JOIN school_service_schools s ON s.id=i.school_id LEFT JOIN school_service_companies c ON c.id=i.company_id WHERE i.plate_two=? AND i.plate_three=? AND i.plate_letter=? AND i.plate_region_code=? ORDER BY i.id DESC LIMIT 20",[$plateTwo,$plateThree,$letter,$region]);
  foreach($history as &$h){$h['violations']=array_column(Db::all("SELECT v.title FROM school_service_inspection_violations x JOIN school_service_violation_types v ON v.id=x.violation_type_id WHERE x.inspection_id=?",[(int)$h['id']]),'title');}unset($h);
  $driver=null;
  if($row&&!empty($row['sepand_driver_national_code'])){
    $driver=Db::one('SELECT national_code,first_name,last_name,gender,mobile,vin,company_name,sepand_status FROM school_service_sepand_drivers WHERE national_code=? LIMIT 1',[$row['sepand_driver_national_code']]);
  }
  $vehicle=$row?['id'=>(int)$row['id'],'plate_two'=>$row['plate_two'],'plate_letter'=>$row['plate_letter'],'plate_three'=>$row['plate_three'],'plate_region_code'=>$row['plate_region_code'],'vehicle_type'=>$row['vehicle_type'],'vehicle_color'=>$row['vehicle_color'],'passenger_front_count'=>$row['passenger_front_count'],'passenger_rear_count'=>$row['passenger_rear_count'],'driver_gender'=>$row['driver_gender'],'certificate_status'=>$row['certificate_status'],'sepand_vin'=>$row['sepand_vin'],'sepand_system'=>$row['sepand_system'],'sepand_tip'=>$row['sepand_tip'],'sepand_make_year'=>$row['sepand_make_year'],'sepand_capacity'=>$row['sepand_capacity'],'sepand_fuel_type'=>$row['sepand_fuel_type'],'sepand_engine_number'=>$row['sepand_engine_number'],'sepand_chassis_number'=>$row['sepand_chassis_number'],'sepand_insurance_number'=>$row['sepand_insurance_number'],'sepand_driver_national_code'=>$row['sepand_driver_national_code'],'sepand_company_national_id'=>$row['sepand_company_national_id']]:null;
  return ['found'=>(bool)$row,'vehicle'=>$vehicle,'driver'=>$driver,'sepand_registered'=>(bool)($row&&($row['sepand_vin']||$row['sepand_driver_national_code']||$row['sepand_tip'])),'last'=>$history[0]??null,'history'=>$history,'unauthorized'=>$unauthorized];
});
route('GET','/api/school-service/inspections',function($p,$b,$u){_ssv_need($u,'view');_ssv_tables();$c=['1=1'];$args=[];$q=_ssv_norm($_GET['search']??'');if($q!==''){$c[]='(s.name LIKE ? OR c.name LIKE ? OR i.location_text LIKE ? OR CONCAT(i.plate_three,i.plate_letter,i.plate_two) LIKE ?)';$args=array_merge($args,['%'.$q.'%','%'.$q.'%','%'.$q.'%','%'.$q.'%']);}if(!empty($_GET['company_id'])){$c[]='i.company_id=?';$args[]=(int)$_GET['company_id'];}if(!empty($_GET['district'])){$c[]=_ssv_district_sql('i.educational_district').'=?';$args[]=_ssv_district_normalized($_GET['district']);}if(!empty($_GET['mine'])){$c[]='i.inspector_user_id=?';$args[]=(int)$u['id'];}$where=implode(' AND ',$c);$rows=Db::all("SELECT i.*,s.name school_name,c.name company_name,TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,''))) inspector_name FROM school_service_inspections i LEFT JOIN school_service_schools s ON s.id=i.school_id LEFT JOIN school_service_companies c ON c.id=i.company_id LEFT JOIN users u ON u.id=i.inspector_user_id WHERE $where ORDER BY i.id DESC LIMIT 1000",$args);foreach($rows as &$r){$r['plate']=trim(($r['plate_three']??'').' '.($r['plate_letter']??'').' '.($r['plate_two']??'').' ایران '.($r['plate_region_code']??''));$r['violations']=array_column(Db::all("SELECT v.title FROM school_service_inspection_violations x JOIN school_service_violation_types v ON v.id=x.violation_type_id WHERE x.inspection_id=?",[(int)$r['id']]),'title');}unset($r);return ['items'=>$rows];});
route('POST','/api/school-service/inspections',function($p,$b,$u){_ssv_need($u,'create');_ssv_tables();_ssv_require_inspection_core($b);$clientUuid=_ssv_norm($b['client_uuid']??'');if($clientUuid!==''){ $existing=Db::one("SELECT id FROM school_service_inspections WHERE inspector_user_id=? AND client_uuid=?",[(int)$u['id'],$clientUuid]);if($existing)return ['ok'=>true,'id'=>(int)$existing['id'],'duplicate'=>true]; }[$a,$l,$c,$r]=_ssv_plate($b);$schoolId=(int)($b['school_id']??0);$companyId=(int)($b['company_id']??0);if($schoolId&&!$companyId){$map=Db::one("SELECT company_id FROM school_service_school_companies WHERE school_id=? LIMIT 1",[$schoolId]);if($map)$companyId=(int)$map['company_id'];}$viol=$b['violation_ids']??[];if(is_string($viol))$viol=json_decode($viol,true)?:[];$viol=array_values(array_unique(array_map('intval',(array)$viol)));if(!$schoolId)$schoolId=null;if(!$companyId)$companyId=null;$district=_ssv_district_key($b['educational_district']??'');if($district===''||!_ssv_valid_district($district))Http::error('ناحیه آموزشی انتخاب‌شده معتبر یا فعال نیست.',422);$vehicleType=_ssv_norm($b['vehicle_type_custom']??'')?:_ssv_norm($b['vehicle_type']??'');$vehicleTypeCustom=!empty($b['vehicle_type_custom']);if($vehicleTypeCustom){if($vehicleType==='')Http::error('نوع خودرو سایر باید وارد شود.',422);if(mb_strlen($vehicleType)>100)Http::error('نوع خودرو واردشده بیش از حد مجاز است.',422);}elseif($vehicleType!==''&&!_ssv_valid_option('school_service_vehicle_types',$vehicleType))Http::error('نوع خودرو انتخاب‌شده معتبر یا فعال نیست.',422);$vehicleColor=_ssv_norm($b['vehicle_color_custom']??'')?:_ssv_norm($b['vehicle_color']??'');$vehicleColorCustom=!empty($b['vehicle_color_custom']);if($vehicleColorCustom){if($vehicleColor==='')Http::error('رنگ خودرو سایر باید وارد شود.',422);if(mb_strlen($vehicleColor)>80)Http::error('رنگ خودرو واردشده بیش از حد مجاز است.',422);}elseif($vehicleColor!==''&&!_ssv_valid_option('school_service_vehicle_colors',$vehicleColor))Http::error('رنگ خودرو انتخاب‌شده معتبر یا فعال نیست.',422);_ssv_school_company_validate($schoolId??0,$companyId??0,$district);$gender=in_array($b['school_gender']??'',['دخترانه','پسرانه','نامشخص'],true)?$b['school_gender']:'نامشخص';$dg=in_array($b['driver_gender']??'',['خانم','آقا','نامشخص'],true)?$b['driver_gender']:'نامشخص';$cert=in_array($b['certificate_status']??'',['معتبر','نامعتبر','ارائه نشد'],true)?$b['certificate_status']:'ارائه نشد';[$passFront,$passRear,$pass]=_ssv_passengers($b);$date=_ssv_en($b['violation_date']??'');$time=_ssv_en(trim((string)($b['violation_time']??'')));if($date!==''&&!preg_match('/^14\d{2}[\/-]\d{1,2}[\/-]\d{1,2}$/',$date))Http::error('تاریخ ثبت تخلف نامعتبر است.',422);if($time!==''&&!preg_match('/^(?:[01]?\d|2[0-3]):[0-5]\d$/',$time))Http::error('ساعت ثبت تخلف نامعتبر است.',422);$useSchoolLocation=!empty($b['use_school_location']);$locationText=_ssv_norm($b['location_text']??'')?:null;if($useSchoolLocation){if(!$schoolId)Http::error('برای استفاده از مکان مدرسه، ابتدا مدرسه را انتخاب کنید.',422);$schoolLoc=Db::one("SELECT latitude,longitude,address FROM school_service_schools WHERE id=? AND is_active=1",[$schoolId]);if(!$schoolLoc||$schoolLoc['latitude']===null||$schoolLoc['longitude']===null)Http::error('موقعیت این مدرسه ثبت نشده است؛ ابتدا موقعیت مدرسه را اصلاح یا ثبت کنید.',422);$lat=(float)$schoolLoc['latitude'];$lng=(float)$schoolLoc['longitude'];$locationText=_ssv_norm($schoolLoc['address']??'')?:'مکان مدرسه';}else{[$lat,$lng]=validGeo($b['latitude']??null,$b['longitude']??null);}Db::run("INSERT INTO school_service_inspections(inspector_user_id,client_uuid,educational_district,company_id,school_id,school_gender,plate_three,plate_letter,plate_two,iran_code,plate_region_code,vehicle_type,vehicle_color,passenger_count,passenger_front_count,passenger_rear_count,driver_gender,certificate_status,violation_date,violation_time,location_text,latitude,longitude,description) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",[(int)$u['id'],_ssv_norm($b['client_uuid']??'')?:null,$district,$companyId?:null,$schoolId?:null,$gender,$a,$l,$c,'ایران',$r,$vehicleType,$vehicleColor,$pass,$passFront,$passRear,$dg,$cert,$date?:null,$time?:null,$locationText,$lat,$lng,trim((string)($b['description']??''))?:null]);$id=(int)Db::pdo()->lastInsertId();_ssv_sync_vehicle_from_inspection($id);foreach($viol as $vid){if(Db::one("SELECT id FROM school_service_violation_types WHERE id=? AND is_active=1",[$vid]))Db::run("INSERT IGNORE INTO school_service_inspection_violations(inspection_id,violation_type_id) VALUES(?,?)",[$id,$vid]);}return ['ok'=>true,'id'=>$id];});
route('POST','/api/school-service/import',function($p,$b,$u){_ssv_need($u,'import');_ssv_tables();$sheets=_ssv_xlsx_rows($_FILES['file']??null);$records=[];foreach($sheets as $name=>$rows){$records=array_merge($records,_ssv_sheet_records($rows));}if(!$records)Http::error('هیچ ردیف قابل شناسایی در فایل Excel پیدا نشد. ستون‌های «نام مدرسه» و «شرکت مجری سرویس دانش‌آموزی» را بررسی کنید.',422);$cc=0;$sc=0;$mc=0;$errs=[];foreach($records as $r){try{$cn=_ssv_norm($r['company']);$sn=_ssv_norm($r['school']);$district=_ssv_district_key($r['district']);if($district===''||!_ssv_valid_district($district))throw new RuntimeException('ناحیه آموزشی نامعتبر: '.($r['district']??''));if($cn!==''){$co=Db::one("SELECT id FROM school_service_companies WHERE name=?",[$cn]);if($co)$cid=(int)$co['id'];else{Db::run("INSERT INTO school_service_companies(name,manager_name,phone,address,manager_mobile,landline_phone,latitude,longitude,registered_school_count,representative_count,status,profile_complete) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",[$cn,$r['manager']?:null,$r['phone']?:null,$r['address']?:null,$r['manager_mobile']?:null,$r['landline']?:null,$r['latitude']!==''?(float)$r['latitude']:null,$r['longitude']!==''?(float)$r['longitude']:null,max(0,(int)($r['registered_school_count']?:0)),max(0,(int)($r['representative_count']?:0)),_ssv_norm($r['status']?:'فعال')?:'فعال',in_array(_ssv_norm($r['profile_complete']??''),['۱','1','بله','تکمیل'],true)?1:0]);$cid=(int)Db::pdo()->lastInsertId();$cc++;}}else{$cid=null;}$code=_ssv_norm($r['code']);$school=null;if($code!=='')$school=Db::one("SELECT id FROM school_service_schools WHERE code=?",[$code]);if(!$school)$school=Db::one("SELECT id FROM school_service_schools WHERE name=? AND educational_district=?",[$sn,$district]);if($school){$sid=(int)$school['id'];Db::run("UPDATE school_service_schools SET name=?,educational_district=?,gender=?,address=?,is_active=1 WHERE id=?",[$sn,$district,in_array($r['gender'],['دخترانه','پسرانه'],true)?$r['gender']:'نامشخص',$r['address']?:null,$sid]);}else{Db::run("INSERT INTO school_service_schools(code,name,educational_district,gender,address) VALUES(?,?,?,?,?)",[$code?:null,$sn,$district,in_array($r['gender'],['دخترانه','پسرانه'],true)?$r['gender']:'نامشخص',$r['address']?:null]);$sid=(int)Db::pdo()->lastInsertId();$sc++;}if($cid){$oldMap=Db::one("SELECT company_id FROM school_service_school_companies WHERE school_id=?",[$sid]);if($oldMap){if((int)$oldMap['company_id']!==(int)$cid){Db::run("UPDATE school_service_school_companies SET company_id=?,is_primary=1 WHERE school_id=?",[$cid,$sid]);$mc++;}}else{Db::run("INSERT INTO school_service_school_companies(school_id,company_id,is_primary) VALUES(?,?,1)",[$sid,$cid]);$mc++;}}}catch(Throwable $e){$errs[]='ردیف مدرسه «'.($r['school']??'').'»: '.$e->getMessage();if(count($errs)>=100)break;}}Db::run("INSERT INTO school_service_import_logs(user_id,file_name,companies_count,schools_count,mappings_count,errors_count,errors_text) VALUES(?,?,?,?,?,?,?)",[(int)$u['id'],$_FILES['file']['name']??'Excel',$cc,$sc,$mc,count($errs),implode("\n",$errs)]);return ['ok'=>true,'companies_count'=>$cc,'schools_count'=>$sc,'mappings_count'=>$mc,'errors'=>$errs];},false,99);
route('GET','/api/school-service/export',function($p,$b,$u){_ssv_need($u,'report');_ssv_tables();$type=$_GET['type']??'inspections';$rows=[];$head=[];if($type==='schools'){$head=['ردیف','کد مدرسه','نام مدرسه','ناحیه آموزشی','نوع مدرسه','شرکت/شرکت‌های مجری','آدرس'];$rows=Db::all("SELECT s.id,s.code,s.name,s.educational_district,s.gender,s.address,GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR '، ') company_names FROM school_service_schools s LEFT JOIN school_service_school_companies sc ON sc.school_id=s.id LEFT JOIN school_service_companies c ON c.id=sc.company_id WHERE s.is_active=1 GROUP BY s.id ORDER BY s.name LIMIT 10000");foreach($rows as $i=>&$r)$r=[$i+1,$r['code'],$r['name'],$r['educational_district'],$r['gender'],$r['company_names'],$r['address']];unset($r);}elseif($type==='companies'){$head=['ردیف','شناسه','نام شرکت','مدیرعامل','موبایل مدیرعامل','تلفن ثابت','آدرس','عرض جغرافیایی','طول جغرافیایی','تعداد مدارس','مدارس ثبت‌شده','تعداد نمایندگان','وضعیت','تکمیل پروفایل'];$rows=Db::all("SELECT c.*,COUNT(DISTINCT sc.school_id) school_count FROM school_service_companies c LEFT JOIN school_service_school_companies sc ON sc.company_id=c.id WHERE c.is_active=1 GROUP BY c.id ORDER BY c.name LIMIT 5000");foreach($rows as $i=>&$r)$r=[$i+1,$r['id'],$r['name'],$r['manager_name'],$r['manager_mobile'],$r['landline_phone']?:$r['phone'],$r['address'],$r['latitude'],$r['longitude'],$r['school_count'],$r['registered_school_count'],$r['representative_count'],$r['status'],((int)$r['profile_complete']?'تکمیل':'ناقص')];unset($r);}else{$head=['ردیف','ناحیه','شرکت','نوع مدرسه','مدرسه','پلاک','نوع خودرو','رنگ خودرو','تخلفات','سرنشین جلو','سرنشین عقب','مجموع سرنشین','نوع راننده','وضعیت گواهی صلاحیت','تاریخ','ساعت','محل ثبت تخلف','توضیحات','بازرس'];$rows=Db::all("SELECT i.*,s.name school_name,c.name company_name,TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,''))) inspector_name FROM school_service_inspections i LEFT JOIN school_service_schools s ON s.id=i.school_id LEFT JOIN school_service_companies c ON c.id=i.company_id LEFT JOIN users u ON u.id=i.inspector_user_id ORDER BY i.id DESC LIMIT 20000");foreach($rows as $r){$vs=Db::all("SELECT v.title FROM school_service_inspection_violations x JOIN school_service_violation_types v ON v.id=x.violation_type_id WHERE x.inspection_id=?",[(int)$r['id']]);$rows2[]=[count($rows2??[])+1,$r['educational_district'],$r['company_name'],$r['school_gender'],$r['school_name'],trim(($r['plate_three']??'').' '.($r['plate_letter']??'').' '.($r['plate_two']??'').' ایران '.($r['plate_region_code']??'')),$r['vehicle_type'],$r['vehicle_color'],implode('، ',array_column($vs,'title')),$r['passenger_front_count']??0,$r['passenger_rear_count']??0,($r['passenger_count']??((int)($r['passenger_front_count']??0)+(int)($r['passenger_rear_count']??0))),$r['driver_gender'],$r['certificate_status'],$r['violation_date'],$r['violation_time'],$r['location_text'],$r['description'],$r['inspector_name']];}$rows=$rows2??[];}$xw=new XlsxWriter($head);foreach($rows as $row)$xw->addRow($row);$xw->output('سرویس_مدارس_'.$type.'.xlsx','سرویس مدارس');},false,99);
route('GET','/api/school-service/companies-page',function($p,$b,$u){
  _ssv_need($u,'view');_ssv_tables();$page=max(1,(int)($_GET['page']??1));$size=max(10,min(100,(int)($_GET['page_size']??25)));
  $q=_ssv_norm($_GET['search']??'');$where=['c.is_active=1'];$args=[];
  if($q!==''){$where[]='(c.name LIKE ? OR c.manager_name LIKE ? OR c.manager_mobile LIKE ?)';array_push($args,'%'.$q.'%','%'.$q.'%','%'. _ssv_en($q).'%');}
  $profile=(string)($_GET['profile']??'');if(in_array($profile,['0','1'],true)){$where[]='c.profile_complete=?';$args[]=(int)$profile;}
  $w=implode(' AND ',$where);
  $sortColumns=['name'=>'c.name','manager'=>'c.manager_name','mobile'=>'c.manager_mobile','phone'=>'COALESCE(c.landline_phone,c.phone)','schools'=>'school_count','registered'=>'c.registered_school_count','representatives'=>'c.representative_count','status'=>'c.status','profile'=>'c.profile_complete'];
  $sortExpr=$sortColumns[(string)($_GET['sort_by']??'name')]??'c.name';$dir=strtolower((string)($_GET['sort_dir']??'asc'))==='desc'?'DESC':'ASC';
  $total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_companies c WHERE $w",$args)['n']??0);
  $rows=Db::all("SELECT c.id,c.name,c.manager_name,c.manager_mobile,c.landline_phone,c.phone,c.address,c.latitude,c.longitude,c.registered_school_count,c.representative_count,c.status,c.profile_complete,c.is_active,COUNT(DISTINCT sc.school_id) school_count FROM school_service_companies c LEFT JOIN school_service_school_companies sc ON sc.company_id=c.id WHERE $w GROUP BY c.id ORDER BY $sortExpr $dir,c.id DESC LIMIT $size OFFSET ".(($page-1)*$size),$args);
  return ['items'=>$rows,'page'=>$page,'page_size'=>$size,'total'=>$total,'pages'=>max(1,(int)ceil($total/$size))];
});
route('GET','/api/school-service/schools-page',function($p,$b,$u){
  _ssv_need($u,'view');_ssv_tables();_ssv_autoseed_schools();$page=max(1,(int)($_GET['page']??1));$size=max(10,min(100,(int)($_GET['page_size']??25)));
  $q=_ssv_norm($_GET['search']??'');$district=_ssv_district_key($_GET['district']??'');$where=['1=1'];$args=[];
  if($q!==''){$where[]='(s.name LIKE ? OR s.code LIKE ?)';$args[]='%'.$q.'%';$args[]='%'.$q.'%';}
  if($district!==''){$where[]=_ssv_district_sql('s.educational_district').'=?';$args[]=_ssv_district_normalized($district);}
  $w=implode(' AND ',$where);
  $sortColumns=['name'=>'s.name','code'=>'s.code','district'=>'s.educational_district','gender'=>'s.gender','company'=>'company_names','location'=>'s.location_registered_at'];
  $sortExpr=$sortColumns[(string)($_GET['sort_by']??'name')]??'s.name';$dir=strtolower((string)($_GET['sort_dir']??'asc'))==='desc'?'DESC':'ASC';
  $total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_schools s WHERE $w",$args)['n']??0);
  $rows=Db::all("SELECT s.id,s.code,s.name,s.educational_district,s.gender,s.address,s.latitude,s.longitude,s.location_registered_at,s.is_active,GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR ', ') company_names FROM school_service_schools s LEFT JOIN school_service_school_companies sc ON sc.school_id=s.id LEFT JOIN school_service_companies c ON c.id=sc.company_id WHERE $w GROUP BY s.id ORDER BY $sortExpr $dir,s.id DESC LIMIT $size OFFSET ".(($page-1)*$size),$args);
  return ['items'=>$rows,'page'=>$page,'page_size'=>$size,'total'=>$total,'pages'=>max(1,(int)ceil($total/$size))];
});
$ssvInspectionPage=function($p,$b,$u){
  _ssv_need($u,'view');_ssv_tables();
  $page=max(1,(int)($_GET['page']??1));$size=max(10,min(100,(int)($_GET['page_size']??25)));
  $q=_ssv_norm($_GET['search']??'');
  $field=(string)($_GET['search_field']??'all');
  if(!in_array($field,['all','school','company','plate','inspector'],true))$field='all';
  $where=['1=1'];$args=[];
  if($q!==''){
    $plateQ=preg_replace('/[\s\-]+/u','',_ssv_en($q));
    $lookups=[
      'school'=>['s.name LIKE ?',['%'.$q.'%']],
      'company'=>['c.name LIKE ?',['%'.$q.'%']],
      'inspector'=>["TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,''))) LIKE ?",['%'.$q.'%']],
      'plate'=>['(CONCAT(i.plate_three,i.plate_letter,i.plate_two,i.plate_region_code) LIKE ? OR CONCAT(i.plate_two,i.plate_letter,i.plate_three,i.plate_region_code) LIKE ?)',['%'.$plateQ.'%','%'.$plateQ.'%']]
    ];
    if($field==='all'){
      $where[]='(s.name LIKE ? OR c.name LIKE ? OR i.location_text LIKE ? OR CONCAT(i.plate_three,i.plate_letter,i.plate_two,i.plate_region_code) LIKE ? OR CONCAT(i.plate_two,i.plate_letter,i.plate_three,i.plate_region_code) LIKE ? OR TRIM(CONCAT(COALESCE(u.first_name,\'\'),\' \',COALESCE(u.last_name,\'\'))) LIKE ?)';
      array_push($args,'%'.$q.'%','%'.$q.'%','%'.$q.'%','%'.$plateQ.'%','%'.$plateQ.'%','%'.$q.'%');
    }else{
      $where[]=$lookups[$field][0];array_push($args,...$lookups[$field][1]);
    }
  }
  foreach(['plate_two','plate_letter','plate_three','plate_region_code'] as $segment){
    $value=_ssv_norm(_ssv_en($_GET[$segment]??''));
    if($segment!=='plate_letter')$value=preg_replace('/\D/','',$value);
    if($value!==''){$where[]="i.$segment LIKE ?";$args[]='%'.$value.'%';}
  }
  $district=_ssv_norm($_GET['district']??'');
  if($district!==''){$where[]=_ssv_district_sql('i.educational_district').'=?';$args[]=_ssv_district_normalized($district);}
  foreach(['date_from'=>'>=','date_to'=>'<='] as $key=>$operator){
    $date=_ssv_en(_ssv_norm($_GET[$key]??''));
    if(preg_match('/^1[34]\d{2}\/(?:0[1-9]|1[0-2])\/(?:0[1-9]|[12]\d|3[01])$/',$date)){$where[]="i.violation_date $operator ?";$args[]=$date;}
  }
  $photo=(string)($_GET['photo_filter']??'');
  if($photo==='yes')$where[]='EXISTS(SELECT 1 FROM school_service_inspection_photos p WHERE p.inspection_id=i.id)';
  if($photo==='no')$where[]='NOT EXISTS(SELECT 1 FROM school_service_inspection_photos p WHERE p.inspection_id=i.id)';
  $joins='LEFT JOIN school_service_schools s ON s.id=i.school_id LEFT JOIN school_service_companies c ON c.id=i.company_id LEFT JOIN users u ON u.id=i.inspector_user_id';
  $sortColumns=['school'=>'s.name','company'=>'c.name','plate'=>'CONCAT(i.plate_two,i.plate_letter,i.plate_three,i.plate_region_code)','inspector'=>"TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,'')))",'violations'=>'(SELECT COUNT(*) FROM school_service_inspection_violations iv WHERE iv.inspection_id=i.id)','date'=>'i.violation_date','photos'=>'(SELECT COUNT(*) FROM school_service_inspection_photos ip WHERE ip.inspection_id=i.id)','id'=>'i.id'];
  $sortBy=(string)($_GET['sort_by']??'date');$sortExpr=$sortColumns[$sortBy]??$sortColumns['date'];
  $sortDir=strtolower((string)($_GET['sort_dir']??'desc'))==='asc'?'ASC':'DESC';
  $w=implode(' AND ',$where);
  if(($_SERVER['REQUEST_METHOD']??'GET')==='POST'){
    _ssv_need($u,'report');
    foreach(['date_from','date_to'] as $key){
      $value=_ssv_en(_ssv_norm($_GET[$key]??''));
      if($value!==''&&!preg_match('/^1[34]\d{2}\/(?:0[1-9]|1[0-2])\/(?:0[1-9]|[12]\d|3[01])$/',$value))Http::error('تاریخ شمسی نامعتبر است.',422);
    }
    $from=_ssv_en(_ssv_norm($_GET['date_from']??''));$to=_ssv_en(_ssv_norm($_GET['date_to']??''));
    if($from!==''&&$to!==''&&strcmp($from,$to)>0)Http::error('بازه تاریخ نامعتبر است.',422);
    // Exact approved template only; the original DOCX is supplied by the browser.
    require_once __DIR__.'/SchoolInspectionDocx.php';
    $encoded=$b['template_base64']??null;
    if(!is_string($encoded)||strlen($encoded)>370000)Http::error('قالب رسمی فرم را انتخاب کنید.',422);
    $template=base64_decode($encoded,true);
    if(!is_string($template)||!SchoolInspectionDocx::validTemplate($template))Http::error('فایل باید دقیقاً قالب اصلی FR-059-297.docx باشد.',422);
    // One bounded query; never export only the currently displayed plate groups.
    $rows=Db::all("SELECT i.*,s.name school_name,c.name company_name,TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,''))) inspector_name FROM school_service_inspections i $joins WHERE $w ORDER BY $sortExpr $sortDir,i.id DESC LIMIT 2001",$args);
    if(count($rows)>2000)Http::error('بیش از ۲۰۰۰ بازدید مطابق فیلتر است؛ بازه را محدود کنید. هیچ خروجی ناقصی ایجاد نشد.',422);
    if(!$rows)Http::error('بازدیدی مطابق فیلتر یافت نشد.',422);
    $violations=[];
    foreach(array_chunk(array_column($rows,'id'),250) as $ids){
      $marks=implode(',',array_fill(0,count($ids),'?'));
      foreach(Db::all("SELECT x.inspection_id,v.title FROM school_service_inspection_violations x JOIN school_service_violation_types v ON v.id=x.violation_type_id WHERE x.inspection_id IN ($marks)",$ids) as $v)$violations[(string)$v['inspection_id']][]=$v['title'];
    }
    foreach($rows as &$row)$row['violations']=$violations[(string)$row['id']]??[];unset($row);
    try{$output=SchoolInspectionDocx::build($template,$rows);}catch(Throwable $e){error_log('school inspection DOCX: '.$e->getMessage());Http::error('ساخت فایل Word ناموفق بود.',500);}
    header('Content-Type: application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    header('Content-Disposition: attachment; filename="FR-059-297.docx"');
    header('Cache-Control: private, no-store');header('X-Content-Type-Options: nosniff');
    header('Content-Length: '.strlen($output));echo $output;exit;
  }
  if(($_GET['group_by_plate']??'')==='1'){
    // Unknown/incomplete plates stay separate; never merge unrelated visits.
    $plateKey="CASE WHEN TRIM(COALESCE(i.plate_two,''))='' OR TRIM(COALESCE(i.plate_three,''))='' OR TRIM(COALESCE(i.plate_region_code,''))='' THEN CONCAT('unknown:',i.id) ELSE CONCAT_WS('|',TRIM(i.plate_two),TRIM(COALESCE(i.plate_letter,'')),TRIM(i.plate_three),TRIM(i.plate_region_code)) END";
    $groupSql="SELECT MAX(i.id) last_id,COUNT(*) inspection_count FROM school_service_inspections i $joins WHERE $w GROUP BY $plateKey";
    $total=(int)(Db::one("SELECT COUNT(*) n FROM ($groupSql) grouped",$args)['n']??0);
    $groupSort=$sortBy==='visits'?'g.inspection_count':$sortExpr;
    $rows=Db::all("SELECT i.*,s.name school_name,c.name company_name,TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,''))) inspector_name,g.inspection_count FROM ($groupSql) g JOIN school_service_inspections i ON i.id=g.last_id $joins ORDER BY $groupSort $sortDir,i.id DESC LIMIT $size OFFSET ".(($page-1)*$size),$args);
    foreach($rows as &$rr)$rr['plate']=trim(($rr['plate_three']??'').' '.($rr['plate_letter']??'').' '.($rr['plate_two']??'').' ایران '.($rr['plate_region_code']??''));unset($rr);
    return ['items'=>$rows,'page'=>$page,'page_size'=>$size,'total'=>$total,'pages'=>max(1,(int)ceil($total/$size)),'grouped_by_plate'=>true];
  }
  $total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_inspections i $joins WHERE $w",$args)['n']??0);
  $rows=Db::all("SELECT i.*,s.name school_name,c.name company_name,TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,''))) inspector_name,
    (SELECT COUNT(*) FROM school_service_inspection_photos p WHERE p.inspection_id=i.id) photo_count
    FROM school_service_inspections i $joins WHERE $w ORDER BY $sortExpr $sortDir,i.id DESC LIMIT $size OFFSET ".(($page-1)*$size),$args);
  foreach($rows as &$rr){
    $rr['plate']=trim(($rr['plate_three']??'').' '.($rr['plate_letter']??'').' '.($rr['plate_two']??'').' ایران '.($rr['plate_region_code']??''));
    $rr['violations']=array_column(Db::all("SELECT v.title FROM school_service_inspection_violations x JOIN school_service_violation_types v ON v.id=x.violation_type_id WHERE x.inspection_id=?",[(int)$rr['id']]),'title');
  }unset($rr);
  return ['items'=>$rows,'page'=>$page,'page_size'=>$size,'total'=>$total,'pages'=>max(1,(int)ceil($total/$size))];
};
route('GET','/api/school-service/inspections-page',$ssvInspectionPage);
route('POST','/api/school-service/inspections-docx',$ssvInspectionPage);
route('GET','/api/school-service/inspections-plate-history',function($p,$b,$u){
  _ssv_need($u,'view');_ssv_tables();
  $page=max(1,(int)($_GET['page']??1));$size=max(5,min(100,(int)($_GET['page_size']??20)));
  $segments=[];
  foreach(['plate_two','plate_letter','plate_three','plate_region_code'] as $key){
    $value=_ssv_norm(_ssv_en($_GET[$key]??''));
    if($key!=='plate_letter')$value=preg_replace('/\D/','',$value);
    $segments[]=$value;
  }
  $where=[];$args=[];
  if($segments[0]!==''&&$segments[2]!==''&&$segments[3]!==''){
    foreach(['plate_two','plate_letter','plate_three','plate_region_code'] as $index=>$key){$where[]="TRIM(COALESCE(i.$key,''))=?";$args[]=$segments[$index];}
  }else{
    $id=(int)($_GET['inspection_id']??0);
    if($id<1)Http::error('پلاک یا شناسه بازدید نامعتبر است',422);
    $where[]='i.id=?';$args[]=$id;
  }
  $w=implode(' AND ',$where);
  $total=(int)(Db::one("SELECT COUNT(*) n FROM school_service_inspections i WHERE $w",$args)['n']??0);
  $rows=Db::all("SELECT i.id,i.violation_date,i.violation_time,i.location_text,i.latitude,i.longitude,i.description,i.educational_district,s.name school_name,c.name company_name,TRIM(CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,''))) inspector_name FROM school_service_inspections i LEFT JOIN school_service_schools s ON s.id=i.school_id LEFT JOIN school_service_companies c ON c.id=i.company_id LEFT JOIN users u ON u.id=i.inspector_user_id WHERE $w ORDER BY i.violation_date DESC,i.violation_time DESC,i.id DESC LIMIT $size OFFSET ".(($page-1)*$size),$args);
  return ['items'=>$rows,'total'=>$total,'page'=>$page,'pages'=>max(1,(int)ceil($total/$size))];
});
route('GET','/api/school-service/config',function($p,$b,$u){_ssv_need($u,'view');_ssv_tables();if(!_ssv_perm($u,'edit'))Http::error('دسترسی مدیریت تنظیمات ندارید',403);return ['districts'=>Db::all("SELECT * FROM school_service_districts ORDER BY sort_order,id"),'vehicle_types'=>Db::all("SELECT * FROM school_service_vehicle_types ORDER BY sort_order,id"),'vehicle_colors'=>Db::all("SELECT * FROM school_service_vehicle_colors ORDER BY sort_order,id")];});
route('POST','/api/school-service/config',function($p,$b,$u){_ssv_need($u,'edit');_ssv_tables();$type=(string)($b['type']??'');$title=_ssv_norm($b['title']??'');if(!in_array($type,['district','vehicle_type','vehicle_color'],true)||$title==='')Http::error('نوع یا عنوان تنظیم نامعتبر است',422);if($type==='district'){$title=_ssv_district_key($title);if(!_ssv_valid_district($title))Http::error('ناحیه فقط می‌تواند یکی از مقادیر رسمی ۱ تا ۷ یا تبادکان باشد.',422);} $table=['district'=>'school_service_districts','vehicle_type'=>'school_service_vehicle_types','vehicle_color'=>'school_service_vehicle_colors'][$type];Db::run("INSERT INTO $table(title,sort_order) VALUES(?,?) ON DUPLICATE KEY UPDATE is_active=1",[$title,(int)($b['sort_order']??99)]);return ['ok'=>true];});
route('DELETE','/api/school-service/config',function($p,$b,$u){_ssv_need($u,'edit');_ssv_tables();$type=(string)($_GET['type']??'');$id=(int)($_GET['id']??0);$table=['district'=>'school_service_districts','vehicle_type'=>'school_service_vehicle_types','vehicle_color'=>'school_service_vehicle_colors'][$type]??'';if(!$table||!$id)Http::error('تنظیم نامعتبر است',422);Db::run("UPDATE $table SET is_active=0 WHERE id=?",[$id]);return ['ok'=>true];});
route('GET','/api/school-service/permissions',function($p,$b,$u){_ssv_need($u,'view');_ssv_tables();if(empty($u['is_admin']) && !in_array(($u['role_title']??''),['مدیر کل','رییس اداره بازرسی','نیروی اداری ارشد'],true))Http::error('فقط مدیر سامانه می‌تواند دسترسی‌ها را مدیریت کند.',403);$rows=Db::all("SELECT r.id,r.title,r.level,COALESCE(p.can_view,0) can_view,COALESCE(p.can_create,0) can_create,COALESCE(p.can_edit,0) can_edit,COALESCE(p.can_delete,0) can_delete,COALESCE(p.can_import,0) can_import,COALESCE(p.can_report,0) can_report FROM roles r LEFT JOIN school_service_permissions p ON p.role_id=r.id ORDER BY r.level,r.title");return ['items'=>$rows];});
route('POST','/api/school-service/permissions/{role_id}',function($p,$b,$u){_ssv_need($u,'view');_ssv_tables();if(empty($u['is_admin']) && !in_array(($u['role_title']??''),['مدیر کل','رییس اداره بازرسی','نیروی اداری ارشد'],true))Http::error('فقط مدیر سامانه می‌تواند دسترسی‌ها را مدیریت کند.',403);$rid=(int)$p['role_id'];if(!Db::one("SELECT id FROM roles WHERE id=?",[$rid]))Http::error('سمت نامعتبر است',422);$vals=[];foreach(['view','create','edit','delete','import','report'] as $k)$vals[$k]=!empty($b['can_'.$k])?1:0;Db::run("INSERT INTO school_service_permissions(role_id,can_view,can_create,can_edit,can_delete,can_import,can_report) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE can_view=VALUES(can_view),can_create=VALUES(can_create),can_edit=VALUES(can_edit),can_delete=VALUES(can_delete),can_import=VALUES(can_import),can_report=VALUES(can_report)",[$rid,$vals['view'],$vals['create'],$vals['edit'],$vals['delete'],$vals['import'],$vals['report']]);return ['ok'=>true];},false,99);


// This family includes helper functions called by core school-service routes.
// Keep full registration for CLI/installation consumers of routes.php.
$schoolModulePath=$GLOBALS['KHATYAR_HTTP_ROUTE_PATH']??null;
if($schoolModulePath===null||$schoolModulePath==='/api/school-service'||str_starts_with($schoolModulePath,'/api/school-service/')){
  foreach(['school_service_routes_extra.php','school_service_sepand.php'] as $schoolModule){
    try{
      if(!is_file(__DIR__.'/'.$schoolModule))throw new RuntimeException('Module not installed');
      require_once __DIR__.'/'.$schoolModule;
    }catch(Throwable $e){
      error_log('school-service module unavailable: '.$schoolModule.' '.get_class($e));
      // Preserve CLI registration and keep unrelated API families available.
      if($schoolModulePath!==null)Http::error('ماژول سرویس مدارس موقتاً در دسترس نیست',503);
    }
  }
}
unset($schoolModulePath,$schoolModule);

// BEGIN CLIENT CRASH REPORTS
/** Authenticated Android/PWA diagnostic reports. Never retain the raw request body. */
class CrashReports {
  static function clean($value,$limit=6000) {
    $text=is_scalar($value)?(string)$value:'';
    $text=preg_replace('/Bearer\s+[^\s"\'<>]+/i','Bearer [redacted]',$text);
    $text=preg_replace('/((?:password|authorization|access_token|refresh_token|token|secret|api_key)["\']?\s*[:=]\s*["\']?)[^\s&"\',}]+/i','$1[redacted]',$text);
    return mb_substr($text,0,$limit);
  }
  static function payload($body) {
    if(!is_array($body))Http::error('گزارش معتبر نیست',422);
    $encoded=json_encode($body,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE);
    if(strlen($encoded)>65536)Http::error('حجم گزارش بیش از ۶۴ کیلوبایت است',413);
    $id=(string)($body['id']??'');
    if(!preg_match('/^[A-Za-z0-9_-]{1,96}$/',$id))Http::error('شناسه گزارش معتبر نیست',422);
    $out=['id'=>$id];
    foreach(['message'=>6000,'stack'=>12000,'component_stack'=>6000,'route'=>160,'platform'=>30,'app_version'=>60,'build_version'=>60,'android_version'=>60,'device_model'=>160,'manufacturer'=>100,'type'=>40] as $field=>$limit)$out[$field]=self::clean($body[$field]??'', $limit);
    if(trim($out['message'])==='')Http::error('شرح خطا الزامی است',422);
    $out['fatal']=!empty($body['fatal']);
    // Headers, request bodies, last_api and client-selected user_id are deliberately excluded.
    return $out;
  }
  static function schema() {
    Db::run("CREATE TABLE IF NOT EXISTS client_crash_reports (
      id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id INT NOT NULL,
      client_id VARCHAR(96) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
      payload_json MEDIUMTEXT NOT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE KEY user_client_report(user_id,client_id),INDEX user_report_time(user_id,created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  }
  static function save($body,$user) {
    $data=self::payload($body);self::schema();$uid=(int)$user['id'];
    $existing=Db::one('SELECT id FROM client_crash_reports WHERE user_id=? AND client_id=?',[$uid,$data['id']]);
    if($existing)return ['ok'=>true,'id'=>(int)$existing['id'],'duplicate'=>true];
    $count=Db::one('SELECT COUNT(*) n FROM client_crash_reports WHERE user_id=? AND created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE)',[$uid]);
    if((int)($count['n']??0)>=30)Http::error('تعداد گزارش‌ها زیاد است؛ چند دقیقه بعد تلاش کنید',429);
    Db::run('INSERT INTO client_crash_reports(user_id,client_id,payload_json) VALUES(?,?,?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',[$uid,$data['id'],json_encode($data,JSON_UNESCAPED_UNICODE|JSON_INVALID_UTF8_SUBSTITUTE)]);
    $row=Db::one('SELECT id FROM client_crash_reports WHERE user_id=? AND client_id=?',[$uid,$data['id']]);
    if(!$row)Http::error('ذخیره گزارش تأیید نشد',500);
    return ['ok'=>true,'id'=>(int)$row['id'],'duplicate'=>false];
  }
}
route('POST','/api/crash-reports',fn($p,$b,$u)=>CrashReports::save($b,$u));
// END CLIENT CRASH REPORTS
