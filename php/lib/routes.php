<?php
require_once __DIR__.'/AttendanceGate.php';
require_once __DIR__.'/GpsWorkIntervals.php';
require_once __DIR__.'/Seniority.php';
require_once __DIR__.'/SeniorityPeriods.php';
// ============ ØªØ¹Ø±ÛŒÙ Ù‡Ù…Ù‡Ù” Ù…Ø³ÛŒØ±Ù‡Ø§ÛŒ API ============
const ADMIN = 3; // Ø³Ø·Ø­ Û³ Ùˆ Ø¨Ø§Ù„Ø§ØªØ± = Ù…Ø¯ÛŒØ±ÛŒØªÛŒ
// Ø§Ø² Ø§ÛŒÙ† Ù†Ø³Ø®Ù‡ Ø¨Ù‡ Ø¨Ø¹Ø¯ØŒ Ø¨Ù‡â€ŒØ¯Ø±Ø®ÙˆØ§Ø³Øª Ú©Ø§Ø±ÙØ±Ù…Ø§ØŒ Ø´Ù…Ø§Ø±Ù‡Ù” Ù†Ø³Ø®Ù‡Ù” Ø³Ø§ÛŒØª Ùˆ Ø§Ù¾ Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯ Ùˆ Ù†Ø§Ù… ÙØ§ÛŒÙ„ Ø²ÛŒÙ¾ Ù¾Ø±ÙˆÚ˜Ù‡
// Ù‡Ù…ÛŒØ´Ù‡ ÛŒÚ©Ø³Ø§Ù† Ùˆ Ù‡Ù…Ø§Ù‡Ù†Ú¯ Ù†Ú¯Ù‡ Ø¯Ø§Ø´ØªÙ‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯ (Ø¨Ù‡â€ŒØ¬Ø§ÛŒ Ø¯Ùˆ Ø´Ù…Ø§Ø±Ù†Ø¯Ù‡Ù” Ø¬Ø¯Ø§Ú¯Ø§Ù†Ù‡ Ù…Ø«Ù„ Ù‚Ø¨Ù„).
const SITE_VERSION = '2.0.48';   // Ù†Ø³Ø®Ù‡Ù” Ø³Ø§ÛŒØª â€” Ù‡Ù…ÛŒØ´Ù‡ Ø¨Ø§ Ù†Ø³Ø®Ù‡Ù” Ø§Ù¾ Ùˆ Ù†Ø§Ù… ÙØ§ÛŒÙ„ Ù¾Ø±ÙˆÚ˜Ù‡ ÛŒÚ©ÛŒ Ø§Ø³Øª
const APP_VERSION = '2.0.48'; // Ù†Ø³Ø®Ù‡Ù” Ø§Ù¾ Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯ â€” Ø¨Ø§ Ù‡Ø± ØªØºÛŒÛŒØ± Ø§ÙØ²Ø§ÛŒØ´ Ù…ÛŒâ€ŒÛŒØ§Ø¨Ø¯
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
route('GET', '/api/admin/radio/metrics', static function($p,$b,$u) {
  // The shared API bootstrap validates the bearer token and its current, non-revoked session.
  // Keep this endpoint stricter than the generic admin level gate: only the admin role flag.
  if ((int)($u['is_admin'] ?? 0) !== 1) Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ù…Ø¯ÛŒØ±ÛŒØªÛŒ Ù„Ø§Ø²Ù… Ø§Ø³Øª',403);
  try {
    require_once __DIR__.'/RadioV2Metrics.php';
    return ['ok'=>true,'metrics'=>RadioV2Metrics::snapshot()];
  } catch (Throwable $error) {
    error_log('radio metrics snapshot failed: '.$error->getMessage());
    Http::error('Ø¯Ø±ÛŒØ§ÙØª Ù¾Ø§ÛŒØ´ Ø±Ø§Ø¯ÛŒÙˆ Ù…ÙˆÙ‚ØªØ§Ù‹ Ù…Ù…Ú©Ù† Ù†ÛŒØ³Øª',503);
  }
}, false, 3);

route('GET', '/api/admin/mobile-config/monitoring', static function($p,$b,$u) {
  if(empty($u['is_admin']))Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ù…Ø¯ÛŒØ±ÛŒØªÛŒ Ù„Ø§Ø²Ù… Ø§Ø³Øª',403);
  require_once __DIR__.'/RadioV2Metrics.php';
  $retention=Db::all("SELECT started_at,finished_at,status,table_name,deleted_rows,duration_ms,error_code FROM database_log_retention_runs ORDER BY id DESC LIMIT 100");
  return ['metrics'=>RadioV2Metrics::snapshot(),'retention_runs'=>$retention];
}, false, 3);




/* Phase 7.8 â€” Ø²Ù…Ø§Ù† ÙˆØ§Ù‚Ø¹ÛŒ Ø«Ø¨Øª Ú©Ù„Ø§ÛŒÙ†Øª Ø¨Ø±Ø§ÛŒ Ø¹Ù…Ù„ÛŒØ§Øª Ø¢ÙÙ„Ø§ÛŒÙ†/Ø¢Ù†Ù„Ø§ÛŒÙ† */
function _app_en_digits($s){
  $fa = ['Û°'=>'0','Û±'=>'1','Û²'=>'2','Û³'=>'3','Û´'=>'4','Ûµ'=>'5','Û¶'=>'6','Û·'=>'7','Û¸'=>'8','Û¹'=>'9','Ù '=>'0','Ù¡'=>'1','Ù¢'=>'2','Ù£'=>'3','Ù¤'=>'4','Ù¥'=>'5','Ù¦'=>'6','Ù§'=>'7','Ù¨'=>'8','Ù©'=>'9'];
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
    if(!$identity['web_idle'])Http::error('Ø§ÛŒØ¬Ø§Ø¯ Ù†Ø´Ø³Øª Ø§Ù…Ù† Ù…Ø±ÙˆØ±Ú¯Ø± Ù…Ù…Ú©Ù† Ù†ÛŒØ³ØªØ› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.',503);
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
  if ($origin === '' || $expected === '' || !in_array($origin, [$expected, 'https://admin.yousefipour.ir'], true)) Http::error('Ù…Ø¨Ø¯Ø£ Ø¯Ø±Ø®ÙˆØ§Ø³Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 403);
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

// Ø§Ø¹ØªØ¨Ø§Ø±Ø³Ù†Ø¬ÛŒ Ù…Ø®ØªØµØ§Øª Ø¬ØºØ±Ø§ÙÛŒØ§ÛŒÛŒ
function _ssv_require_inspection_core($b){
  if(!is_array($b)) Http::error('Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¨Ø§Ø²Ø¯ÛŒØ¯ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',422);
  $schoolId=(int)($b['school_id']??0);
  if($schoolId<=0) Http::error('Ø§Ù†ØªØ®Ø§Ø¨ Ù…Ø¯Ø±Ø³Ù‡ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.',422);
  $school=Db::one("SELECT id,latitude,longitude FROM school_service_schools WHERE id=? AND is_active=1",[$schoolId]);
  if(!$school) Http::error('Ù…Ø¯Ø±Ø³Ù‡ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ù…Ø¹ØªØ¨Ø± ÛŒØ§ ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª.',422);
  $dg=trim((string)($b['driver_gender']??''));
  if(!in_array($dg,['Ø®Ø§Ù†Ù…','Ø¢Ù‚Ø§'],true)) Http::error('Ø¬Ù†Ø³ÛŒØª Ø±Ø§Ù†Ù†Ø¯Ù‡ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.',422);
  foreach(['passenger_front_count','passenger_rear_count'] as $k){
    if(!array_key_exists($k,$b) || trim((string)$b[$k])==='') Http::error('ØªØ¹Ø¯Ø§Ø¯ Ø³Ø±Ù†Ø´ÛŒÙ† Ø¬Ù„Ùˆ Ùˆ Ø¹Ù‚Ø¨ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.',422);
    $v=_digits_only($b[$k]); if($v==='' || !preg_match('/^\\d+$/',$v)) Http::error('ØªØ¹Ø¯Ø§Ø¯ Ø³Ø±Ù†Ø´ÛŒÙ† Ø¬Ù„Ùˆ Ùˆ Ø¹Ù‚Ø¨ Ø¨Ø§ÛŒØ¯ Ø¹Ø¯Ø¯ÛŒ Ùˆ ØµÙØ± ÛŒØ§ Ø¨ÛŒØ´ØªØ± Ø¨Ø§Ø´Ø¯.',422);
  }
  if($school['latitude']===null || $school['longitude']===null) Http::error('Ù…ÙˆÙ‚Ø¹ÛŒØª Ù…Ú©Ø§Ù†ÛŒ Ù…Ø¯Ø±Ø³Ù‡ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³ØªØ› Ø§Ø¨ØªØ¯Ø§ Ù…ÙˆÙ‚Ø¹ÛŒØª Ù…Ø¯Ø±Ø³Ù‡ Ø±Ø§ Ø«Ø¨Øª Ú©Ù†ÛŒØ¯.',422);
  $useSchool=!empty($b['use_school_location']);
  $loc=trim((string)($b['location_text']??''));
  if($useSchool){ return; }
  if($loc==='') Http::error('Ù…Ø­Ù„ Ø¨Ø§Ø²Ø¯ÛŒØ¯ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.',422);
  if(!isset($b['latitude'],$b['longitude']) || !is_numeric($b['latitude']) || !is_numeric($b['longitude'])) Http::error('Ù…Ø®ØªØµØ§Øª Ù…Ø­Ù„ Ø¨Ø§Ø²Ø¯ÛŒØ¯ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª.',422);
}

function validGeo($lat, $lng) {
  if ($lat === null && $lng === null) return [null, null];
  $lat = is_numeric($lat) ? (float)$lat : null;
  $lng = is_numeric($lng) ? (float)$lng : null;
  if ($lat === null || $lng === null || $lat < -90 || $lat > 90 || $lng < -180 || $lng > 180)
    Http::error('Ù…Ø®ØªØµØ§Øª Ø¬ØºØ±Ø§ÙÛŒØ§ÛŒÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 400);
  return [$lat, $lng];
}

function _digits_only($v){
  $v = strtr((string)$v, ['Û°'=>'0','Û±'=>'1','Û²'=>'2','Û³'=>'3','Û´'=>'4','Ûµ'=>'5','Û¶'=>'6','Û·'=>'7','Û¸'=>'8','Û¹'=>'9','Ù '=>'0','Ù¡'=>'1','Ù¢'=>'2','Ù£'=>'3','Ù¤'=>'4','Ù¥'=>'5','Ù¦'=>'6','Ù§'=>'7','Ù¨'=>'8','Ù©'=>'9']);
  return preg_replace('/\D+/', '', $v);
}

function _taxi12_plate_norm($value){
  $raw = trim(_app_en_digits((string)$value));
  $raw = str_replace(['ÙŠ','Ùƒ'], ['ÛŒ','Ú©'], $raw);
  if (preg_match('/(\d{2})\s*Øª\s*(\d{3})/u', $raw, $m)) return $m[1].'Øª'.$m[2].'-12';
  $d = _digits_only($raw);
  if (strlen($d) >= 7 && substr($d, -2) === '12') $d = substr($d, 0, 5);
  elseif (strlen($d) >= 7 && substr($d, 0, 2) === '12') $d = substr($d, 2, 5);
  elseif (strlen($d) >= 5) $d = substr($d, 0, 5);
  else return null;
  return substr($d,0,2).'Øª'.substr($d,2,3).'-12';
}
function _fa_digits_str($s){
  return strtr((string)$s, ['0'=>'Û°','1'=>'Û±','2'=>'Û²','3'=>'Û³','4'=>'Û´','5'=>'Ûµ','6'=>'Û¶','7'=>'Û·','8'=>'Û¸','9'=>'Û¹']);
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
    "{$a}Øª{$c}-{$r}", "{$a} Øª {$c}-{$r}", "{$a} Øª {$c} - {$r}", "{$a}Øª{$c}{$r}", "{$a} Øª {$c} {$r}",
    _fa_digits_str("{$a}Øª{$c}-{$r}"), _fa_digits_str("{$a} Øª {$c}-{$r}"), _fa_digits_str("{$a} Øª {$c} - {$r}"), _fa_digits_str("{$a}Øª{$c}{$r}"), _fa_digits_str("{$a} Øª {$c} {$r}"),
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
    fixed_letter VARCHAR(5) NOT NULL DEFAULT 'Øª',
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

/* Phase 7.10 â€” Ø¢Ù…ÙˆØ²Ø´ ÙˆØ§Ù‚Ø¹ÛŒ OCR Ù¾Ù„Ø§Ú© ØªØ§Ú©Ø³ÛŒ Û±Û²/Øª */
function _ensure_plate_training(){
  _ensure_plate_scan_samples();
  // Ø³Ø§Ø®ØªØ§Ø± Ø¬Ø¯ÙˆÙ„ Ù†Ù…ÙˆÙ†Ù‡â€ŒÙ‡Ø§ÛŒ Ù¾Ù„Ø§Ú© Ø¨Ø§ÛŒØ¯ Ø±ÙˆÛŒ Ø¯ÛŒØªØ§Ø¨ÛŒØ³â€ŒÙ‡Ø§ÛŒ Ù‚Ø¯ÛŒÙ…ÛŒ Ù‡Ù… Ú©Ø§Ù…Ù„ Ø´ÙˆØ¯.
  // Ø§Ú¯Ø± Ø¬Ø¯ÙˆÙ„ Ø§Ø² Ù†Ø³Ø®Ù‡â€ŒÙ‡Ø§ÛŒ Ù‚Ø¨Ù„ÛŒ Ù†Ø§Ù‚Øµ Ø³Ø§Ø®ØªÙ‡ Ø´Ø¯Ù‡ Ø¨Ø§Ø´Ø¯ØŒ endpoint Ù…Ø¯ÛŒØ±ÛŒØª Ù†Ù…ÙˆÙ†Ù‡â€ŒÙ‡Ø§ Ù†Ø¨Ø§ÛŒØ¯ 500 Ø¨Ø¯Ù‡Ø¯.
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
    'fixed_letter' => "VARCHAR(5) NOT NULL DEFAULT 'Øª'",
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
    // Ø¢Ù…ÙˆØ²Ø´/Ù¾ÛŒØ´â€ŒØ¨ÛŒÙ†ÛŒ Ù…Ø¨ØªÙ†ÛŒ Ø¨Ø± Python Ø§Ø² Ø³Ø§Ù…Ø§Ù†Ù‡ Ø­Ø°Ù Ø´Ø¯Ù‡ Ø§Ø³ØªØ› ØªØ´Ø®ÛŒØµ Ù¾Ù„Ø§Ú© Ø¨Ù‡â€ŒØ·ÙˆØ±
    // Ú©Ø§Ù…Ù„ Ø±ÙˆÛŒ Ú¯ÙˆØ´ÛŒ (ML Kit) Ø§Ù†Ø¬Ø§Ù… Ù…ÛŒâ€ŒØ´ÙˆØ¯ Ùˆ Ø§ÛŒÙ† Ù†Ù…ÙˆÙ†Ù‡â€ŒÙ‡Ø§ ØµØ±ÙØ§Ù‹ Ø¨Ø±Ø§ÛŒ Ø¨Ø§Ø²Ø¨ÛŒÙ†ÛŒ Ùˆ
    // Ø¢Ø±Ø´ÛŒÙˆ Ù†Ú¯Ù‡Ø¯Ø§Ø±ÛŒ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯.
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

/* ---------------- Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª ---------------- */
// Ù†Ú©ØªÙ‡ Ø¯Ø±Ø¨Ø§Ø±Ù‡Ù” Ù…Ø³ÛŒØ± Ø¯ÙˆÙ… (/api/session/start):
// Ø±ÙˆÛŒ Ø¨Ø±Ø®ÛŒ Ù‡Ø§Ø³Øªâ€ŒÙ‡Ø§/ÙØ§ÛŒØ±ÙˆØ§Ù„â€ŒÙ‡Ø§ÛŒ Ø§Ù…Ù†ÛŒØªÛŒ (WAF)ØŒ Ù…Ø³ÛŒØ±Ù‡Ø§ÛŒÛŒ Ú©Ù‡ Ú©Ù„Ù…Ù‡Ù” Â«loginÂ» Ø±Ø§ Ø¯Ø± Ø®ÙˆØ¯ Ø¯Ø§Ø±Ù†Ø¯
// Ø¨Ù‡â€ŒØ·ÙˆØ± Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ùˆ Ø¨Ø±Ø§ÛŒ Ø¬Ù„ÙˆÚ¯ÛŒØ±ÛŒ Ø§Ø² Ø­Ù…Ù„Ø§Øª brute-force Ù…Ø³Ø¯ÙˆØ¯ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯ Ùˆ ÛŒÚ© ØµÙØ­Ù‡Ù” Ø®Ø·Ø§ÛŒ Û´Û°Û³
// (HTMLØŒ Ù†Ù‡ JSON) Ø¨Ø±Ù…ÛŒâ€ŒÚ¯Ø±Ø¯Ø§Ù†Ù†Ø¯Ø› Ù‡Ù…ÛŒÙ† Ø¨Ø§Ø¹Ø« Ø®Ø·Ø§ÛŒ Â«Ù¾Ø§Ø³Ø® Ø³Ø±ÙˆØ± JSON Ù†ÛŒØ³ØªÂ» Ø¯Ø± Ø§Ù¾ Ù…ÛŒâ€ŒØ´ÙˆØ¯ØŒ Ù‡Ø±Ú†Ù†Ø¯
// Ø®ÙˆØ¯Ù Ú©Ø¯ PHP Ú©Ø§Ù…Ù„Ø§Ù‹ Ø³Ø§Ù„Ù… Ø§Ø³Øª. Ù…Ø³ÛŒØ± Ø¯ÙˆÙ… Ø¨Ø¯ÙˆÙ† Ú©Ù„Ù…Ø§Øª Ø­Ø³Ø§Ø³ (login/auth) Ø§ÛŒÙ† Ù…Ø´Ú©Ù„ Ø±Ø§ Ø¯ÙˆØ±
// Ù…ÛŒâ€ŒØ²Ù†Ø¯. Ù…Ø³ÛŒØ± Ø§ÙˆÙ„ Ø¨Ø±Ø§ÛŒ Ø³Ø§Ø²Ú¯Ø§Ø±ÛŒ Ø¨Ø§ Ù†Ø³Ø®Ù‡â€ŒÙ‡Ø§ÛŒ Ù‚Ø¯ÛŒÙ…ÛŒâ€ŒØªØ± Ø§Ù¾ Ú©Ù‡ Ù‡Ù†ÙˆØ² Ù†ØµØ¨ Ù‡Ø³ØªÙ†Ø¯ Ù†Ú¯Ù‡ Ø¯Ø§Ø´ØªÙ‡ Ø´Ø¯Ù‡.
function _login_method($deviceType) {
  $key = $deviceType === 'android' ? 'app_login_method' : 'web_login_method';
  $fallback = $deviceType === 'android' ? 'password' : 'sms_otp';
  // A broken or partially migrated settings table must not turn the entire
  // login screen into HTTP 500. Invalid *explicit* settings remain an error.
  try { $method = _req_setting($key, $fallback); }
  catch (Throwable $error) {
    error_log('login_method_settings_unavailable key='.$key.' class='.get_class($error));
    // Fail closed: guessing password would bypass an administrator's OTP-only policy.
    Http::error('ØªÙ†Ø¸ÛŒÙ…Ø§Øª ÙˆØ±ÙˆØ¯ Ù…ÙˆÙ‚ØªØ§Ù‹ Ø§Ø² Ø³Ø±ÙˆØ± Ø¯Ø±ÛŒØ§ÙØª Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯Ø› Ù„Ø·ÙØ§Ù‹ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.', 503);
  }
  if ($method === null || $method === '') $method = $fallback;
  if (!in_array($method, ['password', 'sms_otp', 'bale_otp'], true)) Http::error('Ø±ÙˆØ´ ÙˆØ±ÙˆØ¯ ØªÙ†Ø¸ÛŒÙ…â€ŒØ´Ø¯Ù‡ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³ØªØ› Ø¨Ø§ Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡ ØªÙ…Ø§Ø³ Ø¨Ú¯ÛŒØ±ÛŒØ¯.', 503);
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
  // Ù†Ú©ØªÙ‡Ù” Ø­ÛŒØ§ØªÛŒ: Ú†ÙˆÙ† Ø¨Ø¯Ù†Ù‡Ù” ÙˆØ±ÙˆØ¯ Ø§Ú©Ù†ÙˆÙ† Ø¨Ù‡â€ŒØ¬Ø§ÛŒ JSON Ø¨Ø§ ÙØ±Ù… urlencoded Ø§Ø±Ø³Ø§Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯ (Ø¨Ø±Ø§ÛŒ Ø¯ÙˆØ±Ø²Ø¯Ù†
  // Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ WAF)ØŒ Ù‡Ù…Ù‡Ù” Ù…Ù‚Ø§Ø¯ÛŒØ± Ø±Ø´ØªÙ‡â€ŒØ§ÛŒ Ù‡Ø³ØªÙ†Ø¯ â€” ÛŒØ¹Ù†ÛŒ JS Ù…Ù‚Ø¯Ø§Ø± boolean Ù…Ø«Ù„ false Ø±Ø§ Ø¨Ù‡ Ø±Ø´ØªÙ‡Ù”
  // ØºÛŒØ±Ø®Ø§Ù„ÛŒÙ "false" ØªØ¨Ø¯ÛŒÙ„ Ù…ÛŒâ€ŒÚ©Ù†Ø¯ Ú©Ù‡ Ø¯Ø± PHP Ø¨Ø§ !empty() Ø¨Ù‡â€ŒØ§Ø´ØªØ¨Ø§Ù‡ Â«trueÂ» Ø´Ù…Ø±Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯. Ø¨Ø¯ÙˆÙ†
  // Ø§ÛŒÙ† Ù†Ø±Ù…Ø§Ù„â€ŒØ³Ø§Ø²ÛŒØŒ Ø¨Ø±Ø±Ø³ÛŒâ€ŒÙ‡Ø§ÛŒ Ø§Ù…Ù†ÛŒØªÛŒ Ø²ÛŒØ± (VPN/Ø­Ø§Ù„Øª ØªÙˆØ³Ø¹Ù‡â€ŒØ¯Ù‡Ù†Ø¯Ù‡/GPS) Ø­ØªÛŒ ÙˆÙ‚ØªÛŒ Ù‡Ù…Ù‡â€ŒÚ†ÛŒØ² Ø³Ø§Ù„Ù…
  // Ø§Ø³Øª Ù‡Ù… Ø¨Ù‡â€ŒØ§Ø´ØªØ¨Ø§Ù‡ ÙˆØ±ÙˆØ¯ Ø±Ø§ Ù…Ø³Ø¯ÙˆØ¯ Ù…ÛŒâ€ŒÚ©Ø±Ø¯Ù†Ø¯. ØªØ§Ø¨Ø¹ Ú©Ù…Ú©ÛŒ Ø²ÛŒØ± Ø±Ø´ØªÙ‡â€ŒÙ‡Ø§ÛŒ "false"/"0"/"" Ø±Ø§ false
  // Ùˆ Ø¨Ù‚ÛŒÙ‡ Ø±Ø§ Ø·Ø¨Ù‚ Ù‚Ø§Ù†ÙˆÙ† Ù…Ø¹Ù…ÙˆÙ„ PHP Ø¯Ø± Ù†Ø¸Ø± Ù…ÛŒâ€ŒÚ¯ÛŒØ±Ø¯Ø› Ù…Ù‚Ø§Ø¯ÛŒØ± boolean ÙˆØ§Ù‚Ø¹ÛŒ (Ø­Ø§Ù„Øª JSON) Ø¯Ø³Øªâ€ŒÙ†Ø®ÙˆØ±Ø¯Ù‡ Ù…ÛŒâ€ŒÙ…Ø§Ù†Ù†Ø¯.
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
  $dev = $b['device_id'] ?? ''; if (strlen($dev) < 6) Http::error('ÙˆØ±ÙˆØ¯ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø±', 400);
  $dtype = (($b['device_type'] ?? 'web') === 'android') ? 'android' : 'web';
  $method = _login_method($dtype);
  if ($verifiedOtpUserId === null && $method !== 'password') Http::error('ÙˆØ±ÙˆØ¯ Ø¨Ø§ Ø±Ù…Ø² Ø¹Ø¨ÙˆØ± ÙØ¹Ø§Ù„ Ù†ÛŒØ³ØªØ› Ø§Ø² Ø±ÙˆØ´ ÙˆØ±ÙˆØ¯ ØªÙ†Ø¸ÛŒÙ…â€ŒØ´Ø¯Ù‡ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ú©Ù†ÛŒØ¯.', 403);
  if ($verifiedOtpUserId !== null && $method === 'password') Http::error('ÙˆØ±ÙˆØ¯ Ø¨Ø§ Ú©Ø¯ ÛŒÚ©â€ŒØ¨Ø§Ø±Ù…ØµØ±Ù ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª.', 403);
  // Ù…Ø­Ø¯ÙˆØ¯ÛŒØª ÙˆØ±ÙˆØ¯ Ø¨Ø± Ø§Ø³Ø§Ø³ IP Ø¨Ø§ Ø¬Ø¯ÙˆÙ„ Ø§ÛŒÙ†Ø¯Ú©Ø³â€ŒØ¯Ø§Ø±Ø› Ø§Ø² JSON_EXTRACT Ø±ÙˆÛŒ activity_logs Ø¯Ø± Ù…Ø³ÛŒØ± ÙˆØ±ÙˆØ¯ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯
  // ØªØ§ Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ù†Ø§Ù…â€ŒÚ©Ø§Ø±Ø¨Ø±ÛŒ Ø¯Ø± Ø¯ÛŒØªØ§Ø¨ÛŒØ³ Ø¨Ø§Ø¹Ø« Ú©Ù†Ø¯ÛŒ/Ù‡Ù†Ú¯ Ø´Ø¯Ù† ÙˆØ±ÙˆØ¯ Ù†Ø´ÙˆØ¯.
  $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '';
  if ($ip) $ip = trim(explode(',', $ip)[0]);
  if ($ip !== '') {
    try {
      $ipFails = (int)(Db::one("SELECT COUNT(*) n FROM login_ip_attempts WHERE ip=? AND created_at > DATE_SUB(NOW(), INTERVAL 15 MINUTE)", [$ip])['n'] ?? 0);
      if ($ipFails >= 20) Http::error('ØªØ¹Ø¯Ø§Ø¯ ØªÙ„Ø§Ø´â€ŒÙ‡Ø§ÛŒ ÙˆØ±ÙˆØ¯ Ø§Ø² Ø§ÛŒÙ† Ø¢Ø¯Ø±Ø³ Ø¨ÛŒØ´ Ø§Ø² Ø­Ø¯ Ù…Ø¬Ø§Ø² Ø§Ø³Øª. Û±Ûµ Ø¯Ù‚ÛŒÙ‚Ù‡ Ø¨Ø¹Ø¯ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.', 429);
    } catch (\Throwable $e) {
      // Ù†Ø¨ÙˆØ¯Ù† Ø¬Ø¯ÙˆÙ„ Ù‚Ø¯ÛŒÙ…ÛŒÙ Ù…Ø­Ø¯ÙˆØ¯ÛŒØª IP Ù†Ø¨Ø§ÛŒØ¯ ÙˆØ±ÙˆØ¯ Ø±Ø§ Ø§Ø² Ú©Ø§Ø± Ø¨ÛŒÙ†Ø¯Ø§Ø²Ø¯.
    }
  }

  // Ø§Ø¨ØªØ¯Ø§ Ú©Ø§Ø±Ø¨Ø± Ø±Ø§ Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª Ù…ÛŒâ€ŒÚ©Ù†ÛŒÙ…Ø› Ø³Ù¾Ø³ Ù…Ø¹Ø§ÙÛŒØª Ø§Ù…Ù†ÛŒØªÛŒ Ù‡Ù…Ø§Ù† Ø±Ú©ÙˆØ±Ø¯ Ù‚Ø·Ø¹ÛŒ Ø§Ø¹Ù…Ø§Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯.
  // Ø§ÛŒÙ† ØªØ±ØªÛŒØ¨ Ø§Ø² Ù†Ø§Ø¯ÛŒØ¯Ù‡â€ŒÚ¯Ø±ÙØªÙ‡â€ŒØ´Ø¯Ù† Ù…Ø¹Ø§ÙÛŒØª Ø¨Ù‡â€ŒØ¹Ù„Øª Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ù…Ù‚Ø¯Ù…Ø§ØªÛŒ Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø¬Ù„ÙˆÚ¯ÛŒØ±ÛŒ Ù…ÛŒâ€ŒÚ©Ù†Ø¯.
  // Fast path first: exact username lookup can use the normal username index.
  // Only legacy rows containing incidental whitespace fall back to TRIM().
  try { $u = Db::one("SELECT u.*, r.title AS role_title, r.level, r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE u.username=? LIMIT 1", [$username]); } catch (Throwable $e) { error_log("login role lookup failed: ".$e->getMessage()); $u = Db::one("SELECT u.* FROM users u WHERE u.username=? LIMIT 1", [$username]); if($u){$u["role_title"]="";$u["level"]=0;$u["is_admin"]=0;} }
  if (!$u) {
    try { $u = Db::one("SELECT u.*, r.title AS role_title, r.level, r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE TRIM(u.username)=? LIMIT 1", [$username]); } catch (Throwable $e) { error_log("login trimmed role lookup failed: ".$e->getMessage()); $u = Db::one("SELECT u.* FROM users u WHERE TRIM(u.username)=? LIMIT 1", [$username]); if($u){$u["role_title"]="";$u["level"]=0;$u["is_admin"]=0;} }
  }
  if (!$u || !$u['is_active'] || ($verifiedOtpUserId === null ? !password_verify($password, $u['password_hash']) : (int)$u['id'] !== (int)$verifiedOtpUserId)) {
    Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'login_failed', ?)", [$u['id'] ?? null, json_encode(['username'=>$username], JSON_UNESCAPED_UNICODE)]);
    if (!empty($ip)) { try { Db::run("INSERT INTO login_ip_attempts(ip) VALUES(?)", [$ip]); } catch (\Throwable $e) {} }
    Http::error('Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ ÛŒØ§ Ø±Ù…Ø² Ø¹Ø¨ÙˆØ± Ø§Ø´ØªØ¨Ø§Ù‡ Ø§Ø³Øª', 401);
  }
  // Ù‚ÙˆØ§Ù†ÛŒÙ† Ø§Ù…Ù†ÛŒØªÛŒ ÙˆØ±ÙˆØ¯Ø› Ú©Ø§Ø±Ø¨Ø± Ù…Ø¹Ø§Ù Ø§Ø² VPNØŒ Ø­Ø§Ù„Øª ØªÙˆØ³Ø¹Ù‡â€ŒØ¯Ù‡Ù†Ø¯Ù‡ØŒ Ù…ÙˆÙ‚Ø¹ÛŒØª Ø¬Ø¹Ù„ÛŒ Ùˆ Ø§Ù„Ø²Ø§Ù… GPS Ù…Ø³ØªØ«Ù†Ø§ Ø§Ø³Øª.
  $securityExempt = ((int)($u['security_exempt'] ?? 0) === 1);
  if ($dtype === 'android' && !$securityExempt) {
    $secCfg = function($k,$d=true){ try { $r = Db::one("SELECT value FROM app_settings WHERE `key`=?", [$k]); return $r ? json_decode($r['value'], true) : $d; } catch (Throwable $e) { error_log('login settings fallback: '.$e->getMessage()); return $d; } };
    $block_vpn = $secCfg('block_vpn', true);
    $block_dev = $secCfg('block_dev_options', true);
    $block_mock = $secCfg('block_mock_location', true);
    $require_gps = $secCfg('require_gps', true);
    $reason = null;
    if ($block_vpn && !empty($b['vpn_on'])) $reason = 'VPN Ø±ÙˆØ´Ù† Ø§Ø³Øª';
    elseif ($block_dev && !empty($b['dev_options_on'])) $reason = 'Ø­Ø§Ù„Øª ØªÙˆØ³Ø¹Ù‡â€ŒØ¯Ù‡Ù†Ø¯Ù‡ ÙØ¹Ø§Ù„ Ø§Ø³Øª';
    elseif ($block_mock && !empty($b['mock_location'])) $reason = 'Ù…ÙˆÙ‚Ø¹ÛŒØª Ø¬Ø¹Ù„ÛŒ (Mock Location) ÙØ¹Ø§Ù„ Ø§Ø³Øª';
    elseif ($require_gps && array_key_exists('gps_on',$b) && $b['gps_on'] === false) $reason = 'GPS Ø®Ø§Ù…ÙˆØ´ Ø§Ø³Øª';
    if ($reason !== null) {
      $securityMeta = $b;
      unset($securityMeta['password'], $securityMeta['code']);
      $securityMeta['username'] = $username;
      $securityMeta['reason'] = $reason;
      Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'login_blocked_security', ?)", [$u['id'], json_encode($securityMeta, JSON_UNESCAPED_UNICODE)]);
      Http::error("ÙˆØ±ÙˆØ¯ Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª: $reason", 403);
    }
  }
  if (empty($u['is_admin'])) {
    $mcfg = _maintenance_status();
    if (!empty($mcfg['enabled'])) Http::error($mcfg['message'] ?: 'Ù†Ø±Ù…â€ŒØ§ÙØ²Ø§Ø± Ù…ÙˆÙ‚ØªØ§Ù‹ Ø¨Ø±Ø§ÛŒ ØªØ¹Ù…ÛŒØ±Ø§Øª ØºÛŒØ±ÙØ¹Ø§Ù„ Ø§Ø³Øª.', 503);
  }
  // Ø¯Ø± ØµÙˆØ±Øª ÙØ¹Ø§Ù„ Ø¨ÙˆØ¯Ù† ØªÙ†Ø¸ÛŒÙ… Â«Ø§Ù„Ø²Ø§Ù… ØªÚ©Ù…ÛŒÙ„ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù‡ÙˆÛŒØªÛŒ Ø¨Ø±Ø§ÛŒ ÙˆØ±ÙˆØ¯Â»ØŒ Ú©Ø§Ø±Ø¨Ø±Ø§Ù†ÛŒ Ú©Ù‡ ÙÛŒÙ„Ø¯Ù‡Ø§ÛŒ Ø³ÙØ§Ø±Ø´ÛŒÙ Ø§Ù„Ø²Ø§Ù…ÛŒ
  // Ø±Ø§ Ú©Ø§Ù…Ù„ Ù†Ú©Ø±Ø¯Ù‡ ÛŒØ§ Ù‡Ù†ÙˆØ² Ø§Ù…Ø¶Ø§ÛŒ Ø®ÙˆØ¯ Ø±Ø§ Ø¯Ø± Ø¨Ø±Ù†Ø§Ù…Ù‡ Ø«Ø¨Øª Ù†Ú©Ø±Ø¯Ù‡â€ŒØ§Ù†Ø¯ØŒ Ø§Ø¬Ø§Ø²Ù‡Ù” ÙˆØ±ÙˆØ¯ Ù†Ø®ÙˆØ§Ù‡Ù†Ø¯ Ø¯Ø§Ø´Øª.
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
    if (empty($u['signature_data'])) $missing[] = 'Ø§Ù…Ø¶Ø§ÛŒ Ù¾Ø±Ø³Ù†Ù„ÛŒ';
    if ($missing) {
      Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'login_blocked_incomplete_profile', ?)", [$u['id'], json_encode(['missing'=>$missing], JSON_UNESCAPED_UNICODE)]);
      Http::error('Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù‡ÙˆÛŒØªÛŒ Ø´Ù…Ø§ ØªÚ©Ù…ÛŒÙ„ Ù†Ø´Ø¯Ù‡ Ùˆ Ø§Ù…Ú©Ø§Ù† ÙˆØ±ÙˆØ¯ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯. Ù…ÙˆØ§Ø±Ø¯ Ù†Ø§Ù‚Øµ: '.implode('ØŒ ', $missing).'. Ø¨Ø±Ø§ÛŒ ØªÚ©Ù…ÛŒÙ„ØŒ Ø¨Ù‡ Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡ Ù…Ø±Ø§Ø¬Ø¹Ù‡ Ú©Ù†ÛŒØ¯.', 403);
    }
  }
  if ($dtype === 'android' && !$u['allow_android']) Http::error('ÙˆØ±ÙˆØ¯ Ø¨Ø§ Ø§Ù¾ Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø­Ø³Ø§Ø¨ Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª', 403);
  if ($dtype === 'web' && !$u['allow_web']) Http::error('ÙˆØ±ÙˆØ¯ Ø¨Ø§ ÙˆØ¨â€ŒØ§Ù¾Ù„ÛŒÚ©ÛŒØ´Ù† Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø­Ø³Ø§Ø¨ Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª', 403);
  $sess = Db::one("SELECT device_id, revoked_at FROM user_sessions WHERE user_id=? AND device_type=?", [$u['id'], $dtype]);
  // A user may have only one active Android device, including administrator roles.
  // Browser sessions retain their existing independent behavior.
  $unlimited = $dtype === 'web' && in_array($u['role_title']??'', ['Ù…Ø¯ÛŒØ± Ú©Ù„','Ø±ÛŒÛŒØ³ Ø§Ø¯Ø§Ø±Ù‡ Ø¨Ø§Ø²Ø±Ø³ÛŒ','Ù†ÛŒØ±ÙˆÛŒ Ø§Ø¯Ø§Ø±ÛŒ Ø§Ø±Ø´Ø¯'], true);
  if (!$sess || $sess['revoked_at'] || $unlimited) {
    Db::run("INSERT INTO user_sessions(user_id,device_type,device_id,device_model) VALUES(?,?,?,?)
             ON DUPLICATE KEY UPDATE device_id=VALUES(device_id),device_model=VALUES(device_model),revoked_at=NULL,created_at=NOW()",
            [$u['id'], $dtype, $dev, $b['device_model'] ?? null]);
  } elseif ($sess['device_id'] !== $dev) {
    // ÙˆØ¨ ÛŒÚ© Ú©Ù„Ø§ÛŒÙ†Øª Ù…Ø±ÙˆØ±Ú¯Ø±ÛŒ Ø§Ø³ØªØ› Ù¾Ø³ Ø§Ø² Ø§Ø­Ø±Ø§Ø² Ù‡ÙˆÛŒØª Ù…ÙˆÙÙ‚ØŒ ÙˆØ±ÙˆØ¯ Ø§Ø² Ù…Ø±ÙˆØ±Ú¯Ø± Ø¬Ø¯ÛŒØ¯ Ø¨Ø§ÛŒØ¯ Ù†Ø´Ø³Øª ÙˆØ¨ Ù‚Ø¨Ù„ÛŒ Ø±Ø§ Ø¬Ø§Ø¨Ù‡â€ŒØ¬Ø§ Ú©Ù†Ø¯.
    if ($dtype === 'web') {
      Db::run("UPDATE user_sessions SET device_id=?, device_model=?, revoked_at=NULL, created_at=NOW() WHERE user_id=? AND device_type=?", [$dev, $b['device_model'] ?? null, $u['id'], $dtype]);
    } else {
      Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'device_mismatch', ?)", [$u['id'], json_encode(['tried'=>$dev,'type'=>$dtype])]);
      Http::error('Ø§ÛŒÙ† Ø­Ø³Ø§Ø¨ Ø±ÙˆÛŒ ÛŒÚ© Ú¯ÙˆØ´ÛŒ Ø§Ù†Ø¯Ø±ÙˆÛŒØ¯ Ø¯ÛŒÚ¯Ø± ÙØ¹Ø§Ù„ Ø§Ø³Øª. Ø¨Ø±Ø§ÛŒ ØªØ¹ÙˆÛŒØ¶ØŒ Ù…Ø¯ÛŒØ± Ø¨Ø§ÛŒØ¯ Ø¢Ù† Ø¯Ø³ØªÚ¯Ø§Ù‡ Ø±Ø§ Ø­Ø°Ù Ú©Ù†Ø¯.', 409);
    }
  }
  // Ø§Ú¯Ø± Ø±Ù…Ø² Ù‡Ù†ÙˆØ² Ù¾ÛŒØ´â€ŒÙØ±Ø¶ (Û±Û²Û³Û´Û¶Û¶) Ø¨Ø§Ø´Ø¯ØŒ Ú©Ø§Ø±Ø¨Ø± Ø¨Ø§ÛŒØ¯ Ø±Ù…Ø² Ùˆ Ø§ÛŒÙ…ÛŒÙ„ Ø±Ø§ ØªØºÛŒÛŒØ± Ø¯Ù‡Ø¯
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
  if (!$payload || ($payload['t'] ?? '') !== 'r') Http::error('ØªÙˆÚ©Ù† ØªÙ…Ø¯ÛŒØ¯ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 401);
  $dt = $payload['dt'] ?? 'web';
  $deviceId = (string)($payload['device_id'] ?? '');
  if (!in_array($dt, ['web','android'], true) || $deviceId === '') Http::error('Ù†Ø´Ø³Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 401);
  $user = Db::one("SELECT id,is_active,allow_web,allow_android FROM users WHERE id=? LIMIT 1", [(int)$payload['sub']]);
  if (!$user || !(int)$user['is_active'] || !(int)$user['allow_'.$dt]) Http::error('Ù†Ø´Ø³Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 401);
  // A refresh token may renew only the exact, non-revoked device session.
  $s = Db::one("SELECT device_id,revoked_at FROM user_sessions WHERE user_id=? AND device_type=? AND device_id=? LIMIT 1", [(int)$user['id'], $dt, $deviceId]);
  if (!$s || $s['revoked_at']) Http::error('Ù†Ø´Ø³Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 401);
  $issued = issueTokens((int)$user['id'], $deviceId, $dt, $payload['web_idle']??null);
  if ($dt === 'web') _web_refresh_cookie($issued['refresh']);
  if ($dt === 'web' && ($fromCookie || ($_SERVER['HTTP_X_KHATYAR_COOKIE_SESSION'] ?? '') === '1')) unset($issued['refresh']);
  return $issued;
};
route('POST', '/api/auth/refresh', $refreshHandler, true);
// Ù‡Ù…Ø§Ù† Ù…Ø³ÛŒØ± Ø¨Ø¯ÙˆÙ† Ú©Ù„Ù…Ù‡Ù” Ø­Ø³Ø§Ø³ Â«authÂ» â€” Ø¨Ø±Ø§ÛŒ Ø¯ÙˆØ±Ø²Ø¯Ù† Ù…Ø³Ø¯ÙˆØ¯Ø³Ø§Ø²ÛŒ Ø§Ø­ØªÙ…Ø§Ù„ÛŒ WAF (Ù†Ú¯Ø§Ù‡ Ú©Ù†ÛŒØ¯ Ø¨Ù‡ ØªÙˆØ¶ÛŒØ­ Ø¨Ø§Ù„Ø§ÛŒ Ù„Ø§Ú¯ÛŒÙ†)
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

/* ================= ÙˆØ±ÙˆØ¯ Ø¨Ø§ Ú©Ø¯ ÛŒÚ©â€ŒØ¨Ø§Ø±Ù…ØµØ±Ù Ù¾ÛŒØ§Ù…Ú©ÛŒ (OTP) ================= */
// OTP schema is provisioned by the deployment migration.
// Avoid runtime DDL and metadata locks at peak login time.
function _otp_tables() { return; }
// Platform is selected by the route, never by the request body.
function _login_otp_request($b, $dtype) {
  $username = trim((string)($b['username'] ?? ''));
  if ($username === '') Http::error('Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯', 400);
  $method = _login_method($dtype);
  if ($method === 'password') Http::error('ÙˆØ±ÙˆØ¯ Ø¨Ø§ Ú©Ø¯ ÛŒÚ©â€ŒØ¨Ø§Ø±Ù…ØµØ±Ù ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª.', 403);
  $u = Db::one("SELECT id,is_active,phone,allow_android,allow_web FROM users WHERE username=? LIMIT 1", [$username]);
  $channel = $method === 'bale_otp' ? 'bale' : 'sms';
  if (!$u || !$u['is_active'] || empty($u['allow_'.$dtype])) return ['ok'=>true,'channel'=>$channel];
  $mobile = preg_replace('/\D/', '', trim((string)($u['phone'] ?? '')));
  if ($channel === 'sms' && strlen($mobile) < 10) Http::error('Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± Ø´Ù…Ø§Ø±Ù‡ Ù‡Ù…Ø±Ø§Ù‡ Ù…Ø¹ØªØ¨Ø± Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.', 400);
  if ($mobile !== '' && strpos($mobile, '0') !== 0) $mobile = '0'.ltrim($mobile, '0');
  $chat = $channel === 'bale' ? BaleBot::findChatForUser((int)$u['id']) : null;
  if ($channel === 'bale' && (!BaleBot::isEnabled() || !$chat)) Http::error('Ø§ØªØµØ§Ù„ Ø­Ø³Ø§Ø¨ Ø¨Ù‡ Ø±Ø¨Ø§Øª Ø¨Ù„Ù‡ ÙØ¹Ø§Ù„ Ù†ÛŒØ³ØªØ› Ø¨Ø§ Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡ ØªÙ…Ø§Ø³ Ø¨Ú¯ÛŒØ±ÛŒØ¯.', 400);
  $recent = Db::one("SELECT id FROM login_otp WHERE user_id=? AND created_at > DATE_SUB(NOW(), INTERVAL 60 SECOND)", [$u['id']]);
  if ($recent) Http::error('Ù„Ø·ÙØ§Ù‹ Û¶Û° Ø«Ø§Ù†ÛŒÙ‡ ØµØ¨Ø± Ú©Ù†ÛŒØ¯ Ùˆ Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.', 429);
  $hourly = (int)(Db::one("SELECT COUNT(*) n FROM login_otp WHERE user_id=? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)", [$u['id']])['n'] ?? 0);
  if ($hourly >= 5) Http::error('ØªØ¹Ø¯Ø§Ø¯ Ø¯Ø±Ø®ÙˆØ§Ø³Øªâ€ŒÙ‡Ø§ÛŒ Ú©Ø¯ Ø¯Ø± Ø§ÛŒÙ† Ø³Ø§Ø¹Øª Ø¨ÛŒØ´ Ø§Ø² Ø­Ø¯ Ù…Ø¬Ø§Ø² Ø§Ø³Øª.', 429);
  $code = str_pad((string)random_int(0, 999999), 6, '0', STR_PAD_LEFT);
  // Bind challenges to both platform and configured channel without changing schema.
  // New Android clients bind each challenge to the device that requested it.
  // Keep older Android and web clients compatible with the existing hash format.
  $deviceBinding = _otp_device_binding($b, $dtype);
  $hash = hash('sha256', $dtype.':'.$method.$deviceBinding.':'.$code);
  Db::run("INSERT INTO login_otp(user_id,mobile,code_hash,expires_at) VALUES(?,?,?,DATE_ADD(NOW(), INTERVAL 3 MINUTE))", [$u['id'], $mobile, $hash]);
  $text = "Ú©Ø¯ ÙˆØ±ÙˆØ¯ Ø®Ø·ÛŒØ§Ø±: {$code}\nØ§ÛŒÙ† Ú©Ø¯ ØªØ§ Û³ Ø¯Ù‚ÛŒÙ‚Ù‡ Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.";
  $appHash = '';
  if ($channel === 'bale') $r = BaleBot::sendMessage($chat, $text);
  else {
    $appHash = $dtype === 'android' ? _android_sms_hash() : '';
    if ($appHash) $text .= "\n\n".$appHash;
    $r = Sms::send([$mobile], $text, 'login_otp', null);
  }
  if (empty($r['ok'])) Http::error('Ø§Ø±Ø³Ø§Ù„ Ú©Ø¯ ÙˆØ±ÙˆØ¯ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯Ø› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.', 502);
  return ['ok'=>true,'channel'=>$channel, 'sms_auto_mode'=>$dtype === 'android' && $appHash !== '' ? 'retriever' : 'consent'];
}
function _otp_device_binding($body, $dtype) {
  $id = trim((string)($body['device_id'] ?? ''));
  return $dtype === 'android' && strlen($id) >= 6 && strlen($id) <= 128 ? ':device:'.$id : '';
}
function _login_otp_verify($b, $dtype, $loginHandler) {
  $method = _login_method($dtype);
  if ($method === 'password') Http::error('ÙˆØ±ÙˆØ¯ Ø¨Ø§ Ú©Ø¯ ÛŒÚ©â€ŒØ¨Ø§Ø±Ù…ØµØ±Ù ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª.', 403);
  $username = trim((string)($b['username'] ?? ''));
  $code = _app_en_digits(trim((string)($b['code'] ?? '')));
  if ($username === '' || !preg_match('/^[0-9]{6}$/D', $code) || strlen((string)($b['device_id'] ?? '')) < 6) Http::error('ÙˆØ±ÙˆØ¯ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø±', 400);
  $u = Db::one("SELECT id,is_active FROM users WHERE username=? LIMIT 1", [$username]);
  if (!$u || !$u['is_active']) Http::error('Ú©Ø¯ ÙˆØ§Ø±Ø¯Ø´Ø¯Ù‡ ØµØ­ÛŒØ­ ÛŒØ§ Ù…Ù†Ù‚Ø¶ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª.', 401);
  $row = Db::one("SELECT * FROM login_otp WHERE user_id=? AND consumed_at IS NULL ORDER BY id DESC LIMIT 1", [$u['id']]);
  if (!$row || strtotime($row['expires_at']) <= time()) Http::error('Ú©Ø¯ ÙˆØ§Ø±Ø¯Ø´Ø¯Ù‡ ØµØ­ÛŒØ­ ÛŒØ§ Ù…Ù†Ù‚Ø¶ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª.', 401);
  // Reserve each attempt atomically, including concurrent incorrect submissions.
  $attempt = Db::run("UPDATE login_otp SET attempts=attempts+1 WHERE id=? AND consumed_at IS NULL AND attempts<5 AND expires_at>NOW()", [$row['id']]);
  if ($attempt->rowCount() !== 1) Http::error('Ú©Ø¯ Ù…Ù†Ù‚Ø¶ÛŒ Ø´Ø¯Ù‡ ÛŒØ§ ØªØ¹Ø¯Ø§Ø¯ ØªÙ„Ø§Ø´â€ŒÙ‡Ø§ÛŒ Ù…Ø¬Ø§Ø² ØªÙ…Ø§Ù… Ø´Ø¯Ù‡ Ø§Ø³Øª.', 429);
  $deviceBinding = _otp_device_binding($b, $dtype);
  $boundHash = hash('sha256', $dtype.':'.$method.$deviceBinding.':'.$code);
  $legacyHash = hash('sha256', $dtype.':'.$method.':'.$code);
  if (!hash_equals($row['code_hash'], $boundHash) && !hash_equals($row['code_hash'], $legacyHash)) Http::error('Ú©Ø¯ ÙˆØ§Ø±Ø¯Ø´Ø¯Ù‡ Ù†Ø§Ø¯Ø±Ø³Øª Ø§Ø³Øª', 401);
  $consume = Db::run("UPDATE login_otp SET consumed_at=NOW() WHERE id=? AND consumed_at IS NULL AND expires_at>NOW()", [$row['id']]);
  if ($consume->rowCount() !== 1) Http::error('Ø§ÛŒÙ† Ú©Ø¯ Ù‚Ø¨Ù„Ø§Ù‹ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø´Ø¯Ù‡ ÛŒØ§ Ù…Ù†Ù‚Ø¶ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª.', 401);
  $b['device_type'] = $dtype;
  unset($b['password']);
  return $loginHandler([], $b, null, (int)$u['id']);
}
route('POST', '/api/session/otp-request', fn($p,$b)=>_login_otp_request($b,'web'), true);
route('POST', '/api/session/otp-verify', fn($p,$b)=>_login_otp_verify($b,'web',$loginHandler), true);
route('POST', '/api/session/app-login-request', fn($p,$b)=>_login_otp_request($b,'android'), true);
route('POST', '/api/session/app-login-verify', fn($p,$b)=>_login_otp_verify($b,'android',$loginHandler), true);

route('POST', '/api/auth/logout', function($p, $b, $u) {
  // Ø¨Ø±Ø±Ø³ÛŒ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø®Ø±ÙˆØ¬ Ùˆ Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ù…Ø§Ù‡Ø§Ù†Ù‡
  $allow = _req_setting('allow_logout', true) !== false;
  if (!$allow) Http::error('Ø®Ø±ÙˆØ¬ Ø§Ø² Ø­Ø³Ø§Ø¨ Ú©Ø§Ø±Ø¨Ø±ÛŒ ØªÙˆØ³Ø· Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡ ØºÛŒØ±ÙØ¹Ø§Ù„ Ø´Ø¯Ù‡ Ø§Ø³Øª.', 403);
  $limit = (int)_req_setting('logout_monthly_limit', 0);
  if ($limit > 0) {
    $used = (int)(Db::one("SELECT COUNT(*) n FROM activity_logs WHERE user_id=? AND event='logout' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [$u['id']])['n'] ?? 0);
    if ($used >= $limit) Http::error("Ø´Ù…Ø§ Ø¯Ø± Û³Û° Ø±ÙˆØ² Ø§Ø®ÛŒØ± {$used} Ø¨Ø§Ø± Ø®Ø§Ø±Ø¬ Ø´Ø¯Ù‡â€ŒØ§ÛŒØ¯ Ùˆ Ø¨Ù‡ Ø³Ù‚Ù Ù…Ø¬Ø§Ø² ({$limit} Ø¨Ø§Ø±) Ø±Ø³ÛŒØ¯Ù‡â€ŒØ§ÛŒØ¯.", 403);
  }
  $dt = $u['device_type'] ?? 'web';
  Db::run("UPDATE user_sessions SET revoked_at=NOW() WHERE user_id=? AND device_type=?", [$u['id'], $dt]);
  Db::run("INSERT INTO activity_logs(user_id,event) VALUES(?, 'logout')", [$u['id']]);
  return ['ok'=>true];
});

// Ø«Ø¨Øª Â«ÙØ±Ø§Ù…ÙˆØ´ÛŒ Ø®Ø±ÙˆØ¬/ÙˆØ±ÙˆØ¯Â» â€” ÙˆÙ‚ØªÛŒ Ú©Ø§Ø±Ø¨Ø± ÙØ±Ø§Ù…ÙˆØ´ Ú©Ø±Ø¯Ù‡ Ø«Ø¨Øª ØªØ±Ø¯Ø¯ Ø¨Ø²Ù†Ø¯ØŒ Ø¨Ø§ Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ù…Ø§Ù‡Ø§Ù†Ù‡
route('POST', '/api/me/forget-checkin', function($p,$b,$u){
  $limit = (int)_req_setting('forget_checkin_monthly_limit', 0);
  $used = (int)(Db::one("SELECT COUNT(*) n FROM activity_logs WHERE user_id=? AND event='forget_checkin' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [$u['id']])['n'] ?? 0);
  if ($limit > 0 && $used >= $limit) {
    Http::error("Ø´Ù…Ø§ Ø¯Ø± Û³Û° Ø±ÙˆØ² Ø§Ø®ÛŒØ± {$used} Ø¨Ø§Ø± Ø§Ø² ÙØ±Ø§Ù…ÙˆØ´ÛŒ Ø«Ø¨Øª ØªØ±Ø¯Ø¯ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ú©Ø±Ø¯Ù‡â€ŒØ§ÛŒØ¯ Ùˆ Ø¨Ù‡ Ø³Ù‚Ù Ù…Ø¬Ø§Ø² ({$limit} Ø¨Ø§Ø±) Ø±Ø³ÛŒØ¯Ù‡â€ŒØ§ÛŒØ¯.", 403);
  }
  // Ø«Ø¨Øª Ø±ÙˆÛŒØ¯Ø§Ø¯ ÙØ±Ø§Ù…ÙˆØ´ÛŒ
  $note = trim($b['note'] ?? '');
  Db::run("INSERT INTO activity_logs(user_id,event,meta) VALUES(?, 'forget_checkin', ?)", [$u['id'], $note ? json_encode(['note'=>$note], JSON_UNESCAPED_UNICODE) : null]);
  // This notice has no driver/session identity. Only the scoped checkout
  // handlers can close an attendance record.
  $remaining = $limit > 0 ? max(0, $limit - $used - 1) : null;
  return ['ok'=>true, 'remaining'=>$remaining];
});

// ÙˆØ¶Ø¹ÛŒØª ÙØ±Ø§Ù…ÙˆØ´ÛŒ Ø«Ø¨Øª ØªØ±Ø¯Ø¯ (Ú†Ù†Ø¯ Ø¨Ø§Ø± Ø¨Ø§Ù‚ÛŒ Ù…Ø§Ù†Ø¯Ù‡)
route('GET', '/api/me/forget-status', function($p,$b,$u){
  $limit = (int)_req_setting('forget_checkin_monthly_limit', 0);
  $used = (int)(Db::one("SELECT COUNT(*) n FROM activity_logs WHERE user_id=? AND event='forget_checkin' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [$u['id']])['n'] ?? 0);
  return ['limit'=>$limit, 'used'=>$used, 'remaining'=>$limit > 0 ? max(0, $limit - $used) : null];
});

// ÙˆØ¶Ø¹ÛŒØª Ø®Ø±ÙˆØ¬ Ú©Ø§Ø±Ø¨Ø±: Ø¢ÛŒØ§ Ù…Ø¬Ø§Ø² Ø§Ø³Øª + Ú†Ù†Ø¯ Ø¨Ø§Ø± Ø¯Ø± Û³Û° Ø±ÙˆØ² Ø§Ø®ÛŒØ± Ø¨Ø§Ù‚ÛŒ Ù…Ø§Ù†Ø¯Ù‡
route('GET', '/api/me/logout-status', function($p,$b,$u){
  $allow = _req_setting('allow_logout', true) !== false;
  $limit = (int)_req_setting('logout_monthly_limit', 0);
  $used = (int)(Db::one("SELECT COUNT(*) n FROM activity_logs WHERE user_id=? AND event='logout' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)", [$u['id']])['n'] ?? 0);
  return [
    'allow' => $allow,
    'limit' => $limit, // 0 = Ø¨Ø¯ÙˆÙ† Ù…Ø­Ø¯ÙˆØ¯ÛŒØª
    'used' => $used,
    'remaining' => $limit > 0 ? max(0, $limit - $used) : null,
  ];
});
// ---------------- ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø­Ø¶ÙˆØ± ----------------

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
      // Û³Û° Ø¯Ù‚ÛŒÙ‚Ù‡ ØªÙ„ÙˆØ±Ø§Ù†Ø³ Ù‚Ø¨Ù„ Ùˆ Ø¨Ø¹Ø¯ Ø¨Ø±Ø§ÛŒ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø¯Ø± Ø§Ø¨ØªØ¯Ø§ÛŒ/Ø§Ù†ØªÙ‡Ø§ÛŒ Ø´ÛŒÙØª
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

// Ø­Ø¯Ø§Ú©Ø«Ø± Û³ Ù†ÙˆØ¨Øª Ø¯Ø± Ù‡Ø± Ø¨Ù„ÙˆÚ© Û´ Ø³Ø§Ø¹ØªÙ‡ Ùˆ Û¶ Ù†ÙˆØ¨Øª Ø¯Ø± Û²Û´ Ø³Ø§Ø¹Øª Ù¾Ø³ Ø§Ø² ÙˆØ±ÙˆØ¯.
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
  // Ø­Ø¯Ø§Ú©Ø«Ø± Û²Û´ Ø³Ø§Ø¹Øª Ø¨Ø¹Ø¯ Ø§Ø² ÙˆØ±ÙˆØ¯Ø› ÙˆØ¶Ø¹ÛŒØª Ø¨Ø§Ø² Ø¨ÙˆØ¯Ù† Ø­Ø¶ÙˆØ± Ø¯Ø± Ú©Ø±ÙˆÙ† ØªØ¹ÛŒÛŒÙ† Ù…ÛŒâ€ŒÚ©Ù†Ø¯ Ú©Ù‡ Ø¨Ø¹Ø¯ Ø§Ø² Ø®Ø±ÙˆØ¬ Ú†ÛŒØ²ÛŒ Ø§Ø±Ø³Ø§Ù„ Ù†Ø´ÙˆØ¯.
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

// Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ø¨Ø±Ø§ÛŒ Ø§Ù¾ Ù…ÙˆØ¨Ø§ÛŒÙ„: Ø¢ÛŒØ§ ÙØ¹Ø§Ù„ Ø§Ø³ØªØŒ Ø¢ÛŒØ§ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± Ù…Ø´Ù…ÙˆÙ„ Ø§Ø³ØªØŒ Ø¨Ø§Ø²Ù‡â€ŒÙ‡Ø§ÛŒ Ø³Ø§Ø¹ØªÛŒØŒ Ù…Ù‡Ù„Øª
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
    'alarm' => !isset($cfg['alarm']) ? true : !empty($cfg['alarm']), // ØµØ¯Ø§ÛŒ Ø¢Ù„Ø§Ø±Ù… Ù‡Ù†Ú¯Ø§Ù… ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ
    'audience' => $cfg['audience'] ?? 'all_required', // all_required | shift_only
    'server_push' => !isset($cfg['server_push']) ? true : !empty($cfg['server_push']),
    // Older Android builds retain local random fallback in smart mode.
    'random_enabled' => !empty($cfg['random_enabled']) || !empty($cfg['smart_enabled']),
    'smart_enabled' => !empty($cfg['smart_enabled']),
    'smart_idle_minutes' => max(10,min(180,(int)($cfg['smart_idle_minutes']??30))),
    'checks_per_shift' => _presence_checks_per_shift($cfg,(int)($u['role_id']??0)),
    'immediate_requests' => $immediate,
  ];
});

// Ø¨Ø±Ù†Ø§Ù…Ù‡Ù” Ø²Ù…Ø§Ù†â€ŒØ¨Ù†Ø¯ÛŒ ØªØµØ§Ø¯ÙÛŒ ÙØ¹Ø§Ù„ Ø¨Ø±Ø§ÛŒ Ø¬Ù„Ø³Ù‡Ù” Ø­Ø¶ÙˆØ± ÙØ¹Ù„ÛŒØ› Ø¨Ø±Ø§ÛŒ Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ú©Ø´ Ø§Ù¾ Ù†ÛŒØ² Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯.
route('GET', '/api/my/presence-checks/today', function($p,$b,$u){
  $today=date('Y-m-d');
  $start=$today.' 00:00:00';
  $end=date('Y-m-d 00:00:00',strtotime('tomorrow'));
  $rows=Db::all("SELECT id,data,created_at FROM notifications
    WHERE user_id=? AND created_at>=? AND created_at<? AND data LIKE ?
    ORDER BY created_at DESC,id DESC",[(int)$u['id'],$start,$end,'%"presence_check"%']);
  try{$checks=Db::all("SELECT slot,captured_at,request_id FROM presence_checks WHERE user_id=? AND slot_date=?",[(int)$u['id'],$today]);}
  catch(Throwable $schemaNotMigrated){$checks=Db::all("SELECT slot,captured_at FROM presence_checks WHERE user_id=? AND slot_date=?",[(int)$u['id'],$today]);}
  $completedByRequest=[];$legacyBySlot=[];
  foreach($checks as $check){
    $rid=(string)($check['request_id']??'');
    if($rid!=='')$completedByRequest[$rid]=$check['captured_at'];
    else $legacyBySlot[(string)($check['slot']??'')]=$check['captured_at'];
  }
  $slotRequestCount=[];
  foreach($rows as $noticeRow){
    $noticeData=json_decode((string)($noticeRow['data']??''),true);
    if(($noticeData['type']??'')!=='presence_check')continue;
    $noticeSlot=(string)($noticeData['slot']??'');
    if(!preg_match('/^\\d{2}:\\d{2}$/',$noticeSlot))continue;
    $slotRequestCount[$noticeSlot]=($slotRequestCount[$noticeSlot]??0)+1;
  }
  $items=[];
  foreach($rows as $row){
    $data=json_decode($row['data'],true);
    $slot=(string)($data['slot']??'');
    if(($data['type']??null)!=='presence_check'||!preg_match('/^\d{2}:\d{2}$/',$slot))continue;
    $id=$data['request_id']??('slot_'.$slot);
    if(isset($items[$id]))continue;
    $sent=strtotime($row['created_at']);
    $challengeStart=(int)($data['ts']??$sent);
    // A legacy photo with no request ID cannot prove which of multiple
    // simultaneous challenges it fulfilled; do not mark an arbitrary one done.
    $doneAt=$completedByRequest[$id]??((($slotRequestCount[$slot]??0)===1)?($legacyBySlot[$slot]??null):null);
    $done=$doneAt && strtotime($doneAt)>=$challengeStart;
    if($done){
      unset($completedByRequest[$id]);
      if(!empty($legacyBySlot[$slot]))unset($legacyBySlot[$slot]);
    }
    $deadline=$challengeStart+max(1,(int)($data['window_minutes']??1))*60;
    $items[$id]=['id'=>(string)$id,'slot'=>$slot,'sent_time'=>date('H:i',$sent),
      'immediate'=>!empty($data['immediate']),
      'status'=>$done?'done':(time()<$deadline?'pending':'missed')];
  }
  return ['date'=>$today,'items'=>array_values($items)];
});

// Time slots for random presence checks are now created and persisted on Android.
// Keep this compatibility endpoint read-only; it must not generate schedules.
route('GET', '/api/my/presence-random-schedule', function($p,$b,$u){
  return ['ok'=>true,'enabled'=>true,'source'=>'device','items'=>[]];
});

// Notify responsible levels 1-4 only when a saved verification is genuinely outside
// every configured geofence of the submitting user's assigned lines.
function _presence_outside_lines_bale_alert($checkId,$userId,$lat,$lng,$slot,$accuracy=null,$capturedAt=null) {
  try {
    if (!is_numeric($lat) || !is_numeric($lng)) return;
    $lat=(float)$lat; $lng=(float)$lng;
    if (!is_finite($lat) || !is_finite($lng) || $lat < -90 || $lat > 90 || $lng < -180 || $lng > 180 || ($lat == 0.0 && $lng == 0.0)) return;
    // Preserve the 150 m buffer for old clients. A reported fix less precise
    // than that buffer is insufficient evidence for an outside alert.
    if ($accuracy!==null && (!is_numeric($accuracy) || !is_finite((float)$accuracy) || (float)$accuracy<0 || (float)$accuracy>150)) return;
    // The verification scope is ALL lines assigned for viewing, not the narrower
    // user_line_checkin_permissions subset used for check-in/check-out.
    $lineIds=array_values(array_unique(array_filter(array_map('intval',array_column(Db::all('SELECT line_id FROM user_lines WHERE user_id=?',[(int)$userId]),'line_id')),fn($id)=>$id>0)));
    // Administrators without an assigned-lines restriction can verify on any line.
    $actor=Db::one('SELECT r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?',[(int)$userId]);
    if (!$lineIds && !empty($actor['is_admin'])) return;
    if (!$lineIds) return;
    $placeholders=implode(',',array_fill(0,count($lineIds),'?'));
    $fenceCount=Db::one("SELECT COUNT(*) AS n FROM geofences WHERE line_id IN ($placeholders)",$lineIds);
    if ((int)($fenceCount['n']??0)===0 || station_at_point($lat,$lng,$lineIds,150)!==null) return;
    // Outside all assigned stations is review evidence even if no other line
    // matches. This is a warning only, never a rejection of attendance.
    Db::run("CREATE TABLE IF NOT EXISTS presence_outside_bale_alerts (check_id BIGINT NOT NULL PRIMARY KEY, user_id INT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    // A unique check ID prevents a repeated submission from messaging management again.
    $inserted=Db::exec('INSERT IGNORE INTO presence_outside_bale_alerts(check_id,user_id) VALUES(?,?)',[(int)$checkId,(int)$userId]);
    if ($inserted === 0) return;
    $staff=Db::one('SELECT first_name,last_name FROM users WHERE id=?',[(int)$userId]);
    $name=trim((string)($staff['first_name']??'').' '.(string)($staff['last_name']??''));
    if ($name==='') $name='Ø´Ù†Ø§Ø³Ù‡ '.(int)$userId;
    $time=$capturedAt!==null?substr((string)$capturedAt,11,5):date('H:i');
    $mapUrl='https://www.google.com/maps?q='.sprintf('%.6F',$lat).','.sprintf('%.6F',$lng);
    $managers=Db::all('SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE u.is_active=1 AND r.level BETWEEN 1 AND 4');
    $recipients=array_values(array_unique(array_map('intval',array_column($managers,'id'))));
    if (!$recipients || !class_exists('BaleBot')) return;
    $street='';
    try {
      if (function_exists('presence_reverse_geocode')) $street=presence_reverse_geocode($lat,$lng)['street']??'';
    } catch (Throwable $e) {
      error_log('presence alert street lookup failed: '.$e->getMessage());
    }
    $body="{$name} | Ø³Ø§Ø¹Øª {$time} (Ø¨Ø§Ø²Ù‡ {$slot})\n";
    if ($street!=='') $body.="Ø®ÛŒØ§Ø¨Ø§Ù†: {$street} (Â© OpenStreetMap)\n";
    $body.=$mapUrl;
    BaleBot::sendToUserIds($recipients,'âš ï¸ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø®Ø§Ø±Ø¬ Ø§Ø² Ù…Ø­Ø¯ÙˆØ¯Ù‡ Ø§ÛŒØ³ØªÚ¯Ø§Ù‡',$body,'messages',['presence_check_id'=>(int)$checkId,'user_id'=>(int)$userId]);
  } catch (Throwable $e) { error_log('presence outside-area Bale alert: '.$e->getMessage()); }
}

// Upgrade legacy presence_checks safely: old installations may still have
// base64 columns but not the physical-file path columns used by this API.
// DDL is only attempted for missing columns, before image capture is persisted.
function _presence_photo_columns_ready(): bool {
  static $ready=false;
  if($ready)return true;
  try{
    $cols=Db::all("SELECT COLUMN_NAME FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='presence_checks'
        AND COLUMN_NAME IN ('id','selfie_path','vehicles_photo_path','request_id')");
    $have=array_map(static fn($r)=>strtolower((string)($r['COLUMN_NAME']??$r['column_name']??'')),$cols);
    if(!in_array('id',$have,true))return false;
    foreach(['selfie_path','vehicles_photo_path','request_id'] as $col){
      if(in_array($col,$have,true))continue;
      try{Db::run("ALTER TABLE presence_checks ADD COLUMN `$col` VARCHAR(".($col==='request_id'?128:255).") NULL");}
      catch(Throwable $e){
        // Another concurrent request could have created the column.
        $exists=Db::one("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='presence_checks' AND COLUMN_NAME=?",[$col]);
        if(!$exists)throw $e;
      }
    }
    $ready=true;
    return true;
  }catch(Throwable $e){
    error_log('presence-check storage schema unavailable: '.get_class($e));
    return false;
  }
}

function _presence_checks_per_shift(array $cfg,int $roleId): int {
  $raw=$cfg['role_counts'][(string)$roleId]??$cfg['default_count']??6;
  return max(0,min(24,(int)$raw));
}
function _presence_immediate_notice(int $userId,string $requestId): ?array {
  // Match the exact challenge, independent of JSON spacing or newer notices.
  $rows=Db::all('SELECT data,created_at FROM notifications WHERE user_id=? AND data LIKE ? ORDER BY id DESC LIMIT 50',[$userId,'%'.$requestId.'%']);
  foreach($rows as $row){
    $notice=json_decode((string)($row['data']??''),true);
    if(!is_array($notice)||($notice['type']??'')!=='presence_check'||($notice['request_id']??'')!==$requestId||empty($notice['immediate']))continue;
    $notice['ts']=(int)($notice['ts']??strtotime((string)($notice['immediate_at']??$row['created_at'])));
    return $notice;
  }
  // The notification inbox is deletable; its removal cannot revoke a challenge.
  try{$row=Db::one('SELECT request_key,target_ids,created_at FROM presence_immediate_requests WHERE request_key=? LIMIT 1',[$requestId]);}
  catch(PDOException $e){if((int)($e->errorInfo[1]??0)===1146)return null;throw $e;}
  $targets=json_decode((string)($row['target_ids']??''),true);
  if(!$row||($row['request_key']??'')!==$requestId||!is_array($targets)||!in_array($userId,array_map('intval',$targets),true))return null;
  $ts=DateTimeImmutable::createFromFormat('!Y-m-d H:i:s',(string)$row['created_at'],new DateTimeZone('Asia/Tehran'));
  return $ts?['type'=>'presence_check','immediate'=>true,'request_id'=>$requestId,'ts'=>$ts->getTimestamp(),'window_minutes'=>3]:null;
}
// Challenge windows are checked by the backend even for offline replay.
// Load the feature dependency only for its own endpoint: a partial FTP release
// must not prevent unrelated API routes, including login, from bootstrapping.
// Ø«Ø¨Øª ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ: Ø³Ù„ÙÛŒ + Ø¹Ú©Ø³ Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§ + Ù…ÙˆÙ‚Ø¹ÛŒØª
route('POST', '/api/my/presence-check', function($p,$b,$u){
  try {
    if(!class_exists('PresenceChallengeGuard',false))require_once __DIR__.'/PresenceChallengeGuard.php';
    if (!class_exists('PresenceChallengeGuard', false)) throw new RuntimeException('presence challenge guard missing');
  } catch (Throwable $error) {
    error_log('presence challenge guard unavailable: '.get_class($error));
    Http::error('Ù…Ø§Ú˜ÙˆÙ„ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø­Ø¶ÙˆØ± Ù…ÙˆÙ‚ØªØ§Ù‹ Ø¢Ù…Ø§Ø¯Ù‡ Ù†ÛŒØ³ØªØ› Ø¨Ø§ Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡ ØªÙ…Ø§Ø³ Ø¨Ú¯ÛŒØ±ÛŒØ¯.',503);
  }
  // Multipart encodes false as "false", which PHP empty() treats as true.
  // Normalize only after the router fingerprints the original queued payload.
  foreach (['random','immediate'] as $flag) {
    $value=$b[$flag]??false;
    if(!in_array($value,[true,false,1,0,'true','false','1','0'],true))
      Http::error('Ù†ÙˆØ¹ Ø¯Ø±Ø®ÙˆØ§Ø³Øª ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª.',422);
    $b[$flag]=in_array($value,[true,1,'true','1'],true);
  }
  $slot = $b['slot'] ?? '';
  if (!is_string($slot) || !preg_match('/^([01][0-9]|2[0-3]):[0-5][0-9]$/', $slot)) Http::error('Ø¨Ø§Ø²Ù‡Ù” Ø³Ø§Ø¹ØªÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.', 422);
  $selfie = $b['selfie'] ?? '';
  $veh = $b['vehicles_photo'] ?? '';
  if (!is_string($selfie) || strpos($selfie,'data:image/')!==0) Http::error('Ø¹Ú©Ø³ Ø³Ù„ÙÛŒ Ù…Ø¹ØªØ¨Ø± Ù„Ø§Ø²Ù… Ø§Ø³Øª.',422);
  if (!is_string($veh) || strpos($veh,'data:image/')!==0) Http::error('Ø¹Ú©Ø³ Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§ÛŒ Ø®Ø· Ù…Ø¹ØªØ¨Ø± Ù„Ø§Ø²Ù… Ø§Ø³Øª.',422);
  if(!_presence_photo_columns_ready())Http::error('Ø³Ø§Ø®ØªØ§Ø± Ø°Ø®ÛŒØ±Ù‡ ØªØµØ§ÙˆÛŒØ± ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø±ÙˆÛŒ Ø³Ø±ÙˆØ± Ø¢Ù…Ø§Ø¯Ù‡ Ù†ÛŒØ³Øª. Ù…Ø¯ÛŒØ± Ø³Ø§Ù…Ø§Ù†Ù‡ Ø¨Ø§ÛŒØ¯ Ø³ØªÙˆÙ†â€ŒÙ‡Ø§ÛŒ ØªØµØ§ÙˆÛŒØ± Ø¬Ø¯ÙˆÙ„ presence_checks Ùˆ Ø¯Ø³ØªØ±Ø³ÛŒ Ø¯ÛŒØªØ§Ø¨ÛŒØ³ Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†Ø¯.',503);
  // Offline submissions retain the photo capture date, not the later sync date.
  // Reject impossible or unreasonably old device timestamps.
  $capturedRaw=(string)($b['captured_at']??'');
  $capturedTs=$capturedRaw!==''?strtotime($capturedRaw):time();
  if(!$capturedTs || $capturedTs>time()+300 || $capturedTs<time()-30*86400) Http::error('Ø²Ù…Ø§Ù† Ø«Ø¨Øª ØªØµÙˆÛŒØ± Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª.',422);
  $date=(new DateTimeImmutable('@'.$capturedTs))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d');
  $capturedAt=(new DateTimeImmutable('@'.$capturedTs))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d H:i:s');
  $policyRow=Db::one("SELECT value FROM app_settings WHERE `key`='presence_check'");
  $policy=$policyRow?json_decode((string)$policyRow['value'],true):[];
  if(!is_array($policy))$policy=[];
  $shiftQuota=array_key_exists('default_count',$policy)||array_key_exists('role_counts',$policy)||!empty($policy['smart_enabled']);
  $checkCount=_presence_checks_per_shift($policy,(int)($u['role_id']??0));
  if(!empty($b['random'])){
    $flag=Db::one('SELECT presence_required FROM users WHERE id=?',[(int)$u['id']]);
    if(empty($flag['presence_required']))Http::error('ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª.',403);
  }
  try{
    PresenceChallengeGuard::validate($b,(int)$u['id'],$capturedTs,$policy,
      static fn(int $uid,string $rid): ?array => _presence_immediate_notice($uid,$rid),
      static function(int $uid,int $start): ?array {
        $zone=new DateTimeZone('Asia/Tehran');
        $from=(new DateTimeImmutable('@'.($start-3)))->setTimezone($zone)->format('Y-m-d H:i:s');
        $to=(new DateTimeImmutable('@'.($start+3)))->setTimezone($zone)->format('Y-m-d H:i:s');
        return Db::one("SELECT id,check_in,check_out FROM staff_attendance WHERE user_id=? AND check_in BETWEEN ? AND ? ORDER BY id DESC LIMIT 1",[$uid,$from,$to]);
      });
  }catch(DomainException $error){Http::error($error->getMessage(),422);}
  // A fixed or random verification is evidence of an actual work session;
  // posting an arbitrary photo without an attendance session is not valid.
  if(empty($b['immediate'])){
    // The recorded session interval, not a hard-coded fourteen-hour lookback,
    // proves presence at capture time. The organization's configurable
    // auto-close limit may differ, and older night shifts can span midnight.
    $sessionId=(int)($b['attendance_id']??0);
    if($sessionId<0)Http::error('Ø´Ù†Ø§Ø³Ù‡ Ø¬Ù„Ø³Ù‡ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',422);
    if($sessionId>0){
      $session=Db::one("SELECT id,user_id,check_in,check_out FROM staff_attendance WHERE id=?",[$sessionId]);
      if(!$session || (int)$session['user_id']!==(int)$u['id'])
        Http::error('Ø¬Ù„Ø³Ù‡ Ø­Ø¶ÙˆØ± Ù…ØªØ¹Ù„Ù‚ Ø¨Ù‡ Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± Ù†ÛŒØ³Øª.',403);
      if($session['check_in']>$capturedAt ||
         (!empty($session['check_out']) && $session['check_out']<$capturedAt))
        Http::error('Ø²Ù…Ø§Ù† ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø®Ø§Ø±Ø¬ Ø§Ø² Ø¨Ø§Ø²Ù‡ Ø¬Ù„Ø³Ù‡ Ø­Ø¶ÙˆØ± Ø§Ø³Øª.',422);
    }else{
      $session=Db::one("SELECT id FROM staff_attendance WHERE user_id=? AND check_in<=? AND (check_out IS NULL OR check_out>=?) ORDER BY id DESC LIMIT 1",
        [(int)$u['id'],$capturedAt,$capturedAt]);
    }
    if(!$session)Http::error('Ø¯Ø± Ø²Ù…Ø§Ù† ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø¬Ù„Ø³Ù‡ Ø­Ø¶ÙˆØ± Ù…Ø¹ØªØ¨Ø± ÛŒØ§ÙØª Ù†Ø´Ø¯.',422);
  }
  $selfiePath=null;$vehiclePath=null;
  // Storage and database writes are separate failure domains. Never leave
  // orphan files or replace a successful prior check when a retry fails.
  // MySQL advisory lock is per account/date/slot: concurrent client retries
  // cannot race between the existence check and the insert.
  $requestId=(string)$b['request_id'];
  // Serialize the configured session quota; retain the legacy daily scope
  // until management saves the new role-count settings.
  $sessionStart=!empty($b['random'])&&preg_match('/^local_(?:\d+_)?(\d{10})_\d{10}$/D',$requestId,$sessionMatch)?(int)$sessionMatch[1]:0;
  $lockScope=!empty($b['random'])?'random:'.($shiftQuota?$sessionStart:$date):$requestId;
  $lockName='pc:'.substr(hash('sha256',(int)$u['id'].'|'.$lockScope),0,60);
  $locked=Db::one("SELECT GET_LOCK(?,0) AS acquired",[$lockName]);
  if((int)($locked['acquired']??0)!==1){
    if(!headers_sent())header('Retry-After: 3');
    Http::error('Ø«Ø¨Øª Ù‚Ø¨Ù„ÛŒ Ø¯Ø± Ø­Ø§Ù„ Ù¾Ø±Ø¯Ø§Ø²Ø´ Ø§Ø³ØªØ› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.',503);
  }
  try{
  try {
    $ex=Db::one("SELECT id,selfie_path,vehicles_photo_path FROM presence_checks WHERE user_id=? AND request_id=?",[(int)$u['id'],$requestId]);
    if($ex&&!empty($ex['selfie_path'])&&!empty($ex['vehicles_photo_path']))
      return ['ok'=>true,'id'=>(int)$ex['id'],'duplicate'=>true];
    if(!$ex&&!empty($b['random'])){
      if($shiftQuota){
        $prefix='local_'.(int)$u['id'].'_'.$sessionStart.'_';
        $legacyPrefix='local_'.$sessionStart.'_';
        $counts=Db::one('SELECT COUNT(*) AS n FROM presence_checks WHERE user_id=? AND (LEFT(request_id,?)=? OR LEFT(request_id,?)=?)',[(int)$u['id'],strlen($prefix),$prefix,strlen($legacyPrefix),$legacyPrefix]);
        if((int)($counts['n']??0)>=$checkCount)throw new DomainException('ØªØ¹Ø¯Ø§Ø¯ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø§ÛŒÙ† Ø´ÛŒÙØª Ø¨Ø± Ø§Ø³Ø§Ø³ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø³Ù…Øª ØªÚ©Ù…ÛŒÙ„ Ø´Ø¯Ù‡ Ø§Ø³Øª.');
      }else{
      $counts=Db::one("SELECT COUNT(*) AS n FROM presence_checks WHERE user_id=? AND slot_date=? AND LEFT(request_id,6)='local_'",[(int)$u['id'],$date]);
      if((int)($counts['n']??0)>=6)throw new DomainException('Ø³Ù‚Ù Ø´Ø´ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ ØªØµØ§Ø¯ÙÛŒ Ø±ÙˆØ²Ø§Ù†Ù‡ ØªÚ©Ù…ÛŒÙ„ Ø´Ø¯Ù‡ Ø§Ø³Øª.');
      }
    }
    // New mobile clients send two already-compressed JPG files. Preserve
    // legacy JSON/base64 support without re-encoding native multipart images.
    $selfiePath=isset($_FILES['selfie'])
      ? Media::saveValidatedJpegUpload($_FILES['selfie'],'presence')
      : Media::saveBase64($selfie,'presence',960,65);
    if (!$selfiePath)throw new RuntimeException('selfie file persistence failed');
    $vehiclePath=isset($_FILES['vehicles_photo'])
      ? Media::saveValidatedJpegUpload($_FILES['vehicles_photo'],'presence')
      : Media::saveBase64($veh,'presence',1280,68);
    if (!$vehiclePath)throw new RuntimeException('vehicle file persistence failed');
    if($ex){
      Db::run("UPDATE presence_checks SET selfie_path=?,vehicles_photo_path=?,lat=?,lng=?,captured_at=? WHERE id=?",
        [$selfiePath,$vehiclePath,$b['lat']??null,$b['lng']??null,$capturedAt,(int)$ex['id']]);
      $id=(int)$ex['id'];
    }else{
      $id=(int)Db::insert("INSERT INTO presence_checks(user_id,slot,slot_date,request_id,selfie_path,vehicles_photo_path,lat,lng,captured_at) VALUES(?,?,?,?,?,?,?,?,?)",
        [(int)$u['id'],$slot,$date,$requestId,$selfiePath,$vehiclePath,$b['lat']??null,$b['lng']??null,$capturedAt]);
    }
    if($id<=0)throw new RuntimeException('presence insert did not return a positive ID');
  } catch (DomainException $invalid) {
    // Business-rule rejection: no file was written, and this is not a
    // transient server fault eligible for offline re-queuing.
    // Http::error sends an HTTP response and can exit PHP without running
    // finally. Release explicitly before every error response.
    try{Db::one("SELECT RELEASE_LOCK(?) AS released",[$lockName]);}catch(Throwable $ignored){}
    Http::error($invalid->getMessage(),422);
  } catch (Throwable $failure) {
    if($selfiePath)Media::delete($selfiePath);
    if($vehiclePath)Media::delete($vehiclePath);
    // Never log user images, request body, coordinates or credentials.
    $reason=get_class($failure);
    if($failure instanceof PDOException)$reason.=' sqlstate='.$failure->getCode();
    error_log('presence-check persistence failed: '.$reason);
    try{Db::one("SELECT RELEASE_LOCK(?) AS released",[$lockName]);}catch(Throwable $ignored){}
    Http::error('Ø«Ø¨Øª ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø±ÙˆÛŒ Ø³Ø±ÙˆØ± Ø§Ù†Ø¬Ø§Ù… Ù†Ø´Ø¯. ÙˆØ¶Ø¹ÛŒØª ÙØ¶Ø§ÛŒ Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ Ùˆ Ø³Ø§Ø®ØªØ§Ø± Ø¬Ø¯ÙˆÙ„ presence_checks Ø¨Ø±Ø±Ø³ÛŒ Ø´ÙˆØ¯.',503);
  }
  // Notifications/geofencing are best-effort and must never reverse a durable save.
  try {
    // Evaluate all saved checks, including random, immediate and offline replay.
    _presence_outside_lines_bale_alert($id,(int)$u['id'],$b['lat']??null,$b['lng']??null,$slot,$b['gps_accuracy_m']??null,$capturedAt);
  }
  catch(Throwable $notificationError){error_log('presence-check auxiliary alert failed: '.get_class($notificationError));}
  return ['ok'=>true,'id'=>$id];
  } finally {
    // Release on both successful writes and failure responses. Never leave a
    // named lock held on a pooled DB connection.
    try{Db::one("SELECT RELEASE_LOCK(?) AS released",[$lockName]);}catch(Throwable $ignored){}
  }
});


// Ø§Ø±Ø³Ø§Ù„ Push ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø­Ø¶ÙˆØ± Ø§Ø² Ø³Ù…Øª Ø³Ø±ÙˆØ±Ø› Ø¨Ø±Ø§ÛŒ Ú©Ø±ÙˆÙ† Ù‡Ø± Ø¯Ù‚ÛŒÙ‚Ù‡ Ø§Ø¬Ø±Ø§ Ø´ÙˆØ¯: /api/cron/presence-alert?key=CRON_KEY
route('GET', '/api/cron/presence-alert', function($p,$b,$u){
  $cfgK = Db::one("SELECT value FROM app_settings WHERE `key`='cron_key'");
  $key = $cfgK ? json_decode($cfgK['value'], true) : null;
  if (!$key || ($_GET['key'] ?? '') !== $key) Http::error('forbidden', 403);
  $cfgRow = Db::one("SELECT value FROM app_settings WHERE `key`='presence_check'");
  $cfg = $cfgRow ? json_decode($cfgRow['value'], true) : [];
  if (empty($cfg['enabled']) || (isset($cfg['server_push']) && empty($cfg['server_push']))) return ['ok'=>true,'sent'=>0,'reason'=>'disabled'];
  $now = time(); $today = date('Y-m-d'); $sent = 0; $win = max(1,(int)($cfg['window_minutes'] ?? 1));
  if(empty($cfg['random_enabled'])&&empty($cfg['smart_enabled'])) foreach (($cfg['slots'] ?? []) as $sl) {
    if (!preg_match('/^\d{2}:\d{2}$/', $sl)) continue;
    $slotTs = strtotime($today.' '.$sl.':00');
    if ($now < $slotTs || $now > $slotTs + 70) continue; // ÙÙ‚Ø· Ù‡Ù…Ø§Ù† Ø­ÙˆØ§Ù„ÛŒ Ø´Ø±ÙˆØ¹ Ø¨Ø§Ø²Ù‡ØŒ Ø¬Ù„ÙˆÚ¯ÛŒØ±ÛŒ Ø§Ø² Ø§Ø±Ø³Ø§Ù„ ØªÚ©Ø±Ø§Ø±ÛŒ
    $users = Db::all("SELECT id, presence_required FROM users WHERE is_active=1 AND presence_required=1");
    $targets = [];
    foreach ($users as $usr) {
      if (!_presence_is_required_for_user((int)$usr['id'], $cfg, (bool)$usr['presence_required'], _presence_today_jdate(), $slotTs)) continue;
      $dup = Db::one("SELECT id FROM notifications WHERE user_id=? AND data LIKE ? AND created_at>=DATE_SUB(NOW(),INTERVAL 2 MINUTE) LIMIT 1", [(int)$usr['id'], '%\"presence_slot\":\"'.$sl.'\"%']);
      if ($dup) continue;
      $targets[] = (int)$usr['id'];
    }
    if ($targets) {
      Push::notify($targets, 'ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø­Ø¶ÙˆØ±', "Ù„Ø·ÙØ§Ù‹ Ø¸Ø±Ù {$win} Ø¯Ù‚ÛŒÙ‚Ù‡ Ø³Ù„ÙÛŒ Ùˆ Ø¹Ú©Ø³ Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§ÛŒ Ø®Ø· Ø±Ø§ Ø§Ø±Ø³Ø§Ù„ Ú©Ù†ÛŒØ¯.", ['type'=>'presence_check','slot'=>$sl,'presence_slot'=>$sl,'request_id'=>$today.'_'.$sl,'ts'=>$slotTs,'window_minutes'=>$win]);
      $sent += count($targets);
    }
  }
  // Random verification is device-scheduled. Cron only sends fixed-time notices.
  return ['ok'=>true,'sent'=>$sent];
}, true);

// ÙÙ‡Ø±Ø³Øª Ø§Ø±Ø³Ø§Ù„â€ŒÙ‡Ø§ (Ø§Ø¯Ù…ÛŒÙ† Ùˆ Ø±ÛŒÛŒØ³ Ø§Ø¯Ø§Ø±Ù‡ Ø¨Ø§Ø²Ø±Ø³ÛŒ)
// ØªØ¨Ø¯ÛŒÙ„ Ù…Ø®ØªØµØ§Øª Ø¨Ù‡ Ø¢Ø¯Ø±Ø³ (Ù†Ø§Ù… Ø®ÛŒØ§Ø¨Ø§Ù†) Ø¨Ø§ Ø³Ø±ÙˆÛŒØ³ Ù†Ø´Ø§Ù† + Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø®Ø· Ú©Ø§Ø±Ø¨Ø±
route('GET', '/api/geo/reverse', function($p,$b,$u){
  $lat = (float)($_GET['lat'] ?? 0); $lng = (float)($_GET['lng'] ?? 0);
  if (!$lat || !$lng) Http::error('Ù…Ø®ØªØµØ§Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 400);
  $out = ['lat'=>$lat, 'lng'=>$lng, 'address'=>null, 'street'=>null, 'neighbourhood'=>null];
  // ÙØ±Ø§Ø®ÙˆØ§Ù†ÛŒ Ø³Ø±ÙˆÛŒØ³ reverse Ù†Ø´Ø§Ù† (Ú©Ù„ÛŒØ¯ Ø³Ø±ÙˆÛŒØ³)
  $key = _req_setting('neshan_service_key', '') ?: _req_setting('neshan_api_key', '');
  if ($key && function_exists('curl_init')) {
    try {
      $ch = curl_init("https://api.neshan.org/v5/reverse?lat={$lat}&lng={$lng}");
      curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER=>true, CURLOPT_TIMEOUT=>8,
        CURLOPT_HTTPHEADER=>["Api-Key: {$key}"],
        CURLOPT_SSL_VERIFYPEER=>true, CURLOPT_SSL_VERIFYHOST=>2,
      ]);
      $resp = curl_exec($ch); curl_close($ch);
      if ($resp) { $j = json_decode($resp, true);
        if (is_array($j)) {
          $out['address'] = $j['formatted_address'] ?? null;
          $out['street'] = $j['route_name'] ?? ($j['street'] ?? null);
          $out['neighbourhood'] = $j['neighbourhood'] ?? null;
        }
      }
    } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  }
  // ÛŒØ§ÙØªÙ† Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø®Ø· ØªØ¹Ø±ÛŒÙâ€ŒØ´Ø¯Ù‡ Ø¨Ø±Ø§ÛŒ Ú©Ø§Ø±Ø¨Ø± (Ø§Ø² Ø§ÛŒØ³ØªÚ¯Ø§Ù‡â€ŒÙ‡Ø§ÛŒ geofence Ø®Ø·ÙˆØ·)
  $fences = Db::all("SELECT g.name, g.center_lat, g.center_lng, l.code line_code
    FROM geofences g LEFT JOIN `lines` l ON l.id=g.line_id
    WHERE g.center_lat IS NOT NULL AND g.center_lng IS NOT NULL");
  $nearest = null; $nearestD = INF;
  foreach ($fences as $g) {
    $d = _haversine_m($lat, $lng, (float)$g['center_lat'], (float)$g['center_lng']);
    if ($d < $nearestD) { $nearestD = $d; $nearest = $g; }
  }
  if ($nearest) {
    $out['nearest_line'] = $nearest['line_code'] ?: $nearest['name'];
    $out['nearest_station'] = $nearest['name'];
    $out['distance_m'] = round($nearestD);
  }
  return $out;
}, false, 1);

route('GET', '/api/admin/presence-checks', function($p,$b,$u){
  $from = $_GET['from'] ?? date('Y-m-d'); $to = $_GET['to'] ?? $from;
  $from = date('Y-m-d', strtotime($from)); $to = date('Y-m-d', strtotime($to));
  $uid = (int)($_GET['user_id'] ?? 0);
  $cond = "pc.slot_date BETWEEN ? AND ?"; $args = [$from,$to];
  if ($uid) { $cond .= " AND pc.user_id=?"; $args[] = $uid; }
  $rows = Db::all("SELECT pc.id, pc.user_id, CONCAT(us.first_name,' ',us.last_name) name, r.title role,
      pc.slot, pc.slot_date, pc.lat, pc.lng, pc.captured_at,
      ((pc.selfie_path IS NOT NULL AND pc.selfie_path<>'') OR (pc.selfie IS NOT NULL AND pc.selfie<>'')) has_selfie, ((pc.vehicles_photo_path IS NOT NULL AND pc.vehicles_photo_path<>'') OR (pc.vehicles_photo IS NOT NULL AND pc.vehicles_photo<>'')) has_vehicles
    FROM presence_checks pc JOIN users us ON us.id=pc.user_id AND us.is_active=1 LEFT JOIN roles r ON r.id=us.role_id
    WHERE $cond ORDER BY pc.slot_date DESC, pc.slot DESC, name", $args);
  foreach ($rows as &$r) $r['captured_fa'] = fa_datetime($r['captured_at']); // ÙˆÙ‚Øª ØªÙ‡Ø±Ø§Ù† (Ø³Ø±ÙˆØ±)
  return $rows;
}, false, 4);

// Ø³Ø±Ùˆ ØªØµÙˆÛŒØ± ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ (Ø¨Ø±Ø§ÛŒ Ù‡Ø§ÛŒÙ¾Ø±Ù„ÛŒÙ†Ú© Ø§Ú©Ø³Ù„) â€” Ø§Ø¹ØªØ¨Ø§Ø±Ø³Ù†Ø¬ÛŒ ØªÙˆÚ©Ù† Ø§Ø² Ú©ÙˆØ¦Ø±ÛŒ ÛŒØ§ Ù‡Ø¯Ø±
route('GET', '/api/presence-image/{id}', function($p,$b,$u){
  // A URL must never contain a general-purpose access/refresh token.
  $queryToken = trim((string)($_GET['token'] ?? ''));
  $tok = $queryToken !== '' ? $queryToken : Http::bearer();
  $payload = $tok ? Jwt::verify($tok, $GLOBALS['CONFIG']['jwt_secret']) : null;
  $requestedKind = ($_GET['type'] ?? 'selfie') === 'vehicles' ? 'vehicles' : 'selfie';
  if ($queryToken !== '') {
    if (($payload['t'] ?? '') !== 'presence-image'
      || (int)($payload['image_id'] ?? 0) !== (int)$p['id']
      || ($payload['kind'] ?? '') !== $requestedKind) Http::error('Ù„ÛŒÙ†Ú© ØªØµÙˆÛŒØ± Ù†Ø§Ù…Ø¹ØªØ¨Ø± ÛŒØ§ Ù…Ù†Ù‚Ø¶ÛŒ Ø§Ø³Øª', 403);
  } elseif (!is_array($payload) || ($payload['t'] ?? 'a') !== 'a') Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 403);
  $actor = Db::one('SELECT u.id,u.is_active,r.is_admin,r.level FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?', [(int)($payload['sub'] ?? 0)]);
  // Ù…Ø³Ø¦ÙˆÙ„Ø§Ù† Ø³Ø·ÙˆØ­ Û± ØªØ§ Û´ Ø­Ù‚ Ø¨Ø§Ø²Ø¨ÛŒÙ†ÛŒ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø¯Ø§Ø±Ù†Ø¯ØŒ Ø­ØªÛŒ Ø§Ú¯Ø± Ù¾Ø±Ú†Ù… is_admin Ù†Ø¯Ø§Ø´ØªÙ‡ Ø¨Ø§Ø´Ù†Ø¯.
  if (!_presence_image_review_allowed($actor)) Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª', 403);
  $deviceType = (string)($payload['dt'] ?? 'web');
  $deviceId = (string)($payload['device_id'] ?? '');
  if ($deviceId === '') Http::error('Ù†Ø´Ø³Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 403);
  $session = Db::one('SELECT revoked_at FROM user_sessions WHERE user_id=? AND device_type=? AND device_id=? LIMIT 1', [(int)$actor['id'], $deviceType, $deviceId]);
  if (!$session || $session['revoked_at']) Http::error('Ù†Ø´Ø³Øª Ù…Ù†Ù‚Ø¶ÛŒ ÛŒØ§ Ø¨Ø§Ø·Ù„ Ø´Ø¯Ù‡ Ø§Ø³Øª', 403);
  $type = $requestedKind === 'vehicles' ? 'vehicles_photo' : 'selfie';
  $pathCol = $type . '_path';
  $r = Db::one("SELECT $type img, $pathCol pth FROM presence_checks WHERE id=?", [$p['id']]);
  if (!$r) { http_response_code(404); exit('not found'); }
  if (!empty($r['pth'])) { Media::serve($r['pth']); } // Ø®Ø±ÙˆØ¬ÛŒ ÙØ§ÛŒÙ„ + exit
  if (!$r['img']) { http_response_code(404); exit('not found'); }
  $data = $r['img'];
  // data:image/...;base64,XXXX  â†’ Ø®Ø±ÙˆØ¬ÛŒ Ø¨Ø§ÛŒÙ†Ø±ÛŒ
  if (preg_match('/^data:(image\/\w+);base64,(.*)$/s', $data, $m)) {
    header('Content-Type: '.$m[1]);
    echo base64_decode($m[2]); exit;
  }
  header('Content-Type: image/jpeg'); echo $data; exit;
}, true);

// Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø­Ø¶ÙˆØ± Ø¨Ø§ Ù‡Ø§ÛŒÙ¾Ø±Ù„ÛŒÙ†Ú© Ø¹Ú©Ø³â€ŒÙ‡Ø§
route('GET', '/api/admin/presence-checks/export', function($p,$b,$u){
  $from = $_GET['from'] ?? date('Y-m-d'); $to = $_GET['to'] ?? $from;
  $from = date('Y-m-d', strtotime($from)); $to = date('Y-m-d', strtotime($to));
  $uid = (int)($_GET['user_id'] ?? 0);
  $cond = "pc.slot_date BETWEEN ? AND ?"; $args=[$from,$to];
  if ($uid) { $cond .= " AND pc.user_id=?"; $args[]=$uid; }
  $rows = Db::all("SELECT pc.id, CONCAT(us.first_name,' ',us.last_name) name, r.title role, pc.slot, pc.slot_date,
      pc.lat, pc.lng, pc.captured_at, ((pc.selfie_path IS NOT NULL AND pc.selfie_path<>'') OR (pc.selfie IS NOT NULL AND pc.selfie<>'')) has_selfie, ((pc.vehicles_photo_path IS NOT NULL AND pc.vehicles_photo_path<>'') OR (pc.vehicles_photo IS NOT NULL AND pc.vehicles_photo<>'')) has_vehicles
    FROM presence_checks pc JOIN users us ON us.id=pc.user_id AND us.is_active=1 LEFT JOIN roles r ON r.id=us.role_id
    WHERE $cond ORDER BY pc.slot_date DESC, pc.slot DESC, name", $args);
  // Exported URLs expire after one day and are restricted to their own image.
  $base = (isset($_SERVER['HTTPS'])&&$_SERVER['HTTPS']!=='off'?'https':'http').'://'.($_SERVER['HTTP_HOST'] ?? '').'/api/presence-image/';
  $SLOT = ['morning'=>'ØµØ¨Ø­','noon'=>'Ø¸Ù‡Ø±','evening'=>'Ø¹ØµØ±','1'=>'Ø¨Ø§Ø²Ù‡Ù” Û±','2'=>'Ø¨Ø§Ø²Ù‡Ù” Û²','3'=>'Ø¨Ø§Ø²Ù‡Ù” Û³'];
  header('Content-Type: text/csv; charset=UTF-8');
  header('Content-Disposition: attachment; filename="presence_'.$from.'_'.$to.'.csv"');
  echo "\xEF\xBB\xBF"; $out=fopen('php://output','w');
  fputcsv($out, ['Ù†Ø§Ù…','Ø³Ù…Øª','ØªØ§Ø±ÛŒØ®','Ø¨Ø§Ø²Ù‡','Ø²Ù…Ø§Ù† Ø¯Ø±ÛŒØ§ÙØª (ØªÙ‡Ø±Ø§Ù†)','Ø¹Ø±Ø¶ Ø¬ØºØ±Ø§ÙÛŒØ§ÛŒÛŒ','Ø·ÙˆÙ„ Ø¬ØºØ±Ø§ÙÛŒØ§ÛŒÛŒ','Ø¹Ú©Ø³ Ø³Ù„ÙÛŒ','Ø¹Ú©Ø³ Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§']);
  foreach ($rows as $r) {
    $selfie = $r['has_selfie'] ? '=HYPERLINK("'.$base.$r['id'].'?type=selfie&token='._presence_image_token($u,$r['id'],'selfie',86400).'","Ù…Ø´Ø§Ù‡Ø¯Ù‡Ù” Ø³Ù„ÙÛŒ")' : 'â€”';
    $veh = $r['has_vehicles'] ? '=HYPERLINK("'.$base.$r['id'].'?type=vehicles&token='._presence_image_token($u,$r['id'],'vehicles',86400).'","Ù…Ø´Ø§Ù‡Ø¯Ù‡Ù” Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§")' : 'â€”';
    fputcsv($out, [$r['name'], $r['role'], $r['slot_date'], $SLOT[$r['slot']]??$r['slot'], fa_datetime($r['captured_at']), $r['lat'], $r['lng'], $selfie, $veh]);
  }
  fclose($out); exit;
}, false, 4);

// ØªØµØ§ÙˆÛŒØ± ÛŒÚ© Ø«Ø¨Øª Ø®Ø§Øµ
route('GET', '/api/admin/presence-checks/{id}', function($p,$b,$u){
  $r = Db::one("SELECT pc.*, CONCAT(us.first_name,' ',us.last_name) name FROM presence_checks pc JOIN users us ON us.id=pc.user_id AND us.is_active=1 WHERE pc.id=?", [$p['id']]);
  if (!$r) Http::error('ÛŒØ§ÙØª Ù†Ø´Ø¯', 404);
  // Short-lived, image-specific URL tokens; never embed the logged-in user's access token.
  $hasSelfie = !empty($r['selfie_path']) || !empty($r['selfie']);
  $hasVeh = !empty($r['vehicles_photo_path']) || !empty($r['vehicles_photo']);
  $r['selfie'] = $hasSelfie ? ('/api/presence-image/'.$r['id'].'?type=selfie&token='.urlencode(_presence_image_token($u,$r['id'],'selfie'))) : null;
  $r['vehicles_photo'] = $hasVeh ? ('/api/presence-image/'.$r['id'].'?type=vehicles&token='.urlencode(_presence_image_token($u,$r['id'],'vehicles'))) : null;
  unset($r['selfie_path'], $r['vehicles_photo_path']);
  return $r;
}, false, 4);

// ØªØ®Ù„ÙØ§Øª Ø¹Ø¯Ù… Ø§Ø±Ø³Ø§Ù„ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ (Ù¾ÙˆÛŒØ§): Ø¨Ø±Ø§ÛŒ Ù‡Ø± Ú©Ø§Ø±Ø¨Ø± Ù…Ø´Ù…ÙˆÙ„ Ã— Ù‡Ø± Ø¨Ø§Ø²Ù‡Ù” Ú¯Ø°Ø´ØªÙ‡ Ú©Ù‡ Ø«Ø¨Øª Ù†Ú©Ø±Ø¯Ù‡
route('GET', '/api/admin/presence-violations', function($p,$b,$u){
  $from = $_GET['from'] ?? date('Y-m-d'); $to = $_GET['to'] ?? $from;
  $from = date('Y-m-d', strtotime($from)); $to = date('Y-m-d', strtotime($to));
  $cfgRow = Db::one("SELECT value FROM app_settings WHERE `key`='presence_check'");
  $cfg = $cfgRow ? json_decode($cfgRow['value'], true) : [];
  if (empty($cfg['enabled'])) return [];
  $grace = (int)($cfg['grace_minutes'] ?? 15);
  $users = Db::all("SELECT u.id, CONCAT(u.first_name,' ',u.last_name) name, r.title role FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.is_active=1 AND u.presence_required=1");
  $done = Db::all("SELECT user_id, slot_date, slot FROM presence_checks WHERE slot_date BETWEEN ? AND ?", [$from,$to]);
  $doneSet = [];
  foreach ($done as $d) $doneSet[$d['user_id'].'|'.$d['slot_date'].'|'.$d['slot']] = true;
  $out=[]; $now=time();

  // No centrally issued random times exist. Do not fabricate missed checks.
  if(!empty($cfg['random_enabled'])||!empty($cfg['smart_enabled'])) return [];

  $slots = $cfg['slots'] ?? []; if (!$slots) return [];
  $aud = $cfg['audience'] ?? 'all_required';
  foreach($done as $d) $doneSet[$d['user_id'].'|'.$d['slot_date'].'|'.$d['slot']] = true;
  $start = strtotime($from); $end = strtotime($to);
  for ($day = $start; $day <= $end; $day += 86400) {
    $ds = date('Y-m-d', $day);
    foreach ($users as $usr) {
      foreach ($slots as $sl) {
        $deadline = strtotime($ds.' '.$sl.':00') + $grace*60;
        if ($deadline > $now) continue;
        if ($aud === 'shift_only' && !_presence_user_in_shift((int)$usr['id'], $ds, strtotime($ds.' '.$sl.':00'))) continue;
        if (empty($doneSet[$usr['id'].'|'.$ds.'|'.$sl])) {
          $out[] = ['user_id'=>(int)$usr['id'],'name'=>$usr['name'],'role'=>$usr['role'],'slot_date'=>$ds,'slot'=>$sl,'type'=>'Ø¹Ø¯Ù… Ø§Ø±Ø³Ø§Ù„ ØµØ­Øªâ€ŒØ³Ù†Ø¬ÛŒ Ø­Ø¶ÙˆØ±'];
        }
      }
    }
  }
  return $out;
}, false, 4);

// ---------------- Ù¾ÛŒØ§Ù…Ú© (Ù†Ú¯ÛŒÙ† Ø§Ø±ØªØ¨Ø§Ø·) ----------------
// Translate the shared credit decision to an HTTP error outside the lock.
function _sms_checked_send(array $mobiles,string $message,string $kind,?int $uid): array {
  try { return SmsWebBulk::sendChecked($mobiles,$message,$kind,$uid); }
  catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
}
function _sms_checked_campaign(array $items,string $kind,int $uid): array {
  try { return SmsWebBulk::sendCampaign($items,$kind,$uid); }
  catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
}
// Ø§Ø¹ØªØ¨Ø§Ø± Ø¨Ø§Ù‚ÛŒÙ…Ø§Ù†Ø¯Ù‡ (Ø§Ø¯Ù…ÛŒÙ†)
route('GET', '/api/admin/sms/credit', fn($p,$b,$u) => Sms::credit(), false, ADMIN);

// Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù†/Ø®ÙˆØ¯Ø±ÙˆÙ‡Ø§ÛŒ ÙØ§Ù‚Ø¯ Ù¾Ø±ÙˆØ§Ù†Ù‡Ù” Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ Ù…Ø¹ØªØ¨Ø± (Ø¨Ø±Ø§ÛŒ Ù¾ÛŒØ§Ù…Ú© Ùˆ ØªØ°Ú©Ø±)
route('GET', '/api/my/no-oplic', function($p,$b,$u){
  $lineIds = user_line_ids($u); // null=Ù‡Ù…Ù‡ØŒ Ø¢Ø±Ø§ÛŒÙ‡=Ù…Ø­Ø¯ÙˆØ¯
  $where = "(d.op_lic_status IS NULL OR d.op_lic_status NOT LIKE '%ÙØ¹Ø§Ù„%' OR d.op_lic_status='Ù…Ù†Ù‚Ø¶ÛŒ' OR d.op_lic_status='')";
  $params = [];
  $join = "LEFT JOIN vehicles v ON v.owner_national_id = d.national_id LEFT JOIN `lines` l ON l.id = v.line_id";
  if (is_array($lineIds)) {
    if (!$lineIds) return [];
    $in = implode(',', array_fill(0, count($lineIds), '?'));
    $where .= " AND v.line_id IN ($in)";
    $params = $lineIds;
  }
  $rows = Db::all("SELECT d.id, d.national_id, d.first_name, d.last_name, d.mobile,
      d.op_lic_status, d.op_lic_expire, v.plate, COALESCE(l.code, v.line_text) line
    FROM drivers d $join
    WHERE $where
    GROUP BY d.id
    ORDER BY d.last_name LIMIT 3000", $params);
  return $rows;
});

// Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ø¨Ù‡ Ø±Ø§Ù†Ù†Ø¯Ù‡â€ŒØ§ÛŒ Ú©Ù‡ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ Ù†Ø¯Ø§Ø±Ø¯
route('POST', '/api/admin/oplic-sms', function($p,$b,$u){
  if (!_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø¯Ø³ØªØ±Ø³ÛŒ Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ù†Ø¯Ø§Ø±ÛŒØ¯', 403);
  if (!Sms::isEnabled()) Http::error('Ø³Ø±ÙˆÛŒØ³ Ù¾ÛŒØ§Ù…Ú© ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª', 400);
  $nid = trim($b['national_id'] ?? '');
  if ($nid === '') Http::error('Ú©Ø¯ Ù…Ù„ÛŒ Ù„Ø§Ø²Ù… Ø§Ø³Øª', 400);
  $drv = Db::one("SELECT first_name,last_name,mobile FROM drivers WHERE national_id=?", [$nid]);
  if (!$drv || empty($drv['mobile'])) Http::error('Ø±Ø§Ù†Ù†Ø¯Ù‡ ÛŒØ§ Ù…ÙˆØ¨Ø§ÛŒÙ„ ÛŒØ§ÙØª Ù†Ø´Ø¯', 404);
  $tpl = _req_setting('oplic_sms_template', 'ØªØ§Ú©Ø³ÛŒØ±Ø§Ù† Ú¯Ø±Ø§Ù…ÛŒ {name}ØŒ Ù¾Ø±ÙˆØ§Ù†Ù‡Ù” Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ Ø®ÙˆØ¯Ø±ÙˆÛŒ Ø´Ù…Ø§ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª. Ù„Ø·ÙØ§Ù‹ Ø¬Ù‡Øª ØªÙ…Ø¯ÛŒØ¯ Ø§Ù‚Ø¯Ø§Ù… ÙØ±Ù…Ø§ÛŒÛŒØ¯.');
  $msg = strtr($tpl, ['{name}'=>trim(($drv['first_name']??'').' '.($drv['last_name']??''))]);
  $res=_sms_checked_send([$drv['mobile']], $msg, 'oplic', (int)$u['id']);
  if (empty($res['ok'])) Http::error($res['error']??'Ø§Ø±Ø³Ø§Ù„ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯',400);
  return ['ok'=>true];
});

// Ù…Ø§Ù†Ø¯Ù‡ Ø§Ø¹ØªØ¨Ø§Ø± + ØªØ¹Ø¯Ø§Ø¯ Ù¾ÛŒØ§Ù…Ú© ÙØ§Ø±Ø³ÛŒ/Ø§Ù†Ú¯Ù„ÛŒØ³ÛŒ Ù‚Ø§Ø¨Ù„ Ø§Ø±Ø³Ø§Ù„ Ø¨Ø± Ø§Ø³Ø§Ø³ Ù‡Ø²ÛŒÙ†Ù‡Ù” Ù‡Ø± Ù¾ÛŒØ§Ù…Ú©
route('GET', '/api/admin/sms/capacity', function($p,$b,$u){
  header('Cache-Control: private, no-store, max-age=0');
  return Sms::capacity();
}, false, ADMIN);
// Admin-only, isolated settings and status. General settings cannot overwrite
// a live alert claim or stale configuration from another tab.
route('GET', '/api/admin/sms/low-credit-alert', function($p,$b,$u){
  header('Cache-Control: private, no-store, max-age=0');
  return SmsCreditAlert::settings();
}, false, ADMIN);
route('PUT', '/api/admin/sms/low-credit-alert', function($p,$b,$u){
  try { return SmsCreditAlert::save($b); }
  catch (InvalidArgumentException $e) { Http::error($e->getMessage(),422); }
  catch (RuntimeException $e) { if($e->getCode()===409) Http::error($e->getMessage(),409); throw $e; }
}, false, ADMIN);
// Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ø§Ø±Ø³Ø§Ù„ Ø±ÙˆØ²Ø§Ù†Ù‡Ù” Ú©Ù„
route('GET', '/api/admin/sms/limit', function($p,$b,$u){
  $g = function($k) { $r=Db::one("SELECT value FROM app_settings WHERE `key`=?",[$k]); return $r ? json_decode($r['value'],true) : null; };
  return ['global_limit'=>(int)($g('sms_daily_limit')??0), 'credit'=>Sms::isEnabled() ? Sms::credit() : null];
}, false, ADMIN);
route('POST', '/api/admin/sms/limit', function($p,$b,$u){
  // Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ú©Ù„ÛŒ Ø±ÙˆØ²Ø§Ù†Ù‡ Ø¨Ø±Ø§ÛŒ Ù‡Ù…Ù‡Ù” Ú©Ø§Ø±Ø¨Ø±Ø§Ù†
  Db::run("INSERT INTO app_settings(`key`,value) VALUES('sms_daily_limit',?) ON DUPLICATE KEY UPDATE value=VALUES(value)", [json_encode((int)($b['global_limit']??0))]);
  // Ù…Ø­Ø¯ÙˆØ¯ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ø§Ø®ØªØµØ§ØµÛŒ Ù‡Ø± Ú©Ø§Ø±Ø¨Ø± (Ø¢Ø±Ø§ÛŒÙ‡Ù” [{user_id, limit}])
  if (!empty($b['user_limits']) && is_array($b['user_limits'])) {
    foreach ($b['user_limits'] as $ul) {
      $uid = (int)($ul['user_id']??0); $lim = (int)($ul['limit']??0);
      if (!$uid) continue;
      Db::run("INSERT INTO app_settings(`key`,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)", ["sms_limit_user_{$uid}", json_encode($lim)]);
    }
  }
  return ['ok'=>true];
}, false, ADMIN);
// Ø§Ø¹ØªØ¨Ø§Ø± Ø§Ù…Ø±ÙˆØ² Ù‡Ø± Ú©Ø§Ø±Ø¨Ø±
route('GET', '/api/admin/sms/usage', function($p,$b,$u){
  return Db::all("SELECT sent_by, u.first_name, u.last_name, COUNT(*) sent_today FROM sms_log sl JOIN users u ON u.id=sl.sent_by WHERE DATE(sl.created_at)=CURDATE() GROUP BY sl.sent_by ORDER BY sent_today DESC", []);
}, false, ADMIN);
// Ø§Ø±Ø³Ø§Ù„ Ø¢Ø²Ù…Ø§ÛŒØ´ÛŒ (Ø§Ø¯Ù…ÛŒÙ†)
route('POST', '/api/admin/sms/test', function($p,$b,$u){
  $to = trim($b['mobile'] ?? ''); if ($to==='') Http::error('Ø´Ù…Ø§Ø±Ù‡Ù” Ù…Ù‚ØµØ¯ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯',400);
  return _sms_checked_send([$to], $b['message'] ?? 'Ù¾ÛŒØ§Ù… Ø¢Ø²Ù…Ø§ÛŒØ´ÛŒ Ø³Ø§Ù…Ø§Ù†Ù‡Ù” Ù…Ø¯ÛŒØ±ÛŒØª Ø®Ø·ÙˆØ·', 'test', (int)$u['id']);
}, false, ADMIN);

// Ù‚Ø§Ù„Ø¨â€ŒÙ‡Ø§ÛŒ Ù¾ÛŒØ§Ù…Ú© ØªØ¹Ø±ÛŒÙâ€ŒØ´Ø¯Ù‡ ØªÙˆØ³Ø· Ø§Ø¯Ù…ÛŒÙ† (ÙÛŒÙ„ØªØ±Ø´Ø¯Ù‡ Ø¨Ø± Ø§Ø³Ø§Ø³ Ø¯Ø³ØªØ±Ø³ÛŒ Ù†Ù‚Ø´Ù Ú©Ø§Ø±Ø¨Ø±)
route('GET', '/api/sms/templates', function($p,$b,$u){
  $r = Db::one("SELECT value FROM app_settings WHERE `key`='sms_templates'");
  $all = $r ? (json_decode($r['value'], true) ?: []) : [];
  $roleId = (int)($u['role_id'] ?? 0);
  $isAdmin = !empty($u['is_admin']);
  $out = [];
  foreach ($all as $t) {
    $roles = $t['roles'] ?? null; // null/Ø®Ø§Ù„ÛŒ = Ø¨Ø±Ø§ÛŒ Ù‡Ù…Ù‡
    if ($isAdmin || empty($roles) || !is_array($roles) || in_array($roleId, array_map('intval',$roles))) {
      $out[] = ['title'=>$t['title'] ?? '', 'body'=>$t['body'] ?? '', 'category'=>$t['category'] ?? ''];
    }
  }
  return $out;
});

// Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ø®Ø·ÙˆØ·Ù Ú©Ø§Ø±Ø¨Ø± Ø¬Ø§Ø±ÛŒ (Ø¨Ø±Ø§ÛŒ Ø§Ù†ØªØ®Ø§Ø¨ Ú¯ÛŒØ±Ù†Ø¯Ù‡) â€” idØŒ Ù†Ø§Ù…ØŒ Ù…ÙˆØ¨Ø§ÛŒÙ„
route('GET', '/api/my/sms-drivers', function($p,$b,$u){
  // Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Ú©Ø§Ø±Ø¨Ø± (ØªØ§Ø¨Ø¹ Ø§Ø³ØªØ§Ù†Ø¯Ø§Ø±Ø¯: Ø¢Ø±Ø§ÛŒÙ‡ Ø®Ø·ÙˆØ·ØŒ null Ø¨Ø±Ø§ÛŒ Ø§Ø¯Ù…ÛŒÙ†Ù Ø¨Ø¯ÙˆÙ†â€ŒØ®Ø·ØŒ [] Ø¨Ø±Ø§ÛŒ ØºÛŒØ±Ø§Ø¯Ù…ÛŒÙ† Ø¨Ø¯ÙˆÙ†â€ŒØ®Ø·)
  $ids = user_line_ids($u);
  // Ø§Ø¯Ù…ÛŒÙ† Ø¨Ø¯ÙˆÙ† Ø®Ø· Ù…Ø´Ø®Øµ â†’ Ù‡Ù…Ù‡Ù” Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ø¯Ø§Ø±Ø§ÛŒ Ù…ÙˆØ¨Ø§ÛŒÙ„
  if ($ids === null) {
    return Db::all(
      "SELECT DISTINCT d.id, CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,'')) name, d.mobile,
              (SELECT v.line_id FROM vehicle_drivers vd JOIN vehicles v ON v.id=vd.vehicle_id WHERE vd.driver_id=d.id LIMIT 1) line_id
       FROM drivers d WHERE d.mobile IS NOT NULL AND d.mobile<>'' ORDER BY d.last_name LIMIT 5000");
  }
  if (!is_array($ids) || !$ids) return [];
  $in = implode(',', array_fill(0, count($ids), '?'));
  // Ø§ØªØµØ§Ù„ ØµØ­ÛŒØ­ Ø±Ø§Ù†Ù†Ø¯Ù‡â†’Ø®Ø· Ø§Ø² Ø·Ø±ÛŒÙ‚ vehicle_drivers â†’ vehicles.line_id
  return Db::all(
    "SELECT DISTINCT d.id, CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,'')) name, d.mobile, v.line_id
     FROM drivers d
     JOIN vehicle_drivers vd ON vd.driver_id=d.id
     JOIN vehicles v ON v.id=vd.vehicle_id
     WHERE v.line_id IN ($in) AND d.mobile IS NOT NULL AND d.mobile<>'' ORDER BY d.last_name LIMIT 5000", $ids);
});

// Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ø¨Ù‡ Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ùˆ/ÛŒØ§ Ø´Ù…Ø§Ø±Ù‡â€ŒÙ‡Ø§ÛŒ Ø¯Ø³ØªÛŒ (Ú©Ø§Ø±Ø¨Ø± Ù…Ø¬Ø§Ø²)
// ===== Ù¾ÛŒØ§Ù…Ú© Ú¯Ø±ÙˆÙ‡ÛŒ Ø¢Ø¨ÙˆÙ†Ù…Ø§Ù† =====
// Ù¾ÛŒØ´â€ŒÙ†Ù…Ø§ÛŒØ´: Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù†ÛŒ Ú©Ù‡ ÙÛŒØ´ Ù¾Ø±Ø¯Ø§Ø®Øªâ€ŒÙ†Ø´Ø¯Ù‡ Ø¯Ø§Ø±Ù†Ø¯ (ÙÛŒÙ„ØªØ± Ø¨Ø± Ø§Ø³Ø§Ø³ ØªØ§Ø±ÛŒØ® ÙÛŒØ´ Ùˆ Ø®Ø·)
// Ù„ÛŒØ³Øª ØªØ§Ø±ÛŒØ®â€ŒÙ‡Ø§ÛŒ ÙÛŒØ´ Ù…ÙˆØ¬ÙˆØ¯ Ø¯Ø± Ø¯ÛŒØªØ§Ø¨ÛŒØ³ + Ø®Ø·ÙˆØ· Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ú©Ø§Ø±Ø¨Ø± (Ø¨Ø±Ø§ÛŒ Ø¯Ø±Ø§Ù¾â€ŒØ¯Ø§ÙˆÙ†)
route('GET', '/api/admin/bill-sms/options', function($p,$b,$u){
  if (!_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø¯Ø³ØªØ±Ø³ÛŒ Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ù†Ø¯Ø§Ø±ÛŒØ¯', 403);
  $dates = array_column(Db::all("SELECT DISTINCT pay_date FROM bills WHERE pay_date IS NOT NULL AND pay_date <> '' ORDER BY pay_date DESC LIMIT 500"), 'pay_date');
  // Ø®Ø·ÙˆØ· Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ú©Ø§Ø±Ø¨Ø±
  $myLines = user_line_ids($u); // null=Ù‡Ù…Ù‡ (Ø§Ø¯Ù…ÛŒÙ†)ØŒ Ø¢Ø±Ø§ÛŒÙ‡=Ù…Ø­Ø¯ÙˆØ¯
  if (is_array($myLines) && $myLines) {
    $in = implode(',', array_fill(0, count($myLines), '?'));
    $lines = Db::all("SELECT id, code, origin, destination FROM `lines` WHERE id IN ($in) ORDER BY code", $myLines);
  } else {
    $lines = Db::all("SELECT id, code, origin, destination FROM `lines` ORDER BY code");
  }
  // Ù…Ø®Ø§Ø·Ø¨ÛŒÙ† Ø°Ø®ÛŒØ±Ù‡â€ŒØ´Ø¯Ù‡Ù” Ú©Ø§Ø±Ø¨Ø± Ø¨Ø±Ø§ÛŒ Ú¯ÛŒØ±Ù†Ø¯Ú¯Ø§Ù† Ø®Ø§Ø±Ø¬ Ø§Ø² Ù„ÛŒØ³Øª
  $contacts = [];
  try { $contacts = Db::all("SELECT id, name, phone FROM sms_contacts WHERE user_id=? ORDER BY name", [$u['id']]); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  return ['dates'=>$dates, 'lines'=>$lines, 'contacts'=>$contacts];
}, false, 1);

// Ø³Ø§Ø®Øª Ø´Ø±Ø· Ù…Ø´ØªØ±Ú© Ø¨Ø±Ø§ÛŒ ÙÛŒÙ„ØªØ± ÙÛŒØ´â€ŒÙ‡Ø§
function _bill_filter($b, $u) {
  // Ù¾Ø±Ø¯Ø§Ø®Øªâ€ŒÙ†Ø´Ø¯Ù‡ = Ù‡Ø± Ú†ÛŒØ²ÛŒ Ú©Ù‡ Ø´Ø§Ù…Ù„ Â«Ù¾Ø±Ø¯Ø§Ø®Øª Ø´Ø¯Ù‡Â»/Â«Ù¾Ø±Ø¯Ø§Ø®Øªâ€ŒØ´Ø¯Ù‡Â» Ù†Ø¨Ø§Ø´Ø¯ (Ù…Ù‚Ø§ÙˆÙ… Ø¨Ù‡ Ù†ÛŒÙ…â€ŒÙØ§ØµÙ„Ù‡)
  $where = "(status IS NULL OR (REPLACE(status,'â€Œ','') NOT LIKE '%Ù¾Ø±Ø¯Ø§Ø®Øª Ø´Ø¯Ù‡%' AND REPLACE(status,'â€Œ','') NOT LIKE '%Ù¾Ø±Ø¯Ø§Ø®ØªØ´Ø¯Ù‡%'))"; $params = [];
  $fromD = trim($b['from_date'] ?? ''); $toD = trim($b['to_date'] ?? '');
  $payDate = trim($b['pay_date'] ?? '');
  if ($payDate !== '') { $where .= " AND pay_date = ?"; $params[] = $payDate; }
  elseif ($fromD !== '' && $toD !== '') { $where .= " AND pay_date BETWEEN ? AND ?"; $params[] = $fromD; $params[] = $toD; }
  elseif ($fromD !== '') { $where .= " AND pay_date >= ?"; $params[] = $fromD; }
  elseif ($toD !== '') { $where .= " AND pay_date <= ?"; $params[] = $toD; }
  // Ú†Ù†Ø¯ Ø®Ø· (Ø¢Ø±Ø§ÛŒÙ‡Ù” Ú©Ø¯Ù‡Ø§ÛŒ Ø®Ø·) ÛŒØ§ ÛŒÚ© Ø®Ø· Ù…ØªÙ†ÛŒ
  // ØªØ·Ø¨ÛŒÙ‚ Ø¯Ù‚ÛŒÙ‚: Ú©Ø¯ Ø®Ø· Ù‡Ù…ÛŒØ´Ù‡ Ø§Ø¨ØªØ¯Ø§ÛŒ line_text Ø§Ø³Øª (Ù‚Ø§Ù„Ø¨: Â«Ú©Ø¯ - Ù…Ø¨Ø¯Ø£ - Ù…Ù‚ØµØ¯Â»)
  // Ù¾Ø³ Ø§Ø² LIKE 'code -%' ÛŒØ§ ØªØ³Ø§ÙˆÛŒ Ø¯Ù‚ÛŒÙ‚ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù…ÛŒâ€ŒÚ©Ù†ÛŒÙ… ØªØ§ Ø®Ø· Û± Ø¨Ø§ Û±Û°Û°ØŒ Û²Û±Û² Ùˆâ€¦ Ø§Ø´ØªØ¨Ø§Ù‡ Ù†Ø´ÙˆØ¯.
  $lineMatch = function($lc) {
    $lc = trim($lc);
    // Ø§Ù„Ú¯ÙˆÙ‡Ø§: Â«1 - ...Â» ÛŒØ§ Â«1- ...Â» ÛŒØ§ Ø¯Ù‚ÛŒÙ‚Ø§Ù‹ Â«1Â» ÛŒØ§ Â«1 Â»
    return ["(line_text = ? OR line_text LIKE ? OR line_text LIKE ? OR line_text LIKE ?)",
            [$lc, "$lc - %", "$lc-%", "$lc %"]];
  };
  $lines = $b['lines'] ?? null;
  if (is_array($lines) && $lines) {
    $ors = []; foreach ($lines as $lc) { list($cond,$prm) = $lineMatch($lc); $ors[] = $cond; foreach ($prm as $x) $params[] = $x; }
    $where .= " AND (" . implode(' OR ', $ors) . ")";
  } elseif (!empty($b['line'])) {
    list($cond,$prm) = $lineMatch($b['line']); $where .= " AND $cond"; foreach ($prm as $x) $params[] = $x;
  }
  return [$where, $params];
}

route('POST', '/api/admin/bill-sms/preview', function($p,$b,$u){
  if (!_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø¯Ø³ØªØ±Ø³ÛŒ Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ù†Ø¯Ø§Ø±ÛŒØ¯', 403);
  list($where, $params) = _bill_filter($b, $u);
  // Ø´Ù…Ø§Ø±Ø´ Ú©Ù„ ÙÛŒØ´â€ŒÙ‡Ø§ÛŒ Ù…Ù†Ø·Ø¨Ù‚ Ø¨Ø§ ÙÛŒÙ„ØªØ± (Ø¨Ø¯ÙˆÙ† Ø´Ø±Ø· Ù…ÙˆØ¨Ø§ÛŒÙ„) Ø¨Ø±Ø§ÛŒ ØªØ´Ø®ÛŒØµ
  $totalMatch = (int)(Db::one("SELECT COUNT(*) n, COALESCE(SUM(amount),0) s FROM bills WHERE $where", $params)['n'] ?? 0);
  $noPhone = (int)(Db::one("SELECT COUNT(*) n FROM bills WHERE $where AND (phone IS NULL OR phone='')", $params)['n'] ?? 0);
  // Ù‡Ø± ÙÛŒØ´ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ø¬Ø¯Ø§Ú¯Ø§Ù†Ù‡ (Ù†Ù‡ Ú¯Ø±ÙˆÙ‡â€ŒØ¨Ù†Ø¯ÛŒ per phone) â€” Ù…Ø§Ù†Ù†Ø¯ Ù¾ÛŒØ§Ù…Ú© ØªÚ©ÛŒ
  $rows = Db::all("SELECT bill_id, pay_id, person_title, national_id, amount, phone, plate, line_text
    FROM bills WHERE $where AND phone IS NOT NULL AND phone <> '' ORDER BY amount DESC LIMIT 5000", $params);
  $totalAmount = array_sum(array_map(fn($r)=>(int)$r['amount'], $rows));
  $tpl = _req_setting('bill_bulk_sms_template', "Ø±Ø§Ù†Ù†Ø¯Ù‡ Ú¯Ø±Ø§Ù…ÛŒ {name}ØŒ Ù‚Ø¨Ø¶ Ø¢Ø¨ÙˆÙ†Ù…Ø§Ù† Ø´Ù…Ø§ Ø¨Ù‡ Ø´Ù†Ø§Ø³Ù‡Ù” {bill_id} Ùˆ Ù…Ø¨Ù„Øº {amount} Ø±ÛŒØ§Ù„ Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ù¾Ø±Ø¯Ø§Ø®Øª Ø§Ø³Øª. Ù¾Ø±Ø¯Ø§Ø®Øª Ø¢Ù†Ù„Ø§ÛŒÙ†:\n{pay_url}");
  $mk = function($r) use ($tpl) {
    $payUrl = (!empty($r['bill_id']) && !empty($r['pay_id']))
      ? "https://epay.mashhad.ir/CityUsers/OnLineBillPay.aspx?BillId={$r['bill_id']}&PayId={$r['pay_id']}&Cell={$r['phone']}" : '';
    return strtr($tpl, [
      '{name}'=>$r['person_title']?:'Ø±Ø§Ù†Ù†Ø¯Ù‡', '{bill_id}'=>$r['bill_id']?:'', '{pay_id}'=>$r['pay_id']?:'',
      '{amount}'=>number_format((int)$r['amount']), '{plate}'=>$r['plate']?:'', '{line}'=>$r['line_text']?:'', '{pay_url}'=>$payUrl,
    ]);
  };
  $first5 = array_map(fn($r)=>['name'=>$r['person_title'],'phone'=>$r['phone'],'msg'=>$mk($r)], array_slice($rows, 0, 5));
  $last5 = array_map(fn($r)=>['name'=>$r['person_title'],'phone'=>$r['phone'],'msg'=>$mk($r)], array_slice($rows, -5));
  return ['count'=>count($rows), 'total_amount'=>$totalAmount, 'recipients'=>$rows, 'preview_first'=>$first5, 'preview_last'=>$last5,
          'total_match'=>$totalMatch, 'no_phone'=>$noPhone,
          'last_msg'=>$rows?$mk($rows[count($rows)-1]):''];
}, false, 1);

route('POST', '/api/admin/bill-sms/send', function($p,$b,$u){
  if (!_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø¯Ø³ØªØ±Ø³ÛŒ Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ù†Ø¯Ø§Ø±ÛŒØ¯', 403);
  if (!Sms::isEnabled()) Http::error('Ø³Ø±ÙˆÛŒØ³ Ù¾ÛŒØ§Ù…Ú© Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª', 400);
  list($where, $params) = _bill_filter($b, $u);
  // Ù‡Ø± ÙÛŒØ´ Ø¬Ø¯Ø§Ú¯Ø§Ù†Ù‡ Ø§Ø±Ø³Ø§Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯ (Ø´Ø§Ù…Ù„ Ø´Ù†Ø§Ø³Ù‡Ù” Ù‚Ø¨Ø¶/Ù¾Ø±Ø¯Ø§Ø®Øª/Ù…Ø¨Ù„Øº/Ù„ÛŒÙ†Ú© Ø¯Ø±Ú¯Ø§Ù‡)
  $rows = Db::all("SELECT bill_id, pay_id, person_title, amount, phone, plate, line_text
    FROM bills WHERE $where AND phone IS NOT NULL AND phone <> '' ORDER BY amount DESC LIMIT 5000", $params);
  if (!$rows) Http::error('Ù‡ÛŒÚ† ÙÛŒØ´ Ø¨Ø¯Ù‡ÛŒ Ø¨Ø§ Ø§ÛŒÙ† ÙÛŒÙ„ØªØ± ÛŒØ§ÙØª Ù†Ø´Ø¯', 404);
  $tpl = _req_setting('bill_bulk_sms_template', "Ø±Ø§Ù†Ù†Ø¯Ù‡ Ú¯Ø±Ø§Ù…ÛŒ {name}ØŒ Ù‚Ø¨Ø¶ Ø¢Ø¨ÙˆÙ†Ù…Ø§Ù† Ø´Ù…Ø§ Ø¨Ù‡ Ø´Ù†Ø§Ø³Ù‡Ù” {bill_id} Ùˆ Ù…Ø¨Ù„Øº {amount} Ø±ÛŒØ§Ù„ Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ù¾Ø±Ø¯Ø§Ø®Øª Ø§Ø³Øª. Ù¾Ø±Ø¯Ø§Ø®Øª Ø¢Ù†Ù„Ø§ÛŒÙ†:\n{pay_url}");
  $items = [];
  $campaign = 'bill_bulk_' . date('YmdHis');
  $lastMsg = '';
  foreach ($rows as $r) {
    $payUrl = (!empty($r['bill_id']) && !empty($r['pay_id']))
      ? "https://epay.mashhad.ir/CityUsers/OnLineBillPay.aspx?BillId={$r['bill_id']}&PayId={$r['pay_id']}&Cell={$r['phone']}" : '';
    $msg = strtr($tpl, [
      '{name}'=>$r['person_title']?:'Ø±Ø§Ù†Ù†Ø¯Ù‡', '{bill_id}'=>$r['bill_id']?:'', '{pay_id}'=>$r['pay_id']?:'',
      '{amount}'=>number_format((int)$r['amount']), '{plate}'=>$r['plate']?:'', '{line}'=>$r['line_text']?:'', '{pay_url}'=>$payUrl,
    ]);
    $lastMsg = $msg;
    $items[]=['mobile'=>$r['phone'],'message'=>$msg];
  }
  // Ú¯ÛŒØ±Ù†Ø¯Ú¯Ø§Ù† Ø®Ø§Ø±Ø¬ Ø§Ø² Ù„ÛŒØ³Øª: Ù…ØªÙ† Ù¾ÛŒØ§Ù…Ú© Ù†ÙØ± Ø¢Ø®Ø± Â«Ø¨Ø±Ø§ÛŒ Ø§Ø³ØªØ­Ø¶Ø§Ø±Â» Ø¨Ø±Ø§ÛŒ Ø¢Ù†Ù‡Ø§ Ø§Ø±Ø³Ø§Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯
  $extra = $b['extra_numbers'] ?? [];
  if (is_array($extra) && $extra && $lastMsg) {
    $extraMsg = $lastMsg . "\n(Ø¬Ù‡Øª Ø§Ø³ØªØ­Ø¶Ø§Ø±)";
    foreach ($extra as $num) {
      $num = trim(is_array($num) ? ($num['phone'] ?? '') : $num);
      if ($num === '') continue;
      $items[]=['mobile'=>$num,'message'=>$extraMsg,'extra'=>true];
    }
  }
  // Preflight uses the full rendered campaign, including every extra recipient.
  return _sms_checked_campaign($items,$campaign,(int)$u['id'])+['campaign'=>$campaign];
}, false, 1);

// Ø¯ÙØªØ±Ú†Ù‡Ù” Ù…Ø®Ø§Ø·Ø¨ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± (Ø¨Ø±Ø§ÛŒ Ú¯ÛŒØ±Ù†Ø¯Ú¯Ø§Ù† Ø®Ø§Ø±Ø¬ Ø§Ø² Ù„ÛŒØ³Øª)
route('GET', '/api/admin/sms-contacts', function($p,$b,$u){
  try { return Db::all("SELECT id, name, phone FROM sms_contacts WHERE user_id=? ORDER BY name", [$u['id']]); }
  catch (\Throwable $e) { return []; }
}, false, 1);
route('POST', '/api/admin/sms-contacts', function($p,$b,$u){
  $name = trim($b['name'] ?? ''); $phone = trim($b['phone'] ?? '');
  if ($phone === '') Http::error('Ø´Ù…Ø§Ø±Ù‡ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª', 400);
  Db::run("CREATE TABLE IF NOT EXISTS sms_contacts (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, name VARCHAR(150), phone VARCHAR(20), UNIQUE KEY uq_uc (user_id, phone)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  try { Db::run("INSERT INTO sms_contacts(user_id,name,phone) VALUES(?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name)", [$u['id'],$name,$phone]); }
  catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  return ['ok'=>true];
}, false, 1);
route('DELETE', '/api/admin/sms-contacts/{id}', function($p,$b,$u){
  try { Db::run("DELETE FROM sms_contacts WHERE id=? AND user_id=?", [$p['id'], $u['id']]); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  return ['ok'=>true];
}, false, 1);

// Ú¯Ø²Ø§Ø±Ø´ Ú©Ù…Ù¾ÛŒÙ†â€ŒÙ‡Ø§ÛŒ Ù¾ÛŒØ§Ù…Ú© Ú¯Ø±ÙˆÙ‡ÛŒ Ø¢Ø¨ÙˆÙ†Ù…Ø§Ù†
route('GET', '/api/admin/bill-sms/report', function($p,$b,$u){
  $rows = Db::all("SELECT kind, COUNT(*) total,
      SUM(CASE WHEN status='sent' OR status='ok' OR status IS NULL THEN 1 ELSE 0 END) sent_count,
      MIN(created_at) sent_at,
      CONCAT(MAX(us.first_name),' ',MAX(us.last_name)) sender
    FROM sms_log sl LEFT JOIN users us ON us.id=sl.sent_by
    WHERE sl.kind LIKE 'bill_bulk_%'
    GROUP BY sl.kind ORDER BY MIN(sl.created_at) DESC LIMIT 200");
  return $rows;
}, false, 1);

// Web bulk uses its own contract; installed Android clients keep /api/sms/send unchanged.
require_once __DIR__.'/SmsWebBulk.php';
// The account credit is visible only in the authorized web SMS workspace.
route('GET', '/api/sms/web/capacity', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  header('Cache-Control: private, no-store, max-age=0');
  return Sms::capacity();
});
route('GET', '/api/sms/web/lines', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  $scope=user_line_ids($u);
  if ($scope===[]) return [];
  if ($scope===null) return Db::all("SELECT id,code,origin,destination FROM `lines` ORDER BY code");
  $marks=implode(',',array_fill(0,count($scope),'?'));
  return Db::all("SELECT id,code,origin,destination FROM `lines` WHERE id IN ($marks) ORDER BY code",$scope);
});
route('GET', '/api/sms/web/drivers', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  try {
    $requested = ($_GET['line_ids'] ?? '') === '' ? [] : SmsWebBulk::ids(explode(',', $_GET['line_ids']));
    $scope = user_line_ids($u);
    if ($requested && is_array($scope) && array_diff($requested,$scope)) Http::error('Ø®Ø· ØºÛŒØ±Ù…Ø¬Ø§Ø² Ø§Ø³Øª',403);
    return SmsWebBulk::drivers($requested ?: $scope);
  } catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
});
route('POST', '/api/sms/web/send', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  try { return SmsWebBulk::submit($u,$b); }
  catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
});
// Owner-scoped queue operations; never expose the general cron or its secret.
route('GET', '/api/sms/web/operations', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  return SmsWebBulk::listing((int)$u['id']);
});
route('GET', '/api/sms/web/operations/{id}/detail', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  try { return SmsWebBulk::detail((int)$u['id'],(int)$p['id']); }
  catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
});
route('PUT', '/api/sms/web/operations/{id}', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  try { return SmsWebBulk::edit((int)$u['id'],(int)$p['id'],$b); }
  catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
});
route('POST', '/api/sms/web/operations/{id}/cancel', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  try { return SmsWebBulk::cancel((int)$u['id'],(int)$p['id']); }
  catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
});
route('POST', '/api/sms/web/operations/{id}/retry-failed', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  try { return SmsWebBulk::retryFailed($u,(int)$p['id'],$b); }
  catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
});
route('POST', '/api/sms/web/operations/{id}/process', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  try {
    $uid=(int)$u['id']; $id=(int)$p['id'];
    $status=SmsWebBulk::status($uid,$id);
    if (!$status['queued']) return $status;
    $worker=SmsWebBulk::processOne($id);
    return SmsWebBulk::status($uid,$id)+['worker'=>$worker];
  } catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
});
route('GET', '/api/sms/web/operations/{id}', function($p,$b,$u){
  if (($u['device_type']??'')!=='web' || !_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© ÙˆØ¨ Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  try { return SmsWebBulk::status((int)$u['id'],(int)$p['id']); }
  catch (SmsWebBulkError $e) { Http::error($e->getMessage(),$e->getCode()); }
});

route('POST', '/api/sms/send', function($p,$b,$u){
  if (!Sms::isEnabled()) Http::error('Ø³Ø±ÙˆÛŒØ³ Ù¾ÛŒØ§Ù…Ú© ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª',400);
  // Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„: Ø§Ø¯Ù…ÛŒÙ† ÛŒØ§ Ú©Ø§Ø±Ø¨Ø±ÛŒ Ú©Ù‡ can_send_sms Ø¯Ø§Ø±Ø¯
  if (!_can_send_sms($u)) Http::error('Ø´Ù…Ø§ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  $body = trim($b['message'] ?? '');
  if ($body==='') Http::error('Ù…ØªÙ† Ù¾ÛŒØ§Ù…Ú© Ø®Ø§Ù„ÛŒ Ø§Ø³Øª',400);
  $mobiles = []; $driverByMobile = [];
  // Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡
  $driverIds = $b['driver_ids'] ?? [];
  if (is_array($driverIds) && $driverIds) {
    $driverIds = array_map('intval',$driverIds);
    $in = implode(',', array_fill(0, count($driverIds), '?'));
    $rows = Db::all("SELECT id, mobile FROM drivers WHERE id IN ($in) AND mobile IS NOT NULL AND mobile<>''", $driverIds);
    foreach ($rows as $r) { $mobiles[] = $r['mobile']; $driverByMobile[$r['mobile']] = $r['id']; }
  }
  // Ø´Ù…Ø§Ø±Ù‡â€ŒÙ‡Ø§ÛŒ ÙˆØ§Ø±Ø¯Ø´Ø¯Ù‡Ù” Ø¯Ø³ØªÛŒ
  if (!empty($b['mobiles']) && is_array($b['mobiles'])) {
    foreach ($b['mobiles'] as $m) { $m = preg_replace('/\s+/', '', (string)$m); if ($m!=='') $mobiles[] = $m; }
  }
  $mobiles = array_values(array_unique(array_filter($mobiles)));
  $mobiles = array_slice($mobiles, 0, 50);
  if (!$mobiles) Http::error('Ú¯ÛŒØ±Ù†Ø¯Ù‡â€ŒØ§ÛŒ Ø§Ù†ØªØ®Ø§Ø¨ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª',400);
  try {
    $res = ($u['device_type']??'')==='web'
      ? _sms_checked_send($mobiles,$body,'driver',(int)$u['id'])
      : Sms::send($mobiles, $body, 'driver', $u['id']);
  } catch (\Throwable $e) {
    Http::error('Ø®Ø·Ø§ Ø¯Ø± Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú©: '.$e->getMessage(), 500);
  }
  if (!$res['ok']) Http::error($res['error'] ?? 'Ø§Ø±Ø³Ø§Ù„ Ù†Ø§Ù…ÙˆÙÙ‚', 400);
  // Ø«Ø¨Øª Ø±Ø§Ù†Ù†Ø¯Ù‡ Ø¯Ø± Ù„Ø§Ú¯ Ù¾ÛŒØ§Ù…Ú© (Ø¨Ø±Ø§ÛŒ ØªØ§Ø±ÛŒØ®Ú†Ù‡Ù” Ù‡Ø± Ø±Ø§Ù†Ù†Ø¯Ù‡)
  foreach ($driverByMobile as $mob=>$did) {
    Db::run("UPDATE sms_log SET driver_id=? WHERE to_mobile=? AND sent_by=? AND driver_id IS NULL AND created_at>=DATE_SUB(NOW(),INTERVAL 2 MINUTE)", [$did,$mob,$u['id']]);
  }
  return ['ok'=>true, 'sent'=>count($mobiles), 'id'=>$res['id']];
});



// ==================== ÙÛŒØ´ Ø­Ù‚ÙˆÙ‚ÛŒ PDF Ù¾ÛŒÙˆØ³Øªâ€ŒØ´Ø¯Ù‡ ====================
function _ensure_salary_slips(){
  try { Db::run("CREATE TABLE IF NOT EXISTS user_salary_slips (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    period_jy INT NOT NULL,
    period_jm TINYINT NOT NULL,
    title VARCHAR(200) NULL,
    file_path VARCHAR(255) NOT NULL,
    file_name VARCHAR(200) NULL,
    mime_type VARCHAR(100) NULL,
    uploaded_by INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_period(user_id, period_jy, period_jm),
    INDEX idx_period(period_jy, period_jm)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    try { Db::run("ALTER TABLE user_salary_slips ADD COLUMN mime_type VARCHAR(100) NULL AFTER file_name"); } catch (Throwable $e2) {}
  } catch (Throwable $e) {}
}
require_once __DIR__.'/Payroll.php';
require_once __DIR__.'/company_work_routes.php';
function _salary_slip_token($id,$uid,$path){ return substr(hash_hmac('sha256', $id.'|'.$uid.'|'.$path, $GLOBALS['CONFIG']['jwt_secret'] ?? 'taxi'), 0, 32); }
function _save_salary_slip_upload($file){
  if (!$file || ($file['error'] ?? 1) !== 0 || empty($file['tmp_name'])) Http::error('ÙØ§ÛŒÙ„ ÙÛŒØ´ Ø­Ù‚ÙˆÙ‚ÛŒ Ø§Ø±Ø³Ø§Ù„ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª', 400);
  if (($file['size'] ?? 0) > 10*1024*1024) Http::error('Ø­Ø¬Ù… ÙØ§ÛŒÙ„ Ù†Ø¨Ø§ÛŒØ¯ Ø¨ÛŒØ´ØªØ± Ø§Ø² Û±Û° Ù…Ú¯Ø§Ø¨Ø§ÛŒØª Ø¨Ø§Ø´Ø¯', 400);
  $tmp=(string)$file['tmp_name']; $orig=strtolower((string)($file['name'] ?? ''));
  $mime=''; if (function_exists('finfo_open')) { $fi=@finfo_open(FILEINFO_MIME_TYPE); if($fi){$mime=(string)@finfo_file($fi,$tmp); @finfo_close($fi);} }
  if ($mime==='') $mime=(string)($file['type'] ?? '');
  $ext='';
  $raw=@file_get_contents($tmp,false,null,0,12);
  $hex=strtolower(bin2hex((string)$raw));
  if (substr((string)$raw,0,5)==='%PDF-') { $mime='application/pdf'; $ext='pdf'; }
  elseif (str_starts_with($hex,'ffd8ff')) { $mime='image/jpeg'; $ext='jpg'; }
  elseif (str_starts_with($hex,'89504e470d0a1a0a')) { $mime='image/png'; $ext='png'; }
  elseif (preg_match('/\.(pdf|jpe?g|png)$/i',$orig,$m)) { $ext=strtolower($m[1]); if($ext==='jpeg')$ext='jpg'; }
  $allowed=['application/pdf'=>'pdf','image/jpeg'=>'jpg','image/png'=>'png'];
  if(isset($allowed[$mime])) $ext=$allowed[$mime];
  if(!in_array($ext,['pdf','jpg','png'],true)) Http::error('ÙÙ‚Ø· ÙØ§ÛŒÙ„ PDF ÛŒØ§ ØªØµÙˆÛŒØ± Ù…Ø¹ØªØ¨Ø± Ù‚Ø§Ø¨Ù„ Ø¨Ø§Ø±Ú¯Ø°Ø§Ø±ÛŒ Ø§Ø³Øª',400);
  if($ext!=='pdf'){
    $path=Media::saveUploadedFile($file,'salary_slips');
    if(!$path) Http::error('ØªØ¨Ø¯ÛŒÙ„ ØªØµÙˆÛŒØ± ÙÛŒØ´ Ø¨Ù‡ JPG Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯Ø› Ø§ÙØ²ÙˆÙ†Ù‡ GD Ø³Ø±ÙˆØ± Ø±Ø§ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†ÛŒØ¯',500);
    return ['path'=>$path,'mime_type'=>'image/jpeg','ext'=>'jpg'];
  }
  $sub='salary_slips/'.date('Y').'/'.date('m'); $dir=Media::baseDir().'/'.$sub;
  if(!is_dir($dir)) @mkdir($dir,0755,true);
  $name=bin2hex(random_bytes(12)).'.pdf'; $dest=$dir.'/'.$name;
  if(!@move_uploaded_file($tmp,$dest)) Http::error('Ø°Ø®ÛŒØ±Ù‡ ÙØ§ÛŒÙ„ Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯',500);
  return ['path'=>'uploads/'.$sub.'/'.$name,'mime_type'=>'application/pdf','ext'=>'pdf'];
}
route('GET', '/api/admin/salary-slips/users', function($p,$b,$u){
  _ensure_salary_slips();
  $q = trim($_GET['q'] ?? '');
  $where=''; $params=[];
  if ($q !== '') { $where="WHERE CONCAT_WS(' ',u.first_name,u.last_name,u.username,u.mobile,u.national_code) LIKE ?"; $params[]='%'.$q.'%'; }
  return ['rows'=>Db::all("SELECT u.id, CONCAT_WS(' ',u.first_name,u.last_name) name, u.username, u.mobile, u.national_code FROM users u $where ORDER BY u.id DESC LIMIT 100", $params)];
}, false, ADMIN);
route('GET', '/api/admin/users/{id}/salary-slips', function($p,$b,$u){
  _ensure_salary_slips();
  $rows = Db::all("SELECT id,user_id,period_jy,period_jm,title,file_name,mime_type,created_at FROM user_salary_slips WHERE user_id=? ORDER BY period_jy DESC, period_jm DESC, id DESC", [(int)$p['id']]);
  foreach($rows as &$r) $r['period_label'] = $r['period_jy'].'/'.str_pad($r['period_jm'],2,'0',STR_PAD_LEFT);
  return ['rows'=>$rows];
}, false, ADMIN);
route('POST', '/api/admin/users/{id}/salary-slips', function($p,$b,$u){
  _ensure_salary_slips();
  $jy=(int)($_POST['period_jy'] ?? ($b['period_jy'] ?? 0)); $jm=(int)($_POST['period_jm'] ?? ($b['period_jm'] ?? 0));
  if ($jy < 1300 || $jy > 1500 || $jm < 1 || $jm > 12) Http::error('Ù…Ø§Ù‡ ÙÛŒØ´ Ø­Ù‚ÙˆÙ‚ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 400);
  $title = trim($_POST['title'] ?? ($b['title'] ?? '')) ?: ('ÙÛŒØ´ Ø­Ù‚ÙˆÙ‚ÛŒ '.$jy.'/'.str_pad($jm,2,'0',STR_PAD_LEFT));
  $saved=_save_salary_slip_upload($_FILES['file'] ?? null); $path=$saved['path']; $mime=$saved['mime_type'];
  $fname = $_FILES['file']['name'] ?? ('salary-slip.'.$saved['ext']);
  $id=Db::insert("INSERT INTO user_salary_slips(user_id,period_jy,period_jm,title,file_path,file_name,mime_type,uploaded_by) VALUES(?,?,?,?,?,?,?,?)", [(int)$p['id'],$jy,$jm,$title,$path,$fname,$mime,$u['id']]);
  return ['ok'=>true,'id'=>$id];
}, false, ADMIN);
route('DELETE', '/api/admin/salary-slips/{id}', function($p,$b,$u){
  _ensure_salary_slips();
  $r=Db::one("SELECT file_path FROM user_salary_slips WHERE id=?", [(int)$p['id']]);
  if ($r) { Media::delete($r['file_path']); Db::run("DELETE FROM user_salary_slips WHERE id=?", [(int)$p['id']]); }
  return ['ok'=>true];
}, false, ADMIN);
// Ø¨Ø±Ø±Ø³ÛŒ Ø§ÛŒÙ†Ú©Ù‡ Ø¢ÛŒØ§ Ø¢ÛŒØªÙ… Ù…Ø´Ø®ØµÛŒ Ø§Ø² Ø§Ù¾ Ø¨Ø±Ø§ÛŒ Ø³Ù…Øª Ú©Ø§Ø±Ø¨Ø± Ù…Ø¬Ø§Ø² Ø§Ø³Øª ÛŒØ§ Ù†Ù‡ (Ù…Ø·Ø§Ø¨Ù‚ ØªÙ†Ø¸ÛŒÙ…Ø§Øª Â«Ø¢ÛŒØªÙ…â€ŒÙ‡Ø§ÛŒ Ø§Ù¾ Ù‡Ø± Ø³Ù…ØªÂ»)
function _user_app_item_allowed($u, $key){
  $row = Db::one("SELECT value FROM app_settings WHERE `key`='role_app_items'");
  $cfg = $row ? json_decode($row['value'], true) : [];
  $rid = (string)($u['role_id'] ?? '');
  if (!is_array($cfg) || !isset($cfg[$rid]) || !is_array($cfg[$rid])) return true; // Ø¨Ø¯ÙˆÙ† Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ = Ù…Ø¬Ø§Ø² Ø¨Ø±Ø§ÛŒ Ù‡Ù…Ù‡
  return in_array($key, $cfg[$rid], true);
}
route('GET', '/api/my/salary-slips', function($p,$b,$u){
  if (!_user_app_item_allowed($u,'SalarySlips')) Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ø¨Ù‡ Ø§ÛŒÙ† Ø¨Ø®Ø´ Ø¨Ø±Ø§ÛŒ Ø³Ù…Øª Ø´Ù…Ø§ ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª', 403);
  _ensure_salary_slips();
  $rows=Db::all("SELECT id,user_id,period_jy,period_jm,title,file_name,mime_type,file_path,created_at FROM user_salary_slips WHERE user_id=? ORDER BY period_jy DESC, period_jm DESC, id DESC", [$u['id']]);
  foreach($rows as &$r){ $r['period_label']=$r['period_jy'].'/'.str_pad($r['period_jm'],2,'0',STR_PAD_LEFT); $r['file_type']=strpos((string)($r['mime_type']??''),'image/')===0?'image':'pdf'; $r['download_url']='/api/public/salary-slip/'.$r['id'].'/'._salary_slip_token($r['id'],$u['id'],$r['file_path']); unset($r['file_path']); }
  return ['rows'=>$rows];
});
route('GET', '/api/my/salary-slips/{id}/download', function($p,$b,$u){
  if (!_user_app_item_allowed($u,'SalarySlips')) Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ø¨Ù‡ Ø§ÛŒÙ† Ø¨Ø®Ø´ Ø¨Ø±Ø§ÛŒ Ø³Ù…Øª Ø´Ù…Ø§ ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª', 403);
  _ensure_salary_slips();
  $r=Db::one("SELECT file_path,file_name,mime_type FROM user_salary_slips WHERE id=? AND user_id=?", [(int)$p['id'],$u['id']]);
  if (!$r) Http::error('ÙÛŒØ´ ÛŒØ§ÙØª Ù†Ø´Ø¯', 404);
  Media::serve($r['file_path']);
});
route('GET', '/api/public/salary-slip/{id}/{token}', function($p,$b){
  _ensure_salary_slips();
  $r=Db::one("SELECT id,user_id,file_path,file_name,mime_type FROM user_salary_slips WHERE id=?", [(int)$p['id']]);
  if (!$r) Http::error('ÙÛŒØ´ ÛŒØ§ÙØª Ù†Ø´Ø¯', 404);
  $good=_salary_slip_token($r['id'],$r['user_id'],$r['file_path']);
  if (!hash_equals($good, (string)$p['token'])) Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª', 403);
  Media::serve($r['file_path']);
}, true);

// ==================== ÙÛŒÙ„Ø¯Ù‡Ø§ÛŒ Ø³ÙØ§Ø±Ø´ÛŒ Ù¾Ø±Ø³Ù†Ù„ ====================
route('GET', '/api/admin/custom-fields', fn($p,$b,$u) =>
  Db::all("SELECT * FROM custom_fields ORDER BY sort_order, id"), false, ADMIN);

route('POST', '/api/admin/custom-fields', function($p,$b,$u){
  $label = trim($b['label'] ?? '');
  if ($label==='') Http::error('Ø¹Ù†ÙˆØ§Ù† ÙÛŒÙ„Ø¯ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª',400);
  $fkey = trim($b['fkey'] ?? '');
  if ($fkey==='') $fkey = 'f_'.substr(md5($label.microtime()),0,10);
  $fkey = preg_replace('/[^a-zA-Z0-9_]/','_', $fkey);
  $ftype = in_array($b['ftype']??'text', ['text','textarea','number','date','time','mobile','phone','email','national_id','iban','account','card','checkbox','boolean','select','radio','multiselect','address','repeater','image','file']) ? $b['ftype'] : 'text';
  $exists = Db::one("SELECT id FROM custom_fields WHERE fkey=?", [$fkey]);
  if ($exists) $fkey .= '_'.rand(100,999);
  $id = Db::insert("INSERT INTO custom_fields(label,fkey,ftype,options,required,user_editable,sort_order,is_active) VALUES(?,?,?,?,?,?,?,1)",
    [$label,$fkey,$ftype,$b['options']??null,!empty($b['required'])?1:0,isset($b['user_editable'])?(!empty($b['user_editable'])?1:0):1,(int)($b['sort_order']??0)]);
  return ['id'=>$id,'fkey'=>$fkey];
}, false, ADMIN);

route('PUT', '/api/admin/custom-fields/{id}', function($p,$b,$u){
  $sets=[]; $args=[];
  foreach (['label','options'] as $k) if (isset($b[$k])) { $sets[]="$k=?"; $args[]=$b[$k]; }
  if (isset($b['ftype']) && in_array($b['ftype'],['text','textarea','number','date','time','mobile','phone','email','national_id','iban','account','card','checkbox','boolean','select','radio','multiselect','address','repeater','image','file'])) { $sets[]="ftype=?"; $args[]=$b['ftype']; }
  foreach (['required','user_editable','is_active'] as $k) if (isset($b[$k])) { $sets[]="$k=?"; $args[]=!empty($b[$k])?1:0; }
  if (isset($b['sort_order'])) { $sets[]="sort_order=?"; $args[]=(int)$b['sort_order']; }
  if (!$sets) return ['ok'=>true];
  $args[]=$p['id'];
  Db::run("UPDATE custom_fields SET ".implode(',',$sets)." WHERE id=?", $args);
  return ['ok'=>true];
}, false, ADMIN);

route('DELETE', '/api/admin/custom-fields/{id}', function($p,$b,$u){
  // A removed form field must never erase personnel history or its values.
  // Retain the stable fkey/id and deactivate its definition instead.
  Db::run("UPDATE custom_fields SET is_active=0 WHERE id=?", [(int)$p['id']]);
  return ['ok'=>true,'deactivated'=>true,'values_preserved'=>true];
}, false, ADMIN);

route('GET', '/api/admin/users/{id}/custom-values', function($p,$b,$u){
  $fields = Db::all("SELECT * FROM custom_fields WHERE is_active=1 ORDER BY sort_order, id");
  $vals = Db::all("SELECT field_id, value FROM custom_field_values WHERE user_id=?", [$p['id']]);
  $map = []; foreach ($vals as $v) $map[$v['field_id']] = $v['value'];
  foreach ($fields as &$f) $f['value'] = $map[$f['id']] ?? null;
  return $fields;
}, false, ADMIN);

route('POST', '/api/admin/users/{id}/custom-values', function($p,$b,$u){
  _save_custom_values((int)$p['id'], $b['values'] ?? [], false);
  return ['ok'=>true];
}, false, ADMIN);

function _save_custom_values($uid, $values, $onlyEditable){
  if (!is_array($values)) return;
  $fields=Db::all("SELECT * FROM custom_fields WHERE is_active=1");
  $byId=[];foreach($fields as $f)$byId[(int)$f['id']]=$f;
  $incoming=[];
  foreach($values as $fid=>$val){
    $fid=(int)$fid;
    if(!isset($byId[$fid]) || ($onlyEditable && empty($byId[$fid]['user_editable'])))continue;
    if(($byId[$fid]['ftype']??'')==='repeater'){
      // A repeatable group is persisted as JSON in one existing custom-field value.
      // Validate admin writes with the same bounded model as Android/self-service.
      if(!is_string($val)&&$val!==null)Http::error('Ù…Ù‚Ø¯Ø§Ø± Ú¯Ø±ÙˆÙ‡ ØªÚ©Ø±Ø§Ø±Ø´ÙˆÙ†Ø¯Ù‡ Ø¨Ø§ÛŒØ¯ JSON Ù…Ø¹ØªØ¨Ø± Ø¨Ø§Ø´Ø¯',422);
      $config=json_decode((string)($byId[$fid]['options']??''),true);
      if(!is_array($config))Http::error('ØªØ¹Ø±ÛŒÙ Ú¯Ø±ÙˆÙ‡ ØªÚ©Ø±Ø§Ø±Ø´ÙˆÙ†Ø¯Ù‡ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
      $field=['key'=>'cf_'.$fid,'type'=>'repeater','binding'=>'custom',
        'columns'=>$config['columns']??[],'min_rows'=>$config['min_rows']??0,
        'max_rows'=>$config['max_rows']??12,'required'=>(bool)$byId[$fid]['required']];
      require_once __DIR__.'/UserProfileFormValues.php';
      try{
        UserProfileRules::validate(['sections'=>[['key'=>'repeat_fields','fields'=>[$field]]]]);
        $val=UserProfileFormValues::normalizeField($field,$val);
      }catch(InvalidArgumentException $exception){
        Http::error($exception->getMessage(),422);
      }
    }elseif(is_array($val))$val=implode('|',$val);
    if(!is_scalar($val) && $val!==null)Http::error('Ù…Ù‚Ø¯Ø§Ø± ÙÛŒÙ„Ø¯ ØªÚ©Ù…ÛŒÙ„ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
    $incoming[$fid]=(string)($val??'');
  }
  if(!$incoming)return;
  require_once __DIR__.'/IdentityBankingValidation.php';
  $isIban=static fn($label)=>(bool)preg_match('/Ø´Ø¨Ø§|\biban\b|\bsheba\b|\bshaba\b/iu',$label);
  $isAccount=static fn($label)=>(bool)preg_match('/Ø´Ù…Ø§Ø±Ù‡\s*Ø­Ø³Ø§Ø¨|bank[_ -]?account|account[_ -]?number/iu',$label);
  $isBank=static fn($label)=>(bool)preg_match('/^Ø¨Ø§Ù†Ú©$|Ù†Ø§Ù…\s*Ø¨Ø§Ù†Ú©|\bbank[_ -]?name\b/iu',trim($label));
  $effective=[];
  foreach(Db::all("SELECT field_id,value FROM custom_field_values WHERE user_id=?",[$uid]) as $row)
    $effective[(int)$row['field_id']]=(string)($row['value']??'');
  foreach($incoming as $fid=>$val)$effective[$fid]=$val;
  $bankCodes=[];$changedBank=false;
  foreach($byId as $fid=>$field){
    $label=mb_strtolower(trim((string)($field['fkey']??'').' '.(string)($field['label']??'')));
    if(!$isBank($label))continue;
    if(array_key_exists($fid,$incoming))$changedBank=true;
    $code=IdentityBankingValidation::bankCodeFromName($effective[$fid]??'');
    if($code!==null)$bankCodes[$code]=true;
  }
  // A single, explicitly recognized bank may be compared to the account IBAN.
  // Ambiguous bank fields are not guessed to be related accounts.
  $expected=count($bankCodes)===1?array_key_first($bankCodes):null;
  $checked=[];
  foreach($byId as $fid=>$field){
    $label=mb_strtolower((string)($field['fkey']??'').' '.(string)($field['label']??''));
    $isNew=array_key_exists($fid,$incoming);
    if(!$isNew && !$changedBank)continue;
    $value=$effective[$fid]??'';
    if(trim($value)==='')continue;
    if($isIban($label)){
      $fieldBank=preg_match('/Ø¨Ø§Ù†Ú©\s*Ø´Ù‡Ø±|shahr/i',$label)?'061':null;
      $check=IdentityBankingValidation::iban($value,$fieldBank??$expected,true);
      if(!$check['valid'] && $check['status']!=='offline_unverifiable')
        Http::error($check['errors'][0]??'Ø´Ù…Ø§Ø±Ù‡ Ø´Ø¨Ø§ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
      if($isNew)$incoming[$fid]=$check['normalized']??$value;
    }elseif($isNew && $isAccount($label)){
      $check=IdentityBankingValidation::account($value);
      if(!$check['valid'])Http::error($check['errors'][0]??'Ø´Ù…Ø§Ø±Ù‡ Ø­Ø³Ø§Ø¨ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
      // Do not infer an account-to-IBAN conversion or strip leading zeros.
    }
  }
  // No DB write occurs until every submitted banking value is validated.
  foreach($incoming as $fid=>$val)
    Db::run("INSERT INTO custom_field_values(user_id,field_id,value) VALUES(?,?,?)
             ON DUPLICATE KEY UPDATE value=VALUES(value)",[$uid,$fid,$val]);
}

route('GET', '/api/my/custom-fields', function($p,$b,$u){
  $editAllowed=_req_setting('allow_android_profile_edit',true) === true;
  $fields = Db::all("SELECT id,label,fkey,ftype,options,required,user_editable FROM custom_fields WHERE is_active=1 ORDER BY sort_order, id");
  $vals = Db::all("SELECT field_id, value FROM custom_field_values WHERE user_id=?", [$u['id']]);
  $map = []; foreach ($vals as $v) $map[$v['field_id']] = $v['value'];
  foreach ($fields as &$f) { $f['value'] = $map[$f['id']] ?? null; $f['user_editable'] = $editAllowed && !empty($f['user_editable']); }
  return $fields;
}, false);

route('POST', '/api/my/custom-fields', function($p,$b,$u){
  if (_req_setting('allow_android_profile_edit',true) !== true) Http::error('ÙˆÛŒØ±Ø§ÛŒØ´ Ø§Ø·Ù„Ø§Ø¹Ø§Øª ØªÚ©Ù…ÛŒÙ„ÛŒ Ø¯Ø± Ø§Ù¾ ØªÙˆØ³Ø· Ù…Ø¯ÛŒØ± ØºÛŒØ±ÙØ¹Ø§Ù„ Ø´Ø¯Ù‡ Ø§Ø³Øª',403);
  $values=$b['values']??[];
  if(!is_array($values))Http::error('Ø³Ø§Ø®ØªØ§Ø± Ø§Ø·Ù„Ø§Ø¹Ø§Øª ØªÚ©Ù…ÛŒÙ„ÛŒ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª',422);
  $published=UserProfileForms::published();
  if($published['version']>0){
    $existing=Db::one('SELECT id,role_id,email,mobile,address,national_code,marital_status,children_count,birth_date FROM users WHERE id=?',[(int)$u['id']])??[];
    foreach(Db::all('SELECT field_id,value FROM custom_field_values WHERE user_id=?',[(int)$u['id']]) as $row)
      $existing['cf_'.(int)$row['field_id']]=$row['value'];
    $submitted=[];
    foreach($values as $key=>$value){
      if(!ctype_digit((string)$key))Http::error('Ø´Ù†Ø§Ø³Ù‡ ÙÛŒÙ„Ø¯ Ø³ÙØ§Ø±Ø´ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
      $submitted['cf_'.(int)$key]=$value;
    }
    try{require_once __DIR__.'/UserProfileAttachments.php';
      $existing=UserProfileAttachments::effectiveValues((int)$u['id'],$published['schema'],$existing);
      $plan=UserProfileFormValues::plan($published['schema'],$submitted,$existing,true,$existing);}
    catch(InvalidArgumentException $e){Http::error($e->getMessage(),422);}
    _save_custom_values((int)$u['id'],$plan['custom'],true);
    return ['ok'=>true,'form_version'=>$published['version']];
  }
  $req = Db::all("SELECT id,label FROM custom_fields WHERE is_active=1 AND user_editable=1 AND required=1");
  $values = $b['values'] ?? [];
  foreach ($req as $rf) {
    $v = $values[$rf['id']] ?? null;
    if (is_array($v)) $v = implode('', $v);
    if ($v===null || trim((string)$v)==='') Http::error('ØªÚ©Ù…ÛŒÙ„ ÙÛŒÙ„Ø¯ Â«'.$rf['label'].'Â» Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª',422);
  }
  _save_custom_values($u['id'], $values, true);
  return ['ok'=>true];
}, false);

// ==================== ÙØ±Ù…â€ŒØ³Ø§Ø² Ù†Ø³Ø®Ù‡â€ŒØ¯Ø§Ø± Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø¬Ø§Ù…Ø¹ Ù¾Ø±Ø³Ù†Ù„ÛŒ ====================
// Keep the optional personnel-form subsystem isolated from login, auth and
// session refresh. Missing files or a partial deploy must never fatal the
// unrelated API bootstrap. Only profile endpoints load these modules.
$profileFormsRequestPath = parse_url((string)($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH) ?: '';
if (preg_match('~^/api/(?:my/(?:custom-fields|user-profile-form)|me/(?:profile|complete-profile)|admin/user-profile-form(?:/.*)?)$~', $profileFormsRequestPath)) {
  require_once __DIR__.'/UserProfileForms.php';
  require_once __DIR__.'/UserProfileFormValues.php';
}
// No destructive migration occurs during these reads. Legacy fields remain active
// until the additive user_profile_forms migration is explicitly installed.
route('GET', '/api/my/user-profile-form', function($p,$b,$u){
  $out=UserProfileForms::published();
  $out['profile_edit_allowed']=_req_setting('allow_android_profile_edit',true)===true;
  return $out;
}, false);
route('GET', '/api/admin/user-profile-form', function($p,$b,$u){
  if(!UserProfileForms::available())return ['revision'=>0,'published_version'=>0,'schema'=>UserProfileForms::initialSchema(),'migration_required'=>true];
  return UserProfileForms::draft();
}, false, ADMIN);
route('PUT', '/api/admin/user-profile-form', function($p,$b,$u){
  try{
    if(!is_array($b['schema']??null))Http::error('Ø³Ø§Ø®ØªØ§Ø± ÙØ±Ù… Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª',422);
    return UserProfileForms::saveDraft($b['schema'],(int)($b['revision']??-1),(int)$u['id']);
  }catch(InvalidArgumentException $e){Http::error($e->getMessage(),422);}
  catch(DomainException $e){Http::error($e->getMessage(),409);}
}, false, ADMIN);
route('GET', '/api/admin/user-profile-form/versions', function($p,$b,$u){
  return ['versions'=>UserProfileForms::versions()];
}, false, ADMIN);
route('POST', '/api/admin/user-profile-form/restore', function($p,$b,$u){
  try{return UserProfileForms::restoreDraft((int)($b['version']??0),(int)($b['revision']??-1),(int)$u['id']);}
  catch(DomainException $e){Http::error($e->getMessage(),409);}
  catch(InvalidArgumentException $e){Http::error($e->getMessage(),422);}
}, false, ADMIN);
route('POST', '/api/admin/user-profile-form/publish', function($p,$b,$u){
  try{return UserProfileForms::publish((int)($b['revision']??-1),(int)$u['id']);}
  catch(InvalidArgumentException $e){Http::error($e->getMessage(),422);}
  catch(DomainException $e){Http::error($e->getMessage(),409);}
}, false, ADMIN);

// Atomic user-profile save with published conditional rules and fixed legacy bindings.
// Dependencies are loaded only for the profile API paths above.
route('PUT', '/api/me/complete-profile', function($p,$b,$u){
  if(_req_setting('allow_android_profile_edit',true)!==true)Http::error('ÙˆÛŒØ±Ø§ÛŒØ´ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù¾Ø±Ø³Ù†Ù„ÛŒ ØªÙˆØ³Ø· Ù…Ø¯ÛŒØ± ØºÛŒØ±ÙØ¹Ø§Ù„ Ø´Ø¯Ù‡ Ø§Ø³Øª',403);
  if(!is_array($b['values']??null)||count($b['values'])>400)Http::error('Ø³Ø§Ø®ØªØ§Ø± Ù…Ù‚Ø§Ø¯ÛŒØ± ÙØ±Ù… Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  $form=UserProfileForms::published();
  if((int)($b['form_version']??-1)!==(int)$form['version'])Http::error('Ù†Ø³Ø®Ù‡ ÙØ±Ù… ØªØºÛŒÛŒØ± Ú©Ø±Ø¯Ù‡ Ø§Ø³ØªØ› Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø±Ø§ Ø¨Ø§Ø²Ø®ÙˆØ§Ù†ÛŒ Ú©Ù†ÛŒØ¯',409);
  $uid=(int)$u['id'];
  $existing=Db::one('SELECT id,role_id,email,mobile,address,national_code,marital_status,children_count,birth_date FROM users WHERE id=?',[$uid]);
  if(!$existing)Http::error('Ù¾Ø±ÙˆÙ†Ø¯Ù‡ Ú©Ø§Ø±Ø¨Ø± ÛŒØ§ÙØª Ù†Ø´Ø¯',404);
  $customRows=Db::all('SELECT field_id,value FROM custom_field_values WHERE user_id=?',[$uid]);
  $effective=$existing;
  foreach($customRows as $row)$effective['cf_'.(int)$row['field_id']]=$row['value'];
  try{require_once __DIR__.'/UserProfileAttachments.php';
    $effective=UserProfileAttachments::effectiveValues($uid,$form['schema'],$effective);
    $plan=UserProfileFormValues::plan($form['schema'],$b['values'],$effective,true,$existing);}
  catch(InvalidArgumentException $e){Http::error($e->getMessage(),422);}
  if($plan['custom']){
    $ids=array_keys($plan['custom']);$marks=implode(',',array_fill(0,count($ids),'?'));
    $permitted=Db::all("SELECT id FROM custom_fields WHERE id IN ($marks) AND is_active=1 AND user_editable=1",$ids);
    $allowed=array_fill_keys(array_map('intval',array_column($permitted,'id')),true);
    foreach($ids as $id)if(!isset($allowed[$id]))Http::error('ÙˆÛŒØ±Ø§ÛŒØ´ ÙÛŒÙ„Ø¯ Ù…Ø¯ÛŒØ±ÛŒØªÛŒ Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª',403);
  }
  if(array_key_exists('national_code',$plan['system']))
    $plan['system']['national_code']=_identity_save_national_code($plan['system']['national_code'],$uid);
  if($plan['system']&&array_key_exists('email',$plan['system'])&&$plan['system']['email']!==null&&!filter_var($plan['system']['email'],FILTER_VALIDATE_EMAIL))
    Http::error('Ø§ÛŒÙ…ÛŒÙ„ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  $pdo=Db::pdo();$pdo->beginTransaction();
  try{
    if($plan['system']){
      $sets=[];$args=[];
      foreach($plan['system'] as $key=>$value){$sets[]="`$key`=?";$args[]=$value;}
      $args[]=$uid;
      Db::run('UPDATE users SET '.implode(',',$sets).' WHERE id=?',$args);
    }
    if($plan['custom'])_save_custom_values($uid,$plan['custom'],true);
    if(UserProfileForms::available())
      Db::run('INSERT INTO user_form_audit_logs(form_id,actor_id,action,version,metadata_json) SELECT id,?,?,?,? FROM user_form_definitions WHERE form_key=?',
        [$uid,'save_values',(int)$form['version'],json_encode(['fields'=>array_keys($b['values'])],JSON_UNESCAPED_UNICODE),'personnel_profile']);
    $pdo->commit();
    return ['ok'=>true,'version'=>(int)$form['version'],'saved_fields'=>count($plan['system'])+count($plan['custom'])];
  }catch(Throwable $e){
    if($pdo->inTransaction())$pdo->rollBack();
    error_log('User profile atomic save failed class='.get_class($e));
    Http::error('Ø°Ø®ÛŒØ±Ù‡ Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ù¾Ø±Ø³Ù†Ù„ÛŒ Ú©Ø§Ù…Ù„ Ù†Ø´Ø¯Ø› ØªØºÛŒÛŒØ±Ø§Øª Ø«Ø¨Øª Ù†Ø´Ø¯Ù†Ø¯',503);
  }
}, false);

// ==================== Ù…Ø¯Ø§Ø±Ú© Ù…Ø­Ø±Ù…Ø§Ù†Ù‡Ù” Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ú©Ø§Ø±Ø¨Ø±Ø§Ù† ====================
route('POST', '/api/me/profile-attachment/{field_id}', function($p,$b,$u){
  if(_req_setting('allow_android_profile_edit',true)!==true)
    Http::error('ÙˆÛŒØ±Ø§ÛŒØ´ Ù…Ø¯Ø§Ø±Ú© Ù¾Ø±Ø³Ù†Ù„ÛŒ ØªÙˆØ³Ø· Ù…Ø¯ÛŒØ± ØºÛŒØ±ÙØ¹Ø§Ù„ Ø´Ø¯Ù‡ Ø§Ø³Øª',403);
  require_once __DIR__.'/UserProfileAttachments.php';
  $fid=(int)$p['field_id'];$uid=(int)$u['id'];
  try{
    $field=UserProfileAttachments::definition($fid,$uid,true,true);
    return UserProfileAttachments::save($uid,$fid,$uid,$_FILES['file']??[],(string)$field['type']);
  }catch(InvalidArgumentException $error){Http::error($error->getMessage(),422);}
  catch(RuntimeException $error){error_log('profile attachment save unavailable: '.get_class($error));Http::error('Ø°Ø®ÛŒØ±Ù‡ Ø§Ù…Ù† Ù…Ø¯Ø±Ú© Ø¯Ø± Ø³Ø±ÙˆØ± Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª',503);}
},false);

route('GET', '/api/me/profile-attachment/{field_id}/status', function($p,$b,$u){
  require_once __DIR__.'/UserProfileAttachments.php';
  try{
    UserProfileAttachments::definition((int)$p['field_id'],(int)$u['id'],false,true);
    return UserProfileAttachments::status((int)$u['id'],(int)$p['field_id']);
  }catch(InvalidArgumentException $error){Http::error($error->getMessage(),404);}
},false);
route('GET', '/api/me/profile-attachment/{field_id}', function($p,$b,$u){
  require_once __DIR__.'/UserProfileAttachments.php';
  try{
    UserProfileAttachments::definition((int)$p['field_id'],(int)$u['id'],false,true);
    UserProfileAttachments::send((int)$u['id'],(int)$p['field_id']);
  }catch(InvalidArgumentException $error){Http::error($error->getMessage(),404);}
},false);

route('POST', '/api/admin/users/{id}/profile-attachment/{field_id}', function($p,$b,$u){
  require_once __DIR__.'/UserProfileAttachments.php';
  $uid=(int)$p['id'];$fid=(int)$p['field_id'];
  try{
    $field=UserProfileAttachments::definition($fid,$uid,true,false);
    return UserProfileAttachments::save($uid,$fid,(int)$u['id'],$_FILES['file']??[],(string)$field['type']);
  }catch(InvalidArgumentException $error){Http::error($error->getMessage(),422);}
  catch(RuntimeException $error){error_log('admin profile attachment save unavailable: '.get_class($error));Http::error('Ø°Ø®ÛŒØ±Ù‡ Ø§Ù…Ù† Ù…Ø¯Ø±Ú© Ø¯Ø± Ø³Ø±ÙˆØ± Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª',503);}
},false,ADMIN);

route('GET', '/api/admin/users/{id}/profile-attachment/{field_id}/status', function($p,$b,$u){
  require_once __DIR__.'/UserProfileAttachments.php';
  try{
    UserProfileAttachments::definition((int)$p['field_id'],(int)$p['id'],false,false);
    return UserProfileAttachments::status((int)$p['id'],(int)$p['field_id']);
  }catch(InvalidArgumentException $error){Http::error($error->getMessage(),404);}
},false,ADMIN);
route('GET', '/api/admin/users/{id}/profile-attachment/{field_id}', function($p,$b,$u){
  require_once __DIR__.'/UserProfileAttachments.php';
  try{
    UserProfileAttachments::definition((int)$p['field_id'],(int)$p['id'],false,false);
    UserProfileAttachments::send((int)$p['id'],(int)$p['field_id']);
  }catch(InvalidArgumentException $error){Http::error($error->getMessage(),404);}
},false,ADMIN);

// ==================== Ø­Ø§Ù„Øª ØªØ¹Ù…ÛŒØ± (Ù‚Ø·Ø¹ Ø¯Ø³ØªØ±Ø³ÛŒ Ù‡Ù…Ù‡ Ø¨Ø¬Ø² Ù…Ø¯ÛŒØ±Ø§Ù†) ====================
function _maintenance_status(){
  $row = Db::one("SELECT value FROM app_settings WHERE `key`='maintenance_mode'");
  $cfg = $row ? json_decode($row['value'], true) : null;
  if (!is_array($cfg)) $cfg = [];
  return [
    'enabled' => !empty($cfg['enabled']),
    'message' => (string)($cfg['message'] ?? 'Ù†Ø±Ù…â€ŒØ§ÙØ²Ø§Ø± Ùˆ Ù¾Ù†Ù„ Ù…ÙˆÙ‚ØªØ§Ù‹ Ø¨Ø±Ø§ÛŒ ØªØ¹Ù…ÛŒØ±Ø§Øª ØºÛŒØ±ÙØ¹Ø§Ù„ Ø§Ø³Øª. Ù„Ø·ÙØ§Ù‹ Ø¨Ø¹Ø¯Ø§Ù‹ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.'),
  ];
}
// ÙˆØ¶Ø¹ÛŒØª Ø¹Ù…ÙˆÙ…ÛŒ (Ø¨Ø¯ÙˆÙ† Ù†ÛŒØ§Ø² Ø¨Ù‡ ØªÙˆÚ©Ù†) â€” Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ Ù¾ÛŒØ§Ù… Ù‚Ø·Ø¹ÛŒ Ù¾ÛŒØ´ Ø§Ø² ØªÙ„Ø§Ø´ ÙˆØ±ÙˆØ¯
route('GET', '/api/system/maintenance-status', function($p,$b){
  return _maintenance_status();
}, true);
route('GET', '/api/admin/maintenance', function($p,$b,$u){
  return _maintenance_status();
}, false, ADMIN);
route('POST', '/api/admin/maintenance', function($p,$b,$u){
  $cfg = ['enabled'=>!empty($b['enabled']), 'message'=>trim((string)($b['message'] ?? '')) ?: 'Ù†Ø±Ù…â€ŒØ§ÙØ²Ø§Ø± Ùˆ Ù¾Ù†Ù„ Ù…ÙˆÙ‚ØªØ§Ù‹ Ø¨Ø±Ø§ÛŒ ØªØ¹Ù…ÛŒØ±Ø§Øª ØºÛŒØ±ÙØ¹Ø§Ù„ Ø§Ø³Øª. Ù„Ø·ÙØ§Ù‹ Ø¨Ø¹Ø¯Ø§Ù‹ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯.'];
  Db::run("INSERT INTO app_settings(`key`,value) VALUES('maintenance_mode',?)
           ON DUPLICATE KEY UPDATE value=VALUES(value)", [json_encode($cfg, JSON_UNESCAPED_UNICODE)]);
  return ['ok'=>true];
}, false, ADMIN);


// Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ: app_settings['role_app_items'] = { roleId: [itemKey,...] }
route('GET', '/api/admin/role-app-items', function($p,$b,$u){
  $row = Db::one("SELECT value FROM app_settings WHERE `key`='role_app_items'");
  $cfg = $row ? json_decode($row['value'], true) : [];
  $configured = Db::one("SELECT value FROM app_settings WHERE `key`='role_app_items_allowed_lines_v1'");
  if (($configured['value'] ?? '') !== '1' && is_array($cfg)) foreach ($cfg as &$roleItems) {
    if (is_array($roleItems) && !in_array('MyAllowedLines', $roleItems, true)) $roleItems[] = 'MyAllowedLines';
  } unset($roleItems);
  $roles = Db::all("SELECT id, title, level FROM roles ORDER BY level DESC");
  return ['roles'=>$roles, 'config'=>$cfg ?: new stdClass()];
}, false, ADMIN);

route('POST', '/api/admin/role-app-items', function($p,$b,$u){
  $cfg = $b['config'] ?? [];
  Db::run("INSERT INTO app_settings(`key`,value) VALUES('role_app_items',?)
           ON DUPLICATE KEY UPDATE value=VALUES(value)", [json_encode($cfg, JSON_UNESCAPED_UNICODE)]);
  Db::run("INSERT INTO app_settings(`key`,value) VALUES('role_app_items_allowed_lines_v1','1') ON DUPLICATE KEY UPDATE value='1'");
  return ['ok'=>true];
}, false, ADMIN);

// Ø¢ÛŒØªÙ…â€ŒÙ‡Ø§ÛŒ Ù…Ø¬Ø§Ø² Ø§Ù¾ Ø¨Ø±Ø§ÛŒ Ú©Ø§Ø±Ø¨Ø± Ø¬Ø§Ø±ÛŒ (Ø¨Ø± Ø§Ø³Ø§Ø³ Ø³Ù…Øª Ø§Ùˆ)
route('GET', '/api/my/app-items', function($p,$b,$u){
  // Keep in sync with the Android-only editor; no extra deployment module is required.
  $allItems = ['Dashboard','Search','Driver','Vehicle','Debt','Checklist','Notice','Reports','Sms','BotMessages','Requests','RequestInbox','WorkSummary','SalarySlips','CompanyRequests','Subscription','CheckIn','Forms','Cultural','Welfare','TempDrivers','Notifications','FieldAlerts','ActivityReport','ExpInsurance','ExpTaxi','ExpOplic','TeamReport','InboxReports','ReportDetail','OfficialPresence','Inventory','Messages','Attendance','PastNotices','PastChecklists','DriverSms','MySms','CustomFields','Outage','Profile','MyAllowedLines','ChangePassword','EditProfile','PersonnelVehicleAsset','PersonnelVehicleChecklist','MapSettings','ExpiryNotificationSettings','FieldAlertSettings','ImportTimes','AppLockSettings','CrashReports','LineVisitProgram','LineLocation','MyDailyMission','RoleDashboard','Leaderboard','Radio','Help','StationCapture','MyStations','PresentList','SendQueue','Settings','PrivacyPolicy','AboutApp','SchoolService','Complaints','ComplaintDetail','PresenceCheckWizard'];
  $row = Db::one("SELECT value FROM app_settings WHERE `key`='role_app_items'");
  $cfg = $row ? json_decode($row['value'], true) : [];
  $rid = (string)($u['role_id'] ?? '');
  // An unconfigured role inherits the full catalogue; an explicitly empty role has no access.
  $items = (is_array($cfg) && array_key_exists($rid, $cfg) && is_array($cfg[$rid]))
    ? array_values(array_intersect($allItems, $cfg[$rid])) : $allItems;
  $configured = Db::one("SELECT value FROM app_settings WHERE `key`='role_app_items_allowed_lines_v1'");
  if (($configured['value'] ?? '') !== '1' && !in_array('MyAllowedLines', $items, true)) $items[] = 'MyAllowedLines';
  return ['items'=>$items];
}, false);

// ==================== Ø§Ø¹Ù„Ø§Ù… Ù‚Ø·Ø¹ Ø³ÛŒØ³ØªÙ… Ù†ÙˆØ¨Øªâ€ŒØ¯Ù‡ÛŒ (Ù…Ø®ØµÙˆØµ Ø§Ù¾Ø±Ø§ØªÙˆØ±Ù‡Ø§) ====================
function _outage_minutes($start,$end){
  $hm=function($s){ $p=explode(':',$s); return ((int)($p[0]??0))*60+(int)($p[1]??0); };
  $a=$hm($start); $b=$hm($end); $d=$b-$a; if($d<0)$d+=1440; return $d;
}
// Ø«Ø¨Øª Ù‚Ø·Ø¹ÛŒ ØªÙˆØ³Ø· Ø§Ù¾Ø±Ø§ØªÙˆØ±
// Ú©Ø¯Ù‡Ø§ÛŒ Ø®Ø·ÙˆØ·ÛŒ Ú©Ù‡ Ø³ÛŒØ³ØªÙ… Ù†ÙˆØ¨Øªâ€ŒØ¯Ù‡ÛŒ Ø±ÙˆÛŒ Ø¢Ù†â€ŒÙ‡Ø§ ÙØ¹Ø§Ù„ Ø§Ø³Øª (Ù‚Ø§Ø¨Ù„ ØªÙ†Ø¸ÛŒÙ… Ø¯Ø± Ù¾Ù†Ù„)
function _nobat_line_codes(){
  $v = _req_setting('nobat_line_codes', null);
  if (is_array($v) && $v) return array_map('strval', $v);
  // Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ø·Ø¨Ù‚ Ø§Ø¹Ù„Ø§Ù… Ú©Ø§Ø±ÙØ±Ù…Ø§
  return ['300','500','501','502','503','505','700'];
}
// Ø¢ÛŒØ§ Ø§ÛŒÙ† Ø®Ø· (Ø¨Ø± Ø§Ø³Ø§Ø³ id) Ø¬Ø²Ùˆ Ø®Ø·ÙˆØ· Ù†ÙˆØ¨Øªâ€ŒØ¯Ù‡ÛŒ Ø§Ø³ØªØŸ
function _is_nobat_line($lineId){
  $codes = _nobat_line_codes();
  $r = Db::one("SELECT code FROM `lines` WHERE id=?", [$lineId]);
  if (!$r) return false;
  return in_array((string)$r['code'], $codes, true);
}

// ==================== Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ù…ÙˆÙ‚Øª Ø®Ø·ÙˆØ· ÙˆÛŒÚ˜Ù‡ ====================
// Ø®Ø·ÙˆØ· ÙˆÛŒÚ˜Ù‡â€ŒØ§ÛŒ Ú©Ù‡ Ø±Ø§Ù†Ù†Ø¯Ù‡ Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ù…ÙˆÙ‚Øª Ø¨Ù‡ Ø¢Ù†â€ŒÙ‡Ø§ Ø§Ø¶Ø§ÙÙ‡ Ø´ÙˆØ¯ (Ù‡Ù…Ø§Ù† Ø®Ø·ÙˆØ· Ù†ÙˆØ¨Øªâ€ŒØ¯Ù‡ÛŒ)
function _special_line_codes(){
  $v = _req_setting('special_temp_line_codes', null);
  if (is_array($v) && $v) return array_map('strval', $v);
  return _nobat_line_codes(); // Ù¾ÛŒØ´â€ŒÙØ±Ø¶: Ù‡Ù…Ø§Ù† Û³Û°Û°ØŒÛµÛ°Û°ØŒÛµÛ°Û±ØŒÛµÛ°Û²ØŒÛµÛ°Û³ØŒÛµÛ°ÛµØŒÛ·Û°Û°
}
function _ensure_temp_line_drivers(){
  _kh_operational_schema_require('temp_drivers');
}
function _kh_migrate_temp_drivers(){
  _kh_operational_migration_authorized();
    Db::run("CREATE TABLE IF NOT EXISTS temp_line_drivers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      driver_id INT NOT NULL,
      line_id INT NOT NULL,
      line_code_in_line VARCHAR(50) NULL,
      note VARCHAR(255) NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      added_by INT NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      ended_at DATETIME NULL,
      INDEX idx_tld_line (line_id, is_active),
      INDEX idx_tld_driver (driver_id, is_active)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    Db::run("CREATE TABLE IF NOT EXISTS temp_line_driver_history (
      id INT AUTO_INCREMENT PRIMARY KEY,
      action VARCHAR(30) NOT NULL,
      temp_line_driver_id INT NULL,
      driver_id INT NULL,
      line_id INT NULL,
      user_id INT NULL,
      meta JSON NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      INDEX idx_tldh_driver (driver_id, created_at),
      INDEX idx_tldh_line (line_id, created_at),
      INDEX idx_tldh_temp (temp_line_driver_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");

}
// Ø´Ù†Ø§Ø³Ù‡Ù” Ø®Ø·ÙˆØ·ÛŒ Ú©Ù‡ Ø§ÛŒÙ† Ø±Ø§Ù†Ù†Ø¯Ù‡ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ù…ÙˆÙ‚Øª Ø¯Ø± Ø¢Ù†â€ŒÙ‡Ø§ ÙØ¹Ø§Ù„ Ø§Ø³Øª
function _driver_temp_line_ids($driverId){
  _ensure_temp_line_drivers();
  return array_column(Db::all("SELECT line_id FROM temp_line_drivers WHERE driver_id=? AND is_active=1", [$driverId]), 'line_id');
}
// Ø¢ÛŒØ§ Ø±Ø§Ù†Ù†Ø¯Ù‡ Ø¨Ù‡â€ŒØµÙˆØ±Øª Ù…ÙˆÙ‚Øª Ø¯Ø± ÛŒÚ©ÛŒ Ø§Ø² Ø®Ø·ÙˆØ· Ø¯Ø§Ø¯Ù‡â€ŒØ´Ø¯Ù‡ ÙØ¹Ø§Ù„ Ø§Ø³ØªØŸ
function _driver_in_temp_lines($driverId, $allowedLineIds, $allowedCodes){
  if ($allowedLineIds === null) return true; // Ø§Ø¯Ù…ÛŒÙ† Ø¨Ø¯ÙˆÙ† Ù…Ø­Ø¯ÙˆØ¯ÛŒØª
  $tempIds = _driver_temp_line_ids($driverId);
  if (!$tempIds) return false;
  if ($allowedLineIds && array_intersect($tempIds, $allowedLineIds)) return true;
  if ($allowedCodes) {
    $codes = array_column(Db::all("SELECT code FROM `lines` WHERE id IN (".implode(',',array_fill(0,count($tempIds),'?')).")", $tempIds), 'code');
    if (array_intersect($codes, $allowedCodes)) return true;
  }
  return false;
}

route('POST', '/api/outages', function($p,$b,$u){
  $lineId=(int)($b['line_id']??0);
  if(!$lineId) Http::error('Ø§Ù†ØªØ®Ø§Ø¨ Ø®Ø· Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª',400);
  // ÙÙ‚Ø· Ø®Ø·ÙˆØ· Ø¯Ø§Ø±Ø§ÛŒ Ø³ÛŒØ³ØªÙ… Ù†ÙˆØ¨Øªâ€ŒØ¯Ù‡ÛŒ Ù…Ø¬Ø§Ø² Ø¨Ù‡ Ø«Ø¨Øª Ù‚Ø·Ø¹ÛŒ Ù‡Ø³ØªÙ†Ø¯
  if(!_is_nobat_line($lineId)) Http::error('Ø³ÛŒØ³ØªÙ… Ù†ÙˆØ¨Øªâ€ŒØ¯Ù‡ÛŒ ÙÙ‚Ø· Ø±ÙˆÛŒ Ø®Ø·ÙˆØ· Ù…Ø´Ø®Øµ ÙØ¹Ø§Ù„ Ø§Ø³Øª Ùˆ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø®Ø· Ù‚Ø·Ø¹ÛŒ Ø«Ø¨Øª Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯.',422);
  // ÙÙ‚Ø· Ø®Ø·ÙˆØ· Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ú©Ø§Ø±Ø¨Ø±
  $myLines=user_line_ids($u);
  if (is_array($myLines) && $myLines && !in_array($lineId,$myLines)) Http::error('Ø§ÛŒÙ† Ø®Ø· Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ø´Ù…Ø§ Ù†ÛŒØ³Øª',403);
  $date=trim($b['outage_date']??''); $st=trim($b['start_time']??''); $en=trim($b['end_time']??'');
  if(!$date||!$st) Http::error('ØªØ§Ø±ÛŒØ® Ùˆ Ø²Ù…Ø§Ù† Ø´Ø±ÙˆØ¹ Ù‚Ø·Ø¹ÛŒ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª',422);
  // ØªØ¨Ø¯ÛŒÙ„ ØªØ§Ø±ÛŒØ® Ø¬Ù„Ø§Ù„ÛŒ (1405/04/01) Ø¨Ù‡ Ù…ÛŒÙ„Ø§Ø¯ÛŒ Ø¨Ø±Ø§ÛŒ Ø°Ø®ÛŒØ±Ù‡ Ùˆ Ø³Ø§Ø²Ú¯Ø§Ø±ÛŒ Ø¨Ø§ ÙÛŒÙ„ØªØ±Ù‡Ø§
  $dateG = $date;
  if (preg_match('/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/', $date, $m)) {
    $jy=(int)$m[1]; $jm=(int)$m[2]; $jd=(int)$m[3];
    if ($jy >= 1300 && $jy <= 1500) { // ØªØ§Ø±ÛŒØ® Ø¬Ù„Ø§Ù„ÛŒ Ø§Ø³Øª
      list($gy,$gm,$gd) = jalali_to_gregorian($jy,$jm,$jd);
      $dateG = sprintf('%04d-%02d-%02d', $gy,$gm,$gd);
    }
  }
  // Ø²Ù…Ø§Ù† Ù¾Ø§ÛŒØ§Ù† Ø§Ø®ØªÛŒØ§Ø±ÛŒ Ø§Ø³ØªØ› Ø§Ú¯Ø± Ù†Ø¨ÙˆØ¯ØŒ Ù‚Ø·Ø¹ÛŒ Â«Ø¨Ø§Ø²Â» Ø§Ø³Øª Ùˆ Ø¨Ø¹Ø¯Ø§Ù‹ Ø¨Ø§ Ø¯Ú©Ù…Ù‡Ù” Â«ÙˆØµÙ„ Ø´Ø¯Â» Ø¨Ø³ØªÙ‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯
  // Ø§Ø·Ù…ÛŒÙ†Ø§Ù† Ø§Ø² nullable Ø¨ÙˆØ¯Ù† Ø³ØªÙˆÙ†â€ŒÙ‡Ø§ÛŒ end_time Ùˆ minutes (ÛŒÚ©â€ŒØ¨Ø§Ø±)
  try {
    $col = Db::one("SHOW COLUMNS FROM system_outages WHERE Field='end_time'");
    if ($col && stripos($col['Null'] ?? '', 'NO') !== false) {
      Db::run("ALTER TABLE system_outages MODIFY COLUMN end_time VARCHAR(5) NULL");
    }
    $colm = Db::one("SHOW COLUMNS FROM system_outages WHERE Field='minutes'");
    if ($colm && stripos($colm['Null'] ?? '', 'NO') !== false) {
      Db::run("ALTER TABLE system_outages MODIFY COLUMN minutes INT NULL");
    }
  } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  $min = ($en !== '') ? _outage_minutes($st,$en) : null;
  $id=Db::insert("INSERT INTO system_outages(line_id,reported_by,outage_date,start_time,end_time,minutes,note,reason) VALUES(?,?,?,?,?,?,?,?)",
    [$lineId,$u['id'],$dateG,$st,($en!==''?$en:null),$min,$b['note']??null,$b['reason']??null]);
  return ['id'=>$id,'minutes'=>$min];
}, false);

// Ø«Ø¨Øª Â«ÙˆØµÙ„ Ø´Ø¯Â» â€” Ø²Ù…Ø§Ù† Ù¾Ø§ÛŒØ§Ù† Ù‚Ø·Ø¹ÛŒ Ø±Ø§ Ø¨Ø§ Ø³Ø§Ø¹Øª ÙØ¹Ù„ÛŒ (ÛŒØ§ Ø³Ø§Ø¹Øª Ø§Ø±Ø³Ø§Ù„ÛŒ) Ø«Ø¨Øª Ù…ÛŒâ€ŒÚ©Ù†Ø¯
route('POST', '/api/outages/{id}/resolve', function($p,$b,$u){
  $id=(int)$p['id'];
  $o=Db::one("SELECT id,start_time,end_time FROM system_outages WHERE id=? AND reported_by=?",[$id,$u['id']]);
  if(!$o) Http::error('Ù‚Ø·Ø¹ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯',404);
  if(!empty($o['end_time'])) Http::error('Ø§ÛŒÙ† Ù‚Ø·Ø¹ÛŒ Ù‚Ø¨Ù„Ø§Ù‹ ÙˆØµÙ„ Ø´Ø¯Ù‡ Ø§Ø³Øª',422);
  $en = trim($b['end_time']??'');
  if($en==='') $en = date('H:i'); // Ø³Ø§Ø¹Øª ÙØ¹Ù„ÛŒ Ø³Ø±ÙˆØ±
  $min = _outage_minutes($o['start_time'],$en);
  Db::run("UPDATE system_outages SET end_time=?, minutes=? WHERE id=?",[$en,$min,$id]);
  return ['ok'=>true,'end_time'=>$en,'minutes'=>$min];
}, false);
// ÙÙ‡Ø±Ø³Øª Ø®Ø·ÙˆØ· Ù†ÙˆØ¨Øªâ€ŒØ¯Ù‡ÛŒ Ø¨Ø±Ø§ÛŒ Ø§Ù¾ (ØªÙ†Ù‡Ø§ Ø§ÛŒÙ† Ø®Ø·ÙˆØ· Ø¯Ø± ÙØ±Ù… Ù‚Ø·Ø¹ÛŒ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯)
route('GET', '/api/my/nobat-lines', function($p,$b,$u){
  $codes=_nobat_line_codes();
  $myLines=user_line_ids($u);
  $in=implode(',',array_fill(0,count($codes),'?'));
  $sql="SELECT id,code,origin,destination FROM `lines` WHERE code IN ($in)";
  $args=$codes;
  if(is_array($myLines) && $myLines){ $lin=implode(',',array_fill(0,count($myLines),'?')); $sql.=" AND id IN ($lin)"; $args=array_merge($args,$myLines); }
  $sql.=" ORDER BY code";
  return Db::all($sql,$args);
});

// Ù‚Ø·Ø¹ÛŒâ€ŒÙ‡Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡Ù” Ø®ÙˆØ¯Ù Ú©Ø§Ø±Ø¨Ø±
route('GET', '/api/my/outages', fn($p,$b,$u) => Db::all(
  "SELECT o.id,o.outage_date,o.start_time,o.end_time,o.minutes,o.note,o.reason,l.code line_code,l.origin,l.destination
   FROM system_outages o LEFT JOIN `lines` l ON l.id=o.line_id WHERE o.reported_by=? ORDER BY o.id DESC LIMIT 100",[$u['id']]));

// Ú¯Ø²Ø§Ø±Ø´ Ù‚Ø·Ø¹ÛŒâ€ŒÙ‡Ø§ (Ø§Ø¯Ù…ÛŒÙ†/Ù…Ø¯ÛŒØ±) Ø¨Ø§ ØªØ¬Ù…ÛŒØ¹ Ø±ÙˆØ²Ø§Ù†Ù‡ Ùˆ Ù…Ø§Ù‡Ø§Ù†Ù‡
// ØªØ¨Ø¯ÛŒÙ„ ØªØ§Ø±ÛŒØ®â€ŒÙ‡Ø§ÛŒ Ø¬Ù„Ø§Ù„ÛŒ Ù‚Ø¯ÛŒÙ…ÛŒ Ù‚Ø·Ø¹ÛŒâ€ŒÙ‡Ø§ Ø¨Ù‡ Ù…ÛŒÙ„Ø§Ø¯ÛŒ (ÛŒÚ©â€ŒØ¨Ø§Ø± Ø§Ø¬Ø±Ø§)
route('POST', '/api/admin/outages/fix-dates', function($p,$b,$u){
  $rows = Db::all("SELECT id, outage_date FROM system_outages");
  $fixed = 0;
  foreach ($rows as $r) {
    $d = $r['outage_date'];
    if (preg_match('/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})$/', $d, $m)) {
      $jy=(int)$m[1];
      if ($jy >= 1300 && $jy <= 1500) {
        list($gy,$gm,$gd) = jalali_to_gregorian($jy,(int)$m[2],(int)$m[3]);
        $g = sprintf('%04d-%02d-%02d', $gy,$gm,$gd);
        Db::run("UPDATE system_outages SET outage_date=? WHERE id=?", [$g, $r['id']]);
        $fixed++;
      }
    }
  }
  return ['fixed'=>$fixed, 'total'=>count($rows)];
}, false, ADMIN);

route('GET', '/api/admin/outages', function($p,$b,$u){
  $jm=$_GET['jmonth']??''; // YYYY-MM Ø¬Ù„Ø§Ù„ÛŒ Ø§Ø®ØªÛŒØ§Ø±ÛŒ Ø¨Ø±Ø§ÛŒ ÙÛŒÙ„ØªØ±
  $cond=[]; $args=[];
  if(!empty($_GET['line_id'])){ $cond[]="o.line_id=?"; $args[]=(int)$_GET['line_id']; }
  if(!empty($_GET['from'])){ $cond[]="o.outage_date>=?"; $args[]=$_GET['from']; }
  if(!empty($_GET['to'])){ $cond[]="o.outage_date<=?"; $args[]=$_GET['to']; }
  $where=$cond?('WHERE '.implode(' AND ',$cond)):'';
  $rows=Db::all("SELECT o.id,o.outage_date,o.start_time,o.end_time,o.minutes,o.note,o.line_id,
      l.code line_code,l.origin,l.destination, CONCAT(us.first_name,' ',us.last_name) reporter
    FROM system_outages o LEFT JOIN `lines` l ON l.id=o.line_id LEFT JOIN users us ON us.id=o.reported_by
    $where ORDER BY o.outage_date DESC, o.id DESC LIMIT 2000",$args);
  // ØªØ¬Ù…ÛŒØ¹ per-line: Ù‡Ù… Ù…Ø¬Ù…ÙˆØ¹ Ø¯Ù‚ÛŒÙ‚Ù‡ØŒ Ù‡Ù… ØªØ¹Ø¯Ø§Ø¯ Ø¯ÙØ¹Ø§Øª Ù‚Ø·Ø¹ÛŒ
  $byLine=[]; $byDay=[]; $cntLine=[]; $byMonth=[];
  foreach($rows as $r){
    $lk=$r['line_code']?:('#'.$r['line_id']);
    $byLine[$lk]=($byLine[$lk]??0)+(int)$r['minutes'];
    $cntLine[$lk]=($cntLine[$lk]??0)+1;
    $byDay[$r['outage_date']]=($byDay[$r['outage_date']]??0)+(int)$r['minutes'];
    // Ù…Ø§Ù‡ Ù…ÛŒÙ„Ø§Ø¯ÛŒ Ø¨Ø±Ø§ÛŒ Ù†Ù…ÙˆØ¯Ø§Ø± Ù…Ø§Ù‡Ø§Ù†Ù‡ (YYYY-MM)
    $mon=substr((string)$r['outage_date'],0,7);
    if(!isset($byMonth[$mon])) $byMonth[$mon]=['minutes'=>0,'count'=>0];
    $byMonth[$mon]['minutes']+=(int)$r['minutes'];
    $byMonth[$mon]['count']+=1;
  }
  // Ù…Ø±ØªØ¨â€ŒØ³Ø§Ø²ÛŒ Ø®Ø·ÙˆØ· Ø¨Ø± Ø§Ø³Ø§Ø³ Ø¨ÛŒØ´ØªØ±ÛŒÙ† ØªØ¹Ø¯Ø§Ø¯ Ù‚Ø·Ø¹ÛŒ (Ø¨Ø±Ø§ÛŒ Ù†Ù…ÙˆØ¯Ø§Ø±)
  arsort($cntLine);
  $topByCount=[]; foreach($cntLine as $lk=>$c){ $topByCount[]=['line'=>$lk,'count'=>$c,'minutes'=>$byLine[$lk]??0]; }
  return ['rows'=>$rows,'by_line'=>$byLine,'count_line'=>$cntLine,'by_day'=>$byDay,
          'by_month'=>$byMonth,'top_by_count'=>$topByCount,
          'total'=>array_sum($byLine),'total_count'=>count($rows)];
}, false, ADMIN);

// Ø®Ø±ÙˆØ¬ÛŒ CSV Ù‚Ø·Ø¹ÛŒâ€ŒÙ‡Ø§
route('GET', '/api/admin/outages/export', function($p,$b,$u){
  $cond=[]; $args=[];
  if(!empty($_GET['line_id'])){ $cond[]="o.line_id=?"; $args[]=(int)$_GET['line_id']; }
  if(!empty($_GET['from'])){ $cond[]="o.outage_date>=?"; $args[]=$_GET['from']; }
  if(!empty($_GET['to'])){ $cond[]="o.outage_date<=?"; $args[]=$_GET['to']; }
  $where=$cond?('WHERE '.implode(' AND ',$cond)):'';
  $rows=Db::all("SELECT o.outage_date,o.start_time,o.end_time,o.minutes,o.note,l.code line_code,
      CONCAT(us.first_name,' ',us.last_name) reporter
    FROM system_outages o LEFT JOIN `lines` l ON l.id=o.line_id LEFT JOIN users us ON us.id=o.reported_by $where
    ORDER BY o.outage_date DESC, o.id DESC LIMIT 10000",$args);
  header('Content-Type: text/csv; charset=UTF-8');
  header('Content-Disposition: attachment; filename="outages.csv"');
  echo "\xEF\xBB\xBF"; $out=fopen('php://output','w');
  $hm=fn($m)=>sprintf('%d:%02d',intdiv($m,60),$m%60);
  fputcsv($out,['ØªØ§Ø±ÛŒØ®','Ø®Ø·','Ø´Ø±ÙˆØ¹ Ù‚Ø·Ø¹ÛŒ','Ù¾Ø§ÛŒØ§Ù† Ù‚Ø·Ø¹ÛŒ','Ù…Ø¯Øª (Ø³Ø§Ø¹Øª:Ø¯Ù‚ÛŒÙ‚Ù‡)','Ù…Ø¯Øª (Ø¯Ù‚ÛŒÙ‚Ù‡)','Ø«Ø¨Øªâ€ŒÚ©Ù†Ù†Ø¯Ù‡','ØªÙˆØ¶ÛŒØ­Ø§Øª']);
  foreach($rows as $r) fputcsv($out,[$r['outage_date'],$r['line_code'],$r['start_time'],$r['end_time'],$hm($r['minutes']),$r['minutes'],$r['reporter'],$r['note']]);
  fclose($out); exit;
}, false, ADMIN);

// Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù¾ÛŒØ§Ù…Ú© Ø¨Ø±Ø§ÛŒ Ø§Ù¾: Ù‚Ø§Ù„Ø¨â€ŒÙ‡Ø§ + Ø§ÛŒÙ†Ú©Ù‡ Ø¢ÛŒØ§ ÙÙ‚Ø· Ù‚Ø§Ù„Ø¨ Ù…Ø¬Ø§Ø² Ø§Ø³Øª
route('GET', '/api/sms/config', function($p,$b,$u){
  $tr = Db::one("SELECT value FROM app_settings WHERE `key`='sms_templates'");
  $templates = $tr ? json_decode($tr['value'], true) : [];
  if (!is_array($templates)) $templates = [];
  $orow = Db::one("SELECT value FROM app_settings WHERE `key`='sms_templates_only'");
  $only = $orow ? (bool)json_decode($orow['value'], true) : false;
  return ['templates'=>array_values($templates), 'templates_only'=>$only];
}, false);

// Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† ÛŒÚ© Ø®Ø· Ø®Ø§Øµ (Ø¨Ø±Ø§ÛŒ Ø§Ù†ØªØ®Ø§Ø¨ Ú¯ÛŒØ±Ù†Ø¯Ù‡)
route('GET', '/api/sms/drivers-by-line', function($p,$b,$u){
  $lineId = (int)($_GET['line_id'] ?? 0);
  if (!$lineId) return [];
  $role = $_GET['role'] ?? ''; // beneficiary | helper | driver | '' (Ù‡Ù…Ù‡)

  $result = [];
  $seen = [];

  // Ù…Ù†Ø¨Ø¹ Û±: Ø§Ø² Ø·Ø±ÛŒÙ‚ vehicle_drivers (Ø¯Ù‚ÛŒÙ‚â€ŒØªØ±ÛŒÙ†ØŒ Ø´Ø§Ù…Ù„ Ù†Ù‚Ø´)
  $cond = "ve.line_id=? AND d.mobile IS NOT NULL AND d.mobile<>''"; $args=[$lineId];
  if (in_array($role,['beneficiary','helper','driver'])) { $cond.=" AND vd.role=?"; $args[]=$role; }
  $rows1 = Db::all("SELECT DISTINCT d.id, CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,'')) name, d.mobile, vd.role AS role
    FROM drivers d JOIN vehicle_drivers vd ON vd.driver_id=d.id JOIN vehicles ve ON ve.id=vd.vehicle_id
    WHERE $cond ORDER BY d.last_name", $args);
  foreach ($rows1 as $r) { if (!isset($seen[$r['id']])) { $seen[$r['id']]=true; $result[]=$r; } }

  // Ù…Ù†Ø¨Ø¹ Û² (Ù¾Ø´ØªÛŒØ¨Ø§Ù†): Ø§Ú¯Ø± vehicle_drivers Ø®Ø§Ù„ÛŒ Ø¨ÙˆØ¯ØŒ Ø§Ø² Ø±ÙˆÛŒ Ú©Ø¯ Ù…Ù„ÛŒ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±/Ù…Ø§Ù„Ú© Ø®ÙˆØ¯Ø±Ùˆ
  // ÙÙ‚Ø· ÙˆÙ‚ØªÛŒ Ù†Ù‚Ø´ Â«Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±Â» ÛŒØ§ Â«Ù‡Ù…Ù‡Â» Ø®ÙˆØ§Ø³ØªÙ‡ Ø´Ø¯Ù‡ (Ú†ÙˆÙ† Ø§ÛŒÙ†Ù‡Ø§ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±/Ù…Ø§Ù„Ú©â€ŒØ§Ù†Ø¯)
  if ($role === '' || $role === 'beneficiary') {
    $rows2 = Db::all("SELECT DISTINCT d.id, CONCAT(COALESCE(d.first_name,''),' ',COALESCE(d.last_name,'')) name, d.mobile, 'beneficiary' role
      FROM vehicles ve JOIN drivers d ON d.national_id = COALESCE(ve.beneficiary_national_id, ve.owner_national_id)
      WHERE ve.line_id=? AND d.mobile IS NOT NULL AND d.mobile<>'' ORDER BY d.last_name", [$lineId]);
    foreach ($rows2 as $r) { if (!isset($seen[$r['id']])) { $seen[$r['id']]=true; $result[]=$r; } }
  }

  return $result;
});

// Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ Ø§Ø±Ø³Ø§Ù„ÛŒÙ Ø®ÙˆØ¯Ù Ú©Ø§Ø±Ø¨Ø± (Ø§Ù¾ Ùˆ Ø³Ø§ÛŒØª)
route('GET', '/api/my/sms-log', fn($p,$b,$u) => Db::all(
  "SELECT id, to_mobile, body, kind, status, delivery_code, delivery_at, created_at, driver_id
   FROM sms_log WHERE sent_by=? ORDER BY created_at DESC LIMIT 200", [$u['id']]));

// Ø³Ù‡Ù…ÛŒÙ‡Ù” Ù¾ÛŒØ§Ù…Ú© Ú©Ø§Ø±Ø¨Ø± ÙØ¹Ù„ÛŒ: Ø§Ø¹ØªØ¨Ø§Ø± Ù¾Ù†Ù„ + Ø³Ù‚Ù Ø´Ø®ØµÛŒ + Ù…ØµØ±Ù Ø§Ù…Ø±ÙˆØ² (Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ Ø¯Ø± Ø§Ù¾)
route('GET', '/api/my/sms-quota', function($p,$b,$u){
  $g = function($k) { $r=Db::one("SELECT value FROM app_settings WHERE `key`=?",[$k]); return $r ? json_decode($r['value'],true) : null; };
  $globalLimit = (int)($g('sms_daily_limit') ?? 0);
  $userLimit   = (int)($g("sms_limit_user_{$u['id']}") ?? 0);
  // Ø³Ù‚Ù Ù…Ø¤Ø«Ø±: Ø§Ú¯Ø± Ø³Ù‚Ù Ø´Ø®ØµÛŒ ØªØ¹Ø±ÛŒÙ Ø´Ø¯Ù‡ØŒ Ø¢Ù†Ø› ÙˆÚ¯Ø±Ù†Ù‡ Ø³Ù‚Ù Ú©Ù„ÛŒ
  $effectiveLimit = $userLimit > 0 ? $userLimit : $globalLimit;
  $sentToday = (int)(Db::one("SELECT COUNT(*) n FROM sms_log WHERE sent_by=? AND DATE(created_at)=CURDATE()", [$u['id']])['n'] ?? 0);
  $sentMonth = (int)(Db::one("SELECT COUNT(*) n FROM sms_log WHERE sent_by=? AND DATE_FORMAT(created_at,'%Y-%m')=DATE_FORMAT(NOW(),'%Y-%m')", [$u['id']])['n'] ?? 0);
  // Ø§Ø¹ØªØ¨Ø§Ø± Ù¾Ù†Ù„: Ø¨Ø±Ø§ÛŒ Ø§Ø¯Ù…ÛŒÙ† ÛŒØ§ Ú©Ø§Ø±Ø¨Ø±Ø§Ù†ÛŒ Ú©Ù‡ Ø§Ø¬Ø§Ø²Ù‡Ù” Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ø¯Ø§Ø±Ù†Ø¯
  $credit = null;
  $canSeeCredit = _can_send_sms($u);
  if ($canSeeCredit && Sms::isEnabled()) {
    try {
      $c = Sms::credit();
      if ($c && !empty($c['ok'])) {
        $amt = (float)($c['credit'] ?? 0);
        $credit = ['amount'=>$amt, 'approx_count'=>$amt > 0 ? floor($amt / 0.4) : 0];
      }
    } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  }
  return [
    'effective_limit' => $effectiveLimit,         // Ø³Ù‚Ù Ø±ÙˆØ²Ø§Ù†Ù‡Ù” Ø§ÛŒÙ† Ú©Ø§Ø±Ø¨Ø± (Û° = Ù†Ø§Ù…Ø­Ø¯ÙˆØ¯)
    'sent_today'      => $sentToday,              // Ù…ØµØ±Ù Ø§Ù…Ø±ÙˆØ²
    'remaining_today' => $effectiveLimit > 0 ? max(0, $effectiveLimit - $sentToday) : null, // Ø¨Ø§Ù‚ÛŒÙ…Ø§Ù†Ø¯Ù‡ (null = Ù†Ø§Ù…Ø­Ø¯ÙˆØ¯)
    'sent_month'      => $sentMonth,
    'panel_credit'    => $credit,                 // Ø§Ø¹ØªØ¨Ø§Ø± Ù¾Ù†Ù„ (ÙÙ‚Ø· Ø§Ø¯Ù…ÛŒÙ†)
  ];
});

// ØªØ§Ø±ÛŒØ®Ú†Ù‡Ù” Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ ÛŒÚ© Ø±Ø§Ù†Ù†Ø¯Ù‡ (Ù‡Ø± Ø¹Ù†ÙˆØ§Ù†ÛŒ Ú©Ù‡ ØªØ§Ú©Ù†ÙˆÙ† Ø§Ø±Ø³Ø§Ù„ Ø´Ø¯Ù‡) â€” Ø§Ù¾ Ùˆ Ø³Ø§ÛŒØª
route('GET', '/api/drivers/{id}/sms', function($p,$b,$u){
  $d = Db::one("SELECT mobile FROM drivers WHERE id=?", [$p['id']]);
  $mobile = $d['mobile'] ?? '';
  // Ù‡Ù… Ø¨Ø§ driver_id Ùˆ Ù‡Ù… Ø¨Ø§ Ø´Ù…Ø§Ø±Ù‡Ù” Ù…ÙˆØ¨Ø§ÛŒÙ„ (Ø¨Ø±Ø§ÛŒ Ø±Ú©ÙˆØ±Ø¯Ù‡Ø§ÛŒ Ù‚Ø¯ÛŒÙ…ÛŒ)
  return Db::all("SELECT s.id, s.to_mobile, s.body, s.kind, s.status, s.delivery_code, s.delivery_at, s.created_at,
      CONCAT(COALESCE(us.first_name,''),' ',COALESCE(us.last_name,'')) sender
    FROM sms_log s LEFT JOIN users us ON us.id=s.sent_by
    WHERE s.driver_id=? OR (? <> '' AND s.to_mobile=?) ORDER BY s.created_at DESC LIMIT 200",
    [$p['id'], $mobile, $mobile]);
});

// ÙØ±Ø§Ù…ÙˆØ´ÛŒ Ø±Ù…Ø² Ø¹Ø¨ÙˆØ±: Ø§Ø±Ø³Ø§Ù„ Ú©Ø¯ Ø¨Ù‡ Ù…ÙˆØ¨Ø§ÛŒÙ„ Ú©Ø§Ø±Ø¨Ø± (Ø¹Ù…ÙˆÙ…ÛŒ)
route('POST', '/api/auth/forgot-password', function($p,$b,$u){
  $username = trim($b['username'] ?? '');
  if ($username==='') Http::error('Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯',400);
  $usr = Db::one("SELECT id, phone FROM users WHERE username=? AND is_active=1", [$username]);
  // Ù¾Ø§Ø³Ø® ÛŒÚ©Ø³Ø§Ù† Ø¨Ø±Ø§ÛŒ Ø¬Ù„ÙˆÚ¯ÛŒØ±ÛŒ Ø§Ø² Ø§ÙØ´Ø§ÛŒ ÙˆØ¬ÙˆØ¯/Ø¹Ø¯Ù…â€ŒÙˆØ¬ÙˆØ¯ Ú©Ø§Ø±Ø¨Ø±
  $generic = ['ok'=>true, 'message'=>'Ø¯Ø± ØµÙˆØ±Øª Ù…Ø¹ØªØ¨Ø± Ø¨ÙˆØ¯Ù† Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒØŒ Ú©Ø¯ Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ù¾ÛŒØ§Ù…Ú© Ø´Ø¯.'];
  if (!$usr || empty($usr['phone'])) return $generic;
  if (!Sms::isEnabled()) Http::error('Ø³Ø±ÙˆÛŒØ³ Ù¾ÛŒØ§Ù…Ú© ÙØ¹Ø§Ù„ Ù†ÛŒØ³ØªØ› Ø¨Ø§ Ù…Ø¯ÛŒØ± ØªÙ…Ø§Ø³ Ø¨Ú¯ÛŒØ±ÛŒØ¯.',400);
  $code = (string)random_int(10000, 99999);
  Db::run("UPDATE users SET reset_code=?, reset_expires=DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id=?", [$code, $usr['id']]);
  Sms::send([$usr['phone']], "Ú©Ø¯ Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ø±Ù…Ø² Ø¹Ø¨ÙˆØ± Ø³Ø§Ù…Ø§Ù†Ù‡Ù” Ù…Ø¯ÛŒØ±ÛŒØª Ø®Ø·ÙˆØ·: $code (ØªØ§ Û±Ûµ Ø¯Ù‚ÛŒÙ‚Ù‡ Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª)", 'reset', $usr['id']);
  return $generic;
}, true);

// ØªÙ†Ø¸ÛŒÙ… Ø±Ù…Ø² Ø¬Ø¯ÛŒØ¯ Ø¨Ø§ Ú©Ø¯ Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ (Ø¹Ù…ÙˆÙ…ÛŒ)
route('POST', '/api/auth/reset-password', function($p,$b,$u){
  $username = trim($b['username'] ?? ''); $code = trim($b['code'] ?? ''); $pw = $b['password'] ?? '';
  if ($username===''||$code==='') Http::error('Ù†Ø§Ù… Ú©Ø§Ø±Ø¨Ø±ÛŒ Ùˆ Ú©Ø¯ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯',400);
  if (strlen($pw) < 6) Http::error('Ø±Ù…Ø² Ø¬Ø¯ÛŒØ¯ Ø­Ø¯Ø§Ù‚Ù„ Û¶ Ú©Ø§Ø±Ø§Ú©ØªØ±',400);
  $usr = Db::one("SELECT id FROM users WHERE username=? AND reset_code=? AND reset_expires IS NOT NULL AND reset_expires>=NOW()", [$username, $code]);
  if (!$usr) Http::error('Ú©Ø¯ Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± ÛŒØ§ Ù…Ù†Ù‚Ø¶ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª',400);
  Db::run("UPDATE users SET password_hash=?, reset_code=NULL, reset_expires=NULL, pw_changed_at=NOW() WHERE id=?",
    [password_hash($pw, PASSWORD_BCRYPT), $usr['id']]);
  return ['ok'=>true];
}, true);

// ØªØ§Ø±ÛŒØ®Ú†Ù‡Ù” Ù¾ÛŒØ§Ù…Ú©â€ŒÙ‡Ø§ÛŒ Ø§Ø±Ø³Ø§Ù„ÛŒ (Ø§Ø¯Ù…ÛŒÙ†)
route('GET', '/api/admin/sms-log', function($p,$b,$u){
  $from = $_GET['from'] ?? date('Y-m-d', time()-7*86400); $to = $_GET['to'] ?? date('Y-m-d');
  $from = date('Y-m-d', strtotime($from)); $to = date('Y-m-d', strtotime($to));
  $kind = $_GET['kind'] ?? '';
  $cond = "DATE(s.created_at) BETWEEN ? AND ?"; $args = [$from,$to];
  if ($kind!=='') { $cond .= " AND s.kind=?"; $args[]=$kind; }
  if (!empty($_GET['sent_by'])) { $cond .= " AND s.sent_by=?"; $args[]=(int)$_GET['sent_by']; }
  return Db::all("SELECT s.id, s.to_mobile, s.body, s.kind, s.status, s.message_id, s.delivery_code, s.delivery_at, s.created_at, s.sent_by,
      CONCAT(COALESCE(us.first_name,''),' ',COALESCE(us.last_name,'')) sender
    FROM sms_log s LEFT JOIN users us ON us.id=s.sent_by
    WHERE $cond ORDER BY s.created_at DESC LIMIT 1000", $args);
}, false, ADMIN);

// Ø¨Ù‡â€ŒØ±ÙˆØ²Ø±Ø³Ø§Ù†ÛŒ ÙˆØ¶Ø¹ÛŒØª ØªØ­ÙˆÛŒÙ„ Ø§Ø² Ø³Ø±ÙˆÛŒØ³ (Ø§Ø¯Ù…ÛŒÙ†)
route('POST', '/api/admin/sms-log/refresh-status', function($p,$b,$u){
  $from = $_GET['from'] ?? date('Y-m-d', time()-7*86400); $to = $_GET['to'] ?? date('Y-m-d');
  $from = date('Y-m-d', strtotime($from)); $to = date('Y-m-d', strtotime($to));
  // ÙÙ‚Ø· Ù…ÙˆØ§Ø±Ø¯ÛŒ Ú©Ù‡ Ø´Ù†Ø§Ø³Ù‡Ù” Ù¾ÛŒØ§Ù… Ø¯Ø§Ø±Ù†Ø¯ Ùˆ Ø·ÛŒ Û· Ø±ÙˆØ² Ø§Ø®ÛŒØ± Ø§Ø±Ø³Ø§Ù„ Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯ (Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ø³Ø±ÙˆÛŒØ³)
  $rows = Db::all("SELECT id, message_id FROM sms_log
    WHERE message_id IS NOT NULL AND message_id<>'' AND status='ok'
      AND DATE(created_at) BETWEEN ? AND ? AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
    ORDER BY created_at DESC LIMIT 500", [$from,$to]);
  if (!$rows) return ['ok'=>true, 'updated'=>0, 'note'=>'Ù…ÙˆØ±Ø¯ÛŒ Ø¨Ø±Ø§ÛŒ Ø¨Ø±Ø±Ø³ÛŒ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯ (ÛŒØ§ Ø¨ÛŒØ´ Ø§Ø² Û· Ø±ÙˆØ² Ú¯Ø°Ø´ØªÙ‡)'];
  $ids = array_map(fn($r)=>$r['message_id'], $rows);
  // Ø¨Ø±Ø±Ø³ÛŒ Ø¯Ø³ØªÙ‡â€ŒØ§ÛŒ (Ø­Ø¯Ø§Ú©Ø«Ø± ÛµÛ°ØªØ§ÛŒÛŒ)
  $updated = 0;
  foreach (array_chunk($ids, 50) as $chunk) {
    $st = Sms::messageStatus($chunk);
    if (isset($st['ok']) && $st['ok']===false) return ['ok'=>false, 'error'=>$st['error'] ?? 'Ø®Ø·Ø§ Ø¯Ø± Ø¯Ø±ÛŒØ§ÙØª ÙˆØ¶Ø¹ÛŒØª'];
    foreach ($chunk as $mid) {
      if (array_key_exists((string)$mid, $st)) {
        Db::run("UPDATE sms_log SET delivery_code=?, delivery_at=NOW() WHERE message_id=?", [$st[(string)$mid], $mid]);
        $updated++;
      }
    }
  }
  return ['ok'=>true, 'updated'=>$updated];
}, false, ADMIN);

// Ø®Ø±ÙˆØ¬ÛŒ Ø§Ú©Ø³Ù„ (CSV Ø¨Ø§ BOM) ØªØ§Ø±ÛŒØ®Ú†Ù‡Ù” Ù¾ÛŒØ§Ù…Ú© (Ø§Ø¯Ù…ÛŒÙ†)
route('GET', '/api/admin/sms-log/export', function($p,$b,$u){
  $from = $_GET['from'] ?? date('Y-m-d', time()-7*86400); $to = $_GET['to'] ?? date('Y-m-d');
  $from = date('Y-m-d', strtotime($from)); $to = date('Y-m-d', strtotime($to));
  $kind = $_GET['kind'] ?? '';
  $cond = "DATE(s.created_at) BETWEEN ? AND ?"; $args=[$from,$to];
  if ($kind!=='') { $cond .= " AND s.kind=?"; $args[]=$kind; }
  if (!empty($_GET['sent_by'])) { $cond .= " AND s.sent_by=?"; $args[]=(int)$_GET['sent_by']; }
  $rows = Db::all("SELECT s.to_mobile, s.body, s.kind, s.status, s.message_id, s.delivery_code, s.created_at,
      CONCAT(COALESCE(us.first_name,''),' ',COALESCE(us.last_name,'')) sender
    FROM sms_log s LEFT JOIN users us ON us.id=s.sent_by WHERE $cond ORDER BY s.created_at DESC LIMIT 5000", $args);
  $kindFa = ['register'=>'Ø«Ø¨Øªâ€ŒÙ†Ø§Ù…','reset'=>'Ø¨Ø§Ø²ÛŒØ§Ø¨ÛŒ Ø±Ù…Ø²','driver'=>'Ø¨Ù‡ Ø±Ø§Ù†Ù†Ø¯Ù‡','test'=>'Ø¢Ø²Ù…Ø§ÛŒØ´ÛŒ'];
  header('Content-Type: text/csv; charset=UTF-8');
  header('Content-Disposition: attachment; filename="sms_'.$from.'_'.$to.'.csv"');
  echo "\xEF\xBB\xBF"; // BOM Ø¨Ø±Ø§ÛŒ Ù†Ù…Ø§ÛŒØ´ ØµØ­ÛŒØ­ ÙØ§Ø±Ø³ÛŒ Ø¯Ø± Ø§Ú©Ø³Ù„
  $out = fopen('php://output','w');
  fputcsv($out, ['ØªØ§Ø±ÛŒØ® Ø§Ø±Ø³Ø§Ù„','Ø´Ù…Ø§Ø±Ù‡ Ú¯ÛŒØ±Ù†Ø¯Ù‡','Ù†ÙˆØ¹','ÙˆØ¶Ø¹ÛŒØª Ø§Ø±Ø³Ø§Ù„','Ø´Ù†Ø§Ø³Ù‡Ù” Ù¾ÛŒØ§Ù…','ÙˆØ¶Ø¹ÛŒØª ØªØ­ÙˆÛŒÙ„','ÙØ±Ø³ØªÙ†Ø¯Ù‡','Ù…ØªÙ†']);
  foreach ($rows as $r) {
    fputcsv($out, [
      fa_datetime($r['created_at']),
      $r['to_mobile'],
      $kindFa[$r['kind']] ?? ($r['kind'] ?: 'â€”'),
      $r['status']==='ok' ? 'Ø§Ø±Ø³Ø§Ù„â€ŒØ´Ø¯Ù‡' : 'Ø®Ø·Ø§',
      $r['message_id'] ?: 'â€”',
      $r['delivery_code']!==null ? Sms::deliveryText($r['delivery_code']) : 'Ø¨Ø±Ø±Ø³ÛŒâ€ŒÙ†Ø´Ø¯Ù‡',
      trim($r['sender']) ?: 'â€”',
      $r['body'],
    ]);
  }
  fclose($out); exit;
}, false, ADMIN);

// ---------------- Ù¾ÛŒØ§Ù…Ú© Ø§Ù†Ù‚Ø¶Ø§ÛŒ Ù¾Ø±ÙˆØ§Ù†Ù‡/Ø¨ÛŒÙ…Ù‡/Ù…Ø¹Ø§ÛŒÙ†Ù‡ ----------------
// Ø§Ù†ÙˆØ§Ø¹: taxi_lic (Ù¾Ø±ÙˆØ§Ù†Ù‡ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ)ØŒ op_lic (Ù¾Ø±ÙˆØ§Ù†Ù‡ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ)ØŒ inspection (Ù…Ø¹Ø§ÛŒÙ†Ù‡ ÙÙ†ÛŒ)ØŒ insurance (Ø¨ÛŒÙ…Ù‡ Ø´Ø®Øµ Ø«Ø§Ù„Ø«)
function _expiry_recipients($type, $mode, $days, $lineIds = null) {
  $days = max(0, (int)$days);
  $hasLine = is_array($lineIds) && count($lineIds) > 0;
  $lineIn = $hasLine ? implode(',', array_fill(0, count($lineIds), '?')) : '';
  $rows = [];
  if ($type === 'taxi_lic' || $type === 'op_lic') {
    $col = $type === 'taxi_lic' ? 'taxi_lic_expire' : 'op_lic_expire';
    $sql = "SELECT DISTINCT d.id, d.first_name, d.last_name, d.mobile, d.$col expire, d.national_id
            FROM drivers d";
    $args = [];
    if ($hasLine) {
      $sql .= " JOIN vehicle_drivers vd ON vd.driver_id=d.id JOIN vehicles ve ON ve.id=vd.vehicle_id AND ve.line_id IN ($lineIn)";
      $args = $lineIds;
    }
    $sql .= " WHERE d.$col IS NOT NULL AND d.$col<>'' AND d.mobile IS NOT NULL AND d.mobile<>''";
    $rows = Db::all($sql, $args);
  } else {
    $col = $type === 'inspection' ? 'tech_inspection_expire' : 'insurance_expire';
    $sql = "SELECT v.id, v.plate, v.$col expire, v.line_id,
              d.first_name, d.last_name, d.mobile, d.national_id
            FROM vehicles v LEFT JOIN drivers d ON d.national_id=v.owner_national_id
            WHERE v.$col IS NOT NULL AND v.$col<>'' AND d.mobile IS NOT NULL AND d.mobile<>''";
    $args = [];
    if ($hasLine) { $sql .= " AND v.line_id IN ($lineIn)"; $args = $lineIds; }
    $rows = Db::all($sql, $args);
  }
  // ÙÛŒÙ„ØªØ± Ø¨Ø± Ø§Ø³Ø§Ø³ ÙˆØ¶Ø¹ÛŒØª Ø§Ù†Ù‚Ø¶Ø§
  $now = time(); $limit = strtotime("+$days days");
  $out = [];
  foreach ($rows as $r) {
    $ts = j_to_ts($r['expire']);
    if ($ts === null) continue;
    if ($mode === 'expired') { if ($ts >= $now) continue; }
    else { if ($ts < $now || $ts > $limit) continue; } // Ø±Ùˆ Ø¨Ù‡ Ø§Ù†Ù‚Ø¶Ø§: Ø¨ÛŒÙ† Ø­Ø§Ù„Ø§ ØªØ§ days Ø±ÙˆØ² Ø¢ÛŒÙ†Ø¯Ù‡
    $out[] = $r;
  }
  return $out;
}

function _expiry_message($type, $mode, $r) {
  $cfgRow = Db::one("SELECT value FROM app_settings WHERE `key`='sms_expiry'");
  $cfg = $cfgRow ? json_decode($cfgRow['value'], true) : [];
  $tpl = $cfg[$type]['template'] ?? '';
  $get = function($k){ $r=Db::one("SELECT value FROM app_settings WHERE `key`=?", [$k]); return $r? (json_decode($r['value'],true) ?: '') : ''; };
  $company = $get('company_name');
  $address = $get('company_address');
  $phone   = $get('company_phone');
  $licName = ['taxi_lic'=>'Ù¾Ø±ÙˆØ§Ù†Ù‡Ù” ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ','op_lic'=>'Ù¾Ø±ÙˆØ§Ù†Ù‡Ù” Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ','inspection'=>'Ù…Ø¹Ø§ÛŒÙ†Ù‡Ù” ÙÙ†ÛŒ','insurance'=>'Ø¨ÛŒÙ…Ù‡Ù” Ø´Ø®Øµ Ø«Ø§Ù„Ø«'][$type] ?? 'Ù¾Ø±ÙˆØ§Ù†Ù‡';
  $verb = $mode === 'expired' ? 'Ù…Ù†Ù‚Ø¶ÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª' : 'Ù…Ù†Ù‚Ø¶ÛŒ Ù…ÛŒâ€ŒØ´ÙˆØ¯';
  if (trim($tpl) === '') {
    $tpl = "ØªØ§Ú©Ø³ÛŒØ±Ø§Ù† Ú¯Ø±Ø§Ù…ÛŒ {name}\n{lic} Ø´Ù…Ø§ Ø¯Ø± Ù…ÙˆØ±Ø® {expire} {verb}Ø› Ù„Ø·ÙØ§Ù‹ Ù‡Ø±Ú†Ù‡ Ø³Ø±ÛŒØ¹â€ŒØªØ± Ø¨Ø§ Ù…Ø±Ø§Ø¬Ø¹Ù‡ Ø¨Ù‡ Ø´Ø±Ú©Øª {company} ÙˆØ§Ù‚Ø¹ Ø¯Ø± {address} Ù…Ø±Ø§Ø¬Ø¹Ù‡ Ù†Ù…Ø§ÛŒÛŒØ¯ Ùˆ ÛŒØ§ Ø¨Ø§ Ø´Ù…Ø§Ø±Ù‡ {phone} ØªÙ…Ø§Ø³ Ø­Ø§ØµÙ„ Ù†Ù…Ø§ÛŒÛŒØ¯.";
  }
  $name = trim(($r['first_name']??'').' '.($r['last_name']??''));
  return str_replace(
    ['{name}','{expire}','{company}','{address}','{phone}','{lic}','{verb}','{plate}'],
    [$name, $r['expire']??'', $company, $address, $phone, $licName, $verb, $r['plate']??''],
    $tpl);
}

// Ù¾ÛŒØ´â€ŒÙ†Ù…Ø§ÛŒØ´ Ú¯ÛŒØ±Ù†Ø¯Ú¯Ø§Ù† Ùˆ Ù…ØªÙ† (Ø§Ø¯Ù…ÛŒÙ†)
route('GET', '/api/admin/sms-expiry/preview', function($p,$b,$u){
  $type = $_GET['type'] ?? 'taxi_lic'; $mode = $_GET['mode'] ?? 'expiring'; $days = (int)($_GET['days'] ?? 30);
  $lines = isset($_GET['lines']) && $_GET['lines']!=='' ? array_map('intval', explode(',', $_GET['lines'])) : null;
  $rec = _expiry_recipients($type, $mode, $days, $lines);
  $out = [];
  foreach ($rec as $r) $out[] = [
    'name'=>trim(($r['first_name']??'').' '.($r['last_name']??'')),
    'mobile'=>$r['mobile'], 'expire'=>$r['expire'], 'plate'=>$r['plate']??null,
    'message'=>_expiry_message($type,$mode,$r),
  ];
  return ['count'=>count($out), 'recipients'=>$out];
}, false, ADMIN);

// Ø§Ø±Ø³Ø§Ù„ Ù¾ÛŒØ§Ù…Ú© Ù†Ù…ÙˆÙ†Ù‡ (Ø§Ø¯Ù…ÛŒÙ†)
route('POST', '/api/admin/sms-expiry/sample', function($p,$b,$u){
  $to = trim($b['mobile'] ?? ''); if ($to==='') Http::error('Ø´Ù…Ø§Ø±Ù‡Ù” Ù…Ù‚ØµØ¯ Ø±Ø§ ÙˆØ§Ø±Ø¯ Ú©Ù†ÛŒØ¯',400);
  $type = $b['type'] ?? 'taxi_lic'; $mode = $b['mode'] ?? 'expiring';
  $sample = ['first_name'=>'Ù†Ù…ÙˆÙ†Ù‡','last_name'=>'ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†','expire'=>'1404/06/31','mobile'=>$to,'plate'=>'12Ø§Ù„Ù345'];
  return _sms_checked_send([$to], _expiry_message($type,$mode,$sample), 'exp_'.$type, (int)$u['id']);
}, false, ADMIN);

// Ø§Ø±Ø³Ø§Ù„ Ø§Ù†Ø¨ÙˆÙ‡ Ø¨Ù‡ Ù‡Ù…Ù‡Ù” Ú¯ÛŒØ±Ù†Ø¯Ú¯Ø§Ù† Ù…Ù†Ø·Ø¨Ù‚ (Ø§Ø¯Ù…ÛŒÙ†)
route('POST', '/api/admin/sms-expiry/send', function($p,$b,$u){
  if (!Sms::isEnabled()) Http::error('Ø³Ø±ÙˆÛŒØ³ Ù¾ÛŒØ§Ù…Ú© ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª',400);
  $type = $b['type'] ?? 'taxi_lic'; $mode = $b['mode'] ?? 'expiring'; $days = (int)($b['days'] ?? 30);
  $lines = isset($b['lines']) && is_array($b['lines']) && $b['lines'] ? array_map('intval',$b['lines']) : null;
  $rec = _expiry_recipients($type, $mode, $days, $lines);
  if (!$rec) return ['ok'=>true, 'sent'=>0, 'note'=>'Ú¯ÛŒØ±Ù†Ø¯Ù‡â€ŒØ§ÛŒ Ù…Ù†Ø·Ø¨Ù‚ Ø¨Ø§ Ø´Ø±Ø§ÛŒØ· ÛŒØ§ÙØª Ù†Ø´Ø¯'];
  $items=[];
  foreach ($rec as $r) {
    $items[]=['mobile'=>$r['mobile'],'message'=>_expiry_message($type,$mode,$r)];
  }
  return _sms_checked_campaign($items,'exp_'.$type,(int)$u['id']);
}, false, ADMIN);

// Ø§Ø¬Ø±Ø§ÛŒ Ø®ÙˆØ¯Ú©Ø§Ø± Ø±ÙˆØ²Ø§Ù†Ù‡ Ø§Ø² Ø·Ø±ÛŒÙ‚ Cron Ø¨Ø±Ø§ÛŒ Ø§Ù†ÙˆØ§Ø¹ ÙØ¹Ø§Ù„â€ŒØ´Ø¯Ù‡
route('GET', '/api/cron/sms-expiry', function($p,$b,$u){
  $cfgK = Db::one("SELECT value FROM app_settings WHERE `key`='cron_key'");
  $key = $cfgK ? json_decode($cfgK['value'], true) : null;
  if (!$key || ($_GET['key'] ?? '') !== $key) Http::error('forbidden', 403);
  $cfgRow = Db::one("SELECT value FROM app_settings WHERE `key`='sms_expiry'");
  $cfg = $cfgRow ? json_decode($cfgRow['value'], true) : [];
  $report = [];
  foreach (['taxi_lic','op_lic','inspection','insurance'] as $type) {
    $c = $cfg[$type] ?? [];
    if (empty($c['auto_enabled'])) continue;
    $days = (int)($c['days'] ?? 30);
    $lines = (isset($c['lines']) && is_array($c['lines']) && $c['lines'] && !in_array('all',$c['lines'])) ? array_map('intval',$c['lines']) : null;
    $rec = _expiry_recipients($type, 'expiring', $days, $lines);
    $sent = 0;
    foreach ($rec as $r) {
      // Ø¬Ù„ÙˆÚ¯ÛŒØ±ÛŒ Ø§Ø² Ø§Ø±Ø³Ø§Ù„ ØªÚ©Ø±Ø§Ø±ÛŒ: Ø§Ú¯Ø± Ø¯Ø± Û· Ø±ÙˆØ² Ø§Ø®ÛŒØ± Ù‡Ù…ÛŒÙ† Ù†ÙˆØ¹ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø´Ù…Ø§Ø±Ù‡ Ø§Ø±Ø³Ø§Ù„ Ø´Ø¯Ù‡ØŒ Ø±Ø¯ Ø´ÙˆØ¯
      $dup = Db::one("SELECT id FROM sms_log WHERE to_mobile=? AND kind=? AND created_at>=DATE_SUB(NOW(),INTERVAL 7 DAY) LIMIT 1", [$r['mobile'],'exp_'.$type]);
      if ($dup) continue;
      $res = Sms::send([$r['mobile']], _expiry_message($type,'expiring',$r), 'exp_'.$type, null);
      if (!empty($res['ok'])) $sent++;
    }
    $report[$type] = $sent;
  }
  return ['ok'=>true, 'sent'=>$report];
}, true);

// ---------------- Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø´Ø®ØµÛŒ (Ú†Ú©â€ŒØ§ÛŒÙ†/Ú†Ú©â€ŒØ§ÙˆØª) ----------------
// Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ ØµÙØ­Ù‡Ù” Ø«Ø¨Øª Ø­Ø¶ÙˆØ±: Ø®Ø·ÙˆØ· Ú©Ø§Ø±Ø¨Ø± + Ù…Ø­Ø¯ÙˆØ¯Ù‡â€ŒÙ‡Ø§ + Ø´Ù†Ø§Ø³Ù‡â€ŒÙ‡Ø§ÛŒ Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ†
// ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø¬Ø§Ù…Ø¹ Ø§Ù¾ Ù…ÙˆØ¨Ø§ÛŒÙ„
// Ù…Ø­Ø§Ø³Ø¨Ù‡Ù” Ú©Ø³Ø± ÙÙ‚Ø· Ø¨Ø± Ù¾Ø§ÛŒÙ‡Ù” Ø±ÙˆÛŒØ¯Ø§Ø¯ ØµØ±ÛŒØ­ gps_off Ø§Ø³ØªØ› Ù†Ø¨ÙˆØ¯ checkpoint ÛŒØ§ app_background Ø´Ø§Ù‡Ø¯ Ø®Ø§Ù…ÙˆØ´ÛŒ GPS/Ø¨Ø³ØªÙ‡â€ŒØ´Ø¯Ù† Ú©Ø§Ù…Ù„ Ø¨Ø±Ù†Ø§Ù…Ù‡ Ù†ÛŒØ³Øª.
function _gps_work_required() {
  try {
    $r = Db::one("SELECT value FROM app_settings WHERE `key`='gps_work_required'");
  } catch (Throwable $e) { error_log('GPS work setting read failed: '.$e->getMessage()); return false; }
  if (!$r) return false;
  $v=json_decode((string)$r['value'],true);
  if (is_bool($v)) $required=$v;
  elseif (is_int($v) || is_float($v)) $required=((int)$v)!==0;
  else $required=in_array(strtolower(trim((string)$v)),['1','true','yes','on','enabled','ÙØ¹Ø§Ù„','Ø¨Ù„Ù‡'],true);
  if (!$required) return false;
  // ØªÙ†Ø¸ÛŒÙ… ÙØ¹Ø§Ù„Ù Ù‚Ø¯ÛŒÙ…ÛŒ timestamp Ù†Ø¯Ø§Ø±Ø¯Ø› Ø§Ø² Ø§ÙˆÙ„ÛŒÙ† Ø¨Ø±Ø±Ø³ÛŒ Ù¾Ø³ Ø§Ø² Ø§Ù†ØªØ´Ø§Ø± Ù…Ø¨Ù†Ø§ Ø¨Ø³Ø§Ø²ØŒ
  // Ø¨Ø¯ÙˆÙ† Ø§ÛŒÙ†Ú©Ù‡ Ø®Ø·Ø§ÛŒ Ø°Ø®ÛŒØ±Ù‡â€ŒØ³Ø§Ø²ÛŒ timestamp Ø§Ù„Ø²Ø§Ù… GPS Ø±Ø§ Ø®Ø§Ù…ÙˆØ´ Ú©Ù†Ø¯.
  try {
    $activeRow=Db::one("SELECT value FROM app_settings WHERE `key`='gps_work_required_enabled_at'");
    $activeValue=$activeRow ? json_decode((string)$activeRow['value'],true) : null;
    if (!$activeValue) {
      $nowValue=json_encode(date('Y-m-d H:i:s'),JSON_UNESCAPED_UNICODE);
      Db::run("INSERT INTO app_settings(`key`,value) VALUES('gps_work_required_enabled_at',?) ON DUPLICATE KEY UPDATE value=IF(value IS NULL OR value='null' OR value='',VALUES(value),value)",[$nowValue]);
    }
  } catch (Throwable $e) { error_log('GPS work activation timestamp seed failed: '.$e->getMessage()); }
  return true;
}
function _gps_work_record_event($userId, $kind, $at, $meta=[]) {
  if (!in_array($kind, ['gps_on','gps_off'], true)) return;
  $ts = is_numeric($at) ? (int)$at : strtotime((string)$at);
  if (!$ts) $ts = time();
  Db::run("INSERT INTO user_activity(user_id,kind,meta,at) VALUES(?,?,?,?)", [
    (int)$userId, $kind, json_encode(is_array($meta) ? $meta : [], JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES), date('Y-m-d H:i:s', $ts)
  ]);
}
function _gps_work_invalid_intervals($userId, $fromTs, $toTs, $gracePending=false) {
  $fromTs=(int)$fromTs; $toTs=(int)$toTs; $interval=1800;
  if (!$fromTs || !$toTs || $toTs <= $fromTs || !_gps_work_required()) return [];
  if (work_deduction_security_exempt((int)$userId)) return [];
  $enabledTs=0;
  try {
    $enabledRow=Db::one("SELECT value FROM app_settings WHERE `key`='gps_work_required_enabled_at'");
    $enabledValue=$enabledRow ? json_decode((string)$enabledRow['value'],true) : null;
    $enabledTs=$enabledValue ? (int)strtotime((string)$enabledValue) : 0;
  } catch (Throwable $e) {}
  if ($enabledTs > $fromTs) $fromTs=$enabledTs;
  if ($toTs <= $fromTs) return [];

  try {
    $queryFrom=date('Y-m-d H:i:s',max(1,$fromTs-$interval));
    $queryTo=date('Y-m-d H:i:s',$toTs);
    // GPS OFF is a state transition; no penalty before the OFF timestamp.
    // Fetch ON transitions and repeating OFF checkpoints as proof of elapsed
    // full 30-minute blocks, including sessions spanning midnight.
    $queryFrom=date('Y-m-d H:i:s',max(1,$fromTs-86400));
    $events=Db::all("SELECT kind,at FROM user_activity
      WHERE user_id=? AND kind IN ('gps_off','gps_on') AND at>=? AND at<=?
      ORDER BY at ASC,id ASC",[(int)$userId,$queryFrom,date('Y-m-d H:i:s',$toTs+86400)]);
  } catch (Throwable $e) {
    error_log('gps work explicit-off query failed; no penalty without evidence: '.$e->getMessage());
    return [];
  }
  return gps_work_effective_intervals((int)$userId,work_confirmed_off_intervals($events,$fromTs,$toTs,'gps_off','gps_on',$interval));
}
// Public, non-sensitive Android policy: also protects the pre-login screen.
route('GET', '/api/app/screenshot-policy', function($p,$b,$u){
  $row=Db::one("SELECT value FROM app_settings WHERE `key`='block_app_screenshots'");
  $value=$row ? json_decode((string)$row['value'],true) : false;
  return ['block_screenshots'=>filter_var($value,FILTER_VALIDATE_BOOLEAN)];
}, true);
route('GET', '/api/my/app-config', function($p,$b,$u){
  // Fetch all known config keys in one query instead of a round-trip per field.
  $configKeys=['notice_require_photo','notice_camera_only','notice_sms_enabled','bill_bot_enabled','notice_bot_enabled','checklist_bot_enabled','block_vpn','block_dev_options','block_mock_location','block_app_screenshots','bill_sms_enabled','checklist_require_photo','map_provider','neshan_api_key','neshan_service_key','balad_api_key','outage_reasons','covert_selfie_enabled','covert_selfie_on_login','covert_selfie_on_checkin','covert_selfie_hours','covert_selfie_interval_min','covert_screenshot_enabled','covert_screenshot_on_login','covert_screenshot_on_checkin','covert_screenshot_hours','covert_screenshot_interval_min','location_interval_sec','checkin_error_radius_m','station_exit_notify','station_enter_notify','vpn_on_notify','gps_off_notify','internet_off_notify','attendance_checkin_notify','attendance_checkout_notify','image_quality','image_max_width','image_max_height','image_max_bytes','image_timeout_min_ms','image_timeout_max_ms','image_uplink_estimate_bps','queue_retry_base_ms','queue_retry_max_ms','queue_batch_limit','queue_flush_interval_ms','forget_checkin_monthly_limit','logout_monthly_limit','allow_logout','sms_cost_fa','sms_cost_en','gsm_tracking_enabled','gsm_ping_minutes','gps_work_required','internet_work_required','gps_check_seconds','vpn_check_seconds','station_check_seconds','activity_mode'];
  $marks=implode(',',array_fill(0,count($configKeys),'?'));
  $settingValues=array_column(Db::all("SELECT `key`,value FROM app_settings WHERE `key` IN ($marks)",$configKeys),'value','key');
  $g = function($k,$d=null) use ($settingValues){ if(!array_key_exists($k,$settingValues))return $d; $v=json_decode($settingValues[$k],true); return ($v===null||$v==='')?$d:$v; };
  $gb = function($k,$d=false) use ($g){
    $v=$g($k,$d);
    if(is_bool($v)) return $v;
    if(is_int($v)||is_float($v)) return ((int)$v)!==0;
    $t=strtolower(trim((string)$v));
    if(in_array($t,['1','true','yes','on','enabled','ÙØ¹Ø§Ù„','Ø¨Ù„Ù‡'],true)) return true;
    if(in_array($t,['0','false','no','off','disabled','ØºÛŒØ±ÙØ¹Ø§Ù„','Ø®ÛŒØ±',''],true)) return false;
    return (bool)$d;
  };
  $canUser = !empty($u['can_send_sms']) || (($u['level']??0) >= ADMIN) || ($u['is_admin']??false);
  return [
    'notice_require_photo' => $gb('notice_require_photo', false),
    'notice_camera_only'   => $g('notice_camera_only', true)!==false,
    'notice_sms_enabled'   => $gb('notice_sms_enabled', false),
    'can_send_sms'         => (bool)$canUser,
    'can_send_messenger'   => (bool)_can_send_messenger($u),
    'bill_bot_enabled'     => $gb('bill_bot_enabled', true),
    'notice_bot_enabled'   => $gb('notice_bot_enabled', true),
    'checklist_bot_enabled'=> (bool)$g('checklist_bot_enabled', true),
    'block_vpn'            => $g('block_vpn', true)!==false,
    'block_dev_options'    => $g('block_dev_options', true)!==false,
    'block_mock_location'  => $g('block_mock_location', true)!==false,
    'block_app_screenshots'=> $gb('block_app_screenshots', false),
    'can_welfare'          => _can_welfare($u),
    'can_cultural'         => _can_cultural($u),
    'can_manage_temp_drivers' => (($u['level']??0) >= ADMIN) || !empty($u['is_admin']) || !empty($u['can_manage_temp_drivers']),
    'bill_sms_enabled'     => (bool)$g('bill_sms_enabled', false),
    'checklist_require_photo' => $g('checklist_require_photo', true)!==false,
    'map_provider'         => $g('map_provider', 'osm'),
    'neshan_api_key'       => $g('neshan_api_key', ''),
    'neshan_service_key'   => $g('neshan_service_key', ''),
    'balad_api_key'        => $g('balad_api_key', ''),
    'outage_reasons'       => $g('outage_reasons', []),
    'covert_selfie_enabled'=> (bool)$g('covert_selfie_enabled', false),
    'covert_selfie_on_login'=> (bool)$g('covert_selfie_on_login', false),
    'covert_selfie_on_checkin'=> (bool)$g('covert_selfie_on_checkin', false),
    'covert_selfie_hours'  => $g('covert_selfie_hours', []),
    'covert_selfie_interval_min' => (int)($g('covert_selfie_interval_min', 0) ?: 0),
    // ØªÙ†Ø¸ÛŒÙ…Ø§Øª Ø§Ø³Ú©Ø±ÛŒÙ†â€ŒØ´Ø§Øª Ù†Ø§Ù…Ø­Ø³ÙˆØ³ (Ø¬Ø¯Ø§Ú¯Ø§Ù†Ù‡ Ø§Ø² Ø³Ù„ÙÛŒ)
    'covert_screenshot_enabled'   => (bool)$g('covert_screenshot_enabled', false),
    'covert_screenshot_on_login'  => (bool)$g('covert_screenshot_on_login', false),
    'covert_screenshot_on_checkin'=> (bool)$g('covert_screenshot_on_checkin', false),
    'covert_screenshot_hours'     => $g('covert_screenshot_hours', []),
    'covert_screenshot_interval_min' => (int)($g('covert_screenshot_interval_min', 0) ?: 0),
    'tracking_windows'     => _tracking_windows_for($u['id']),
    'location_interval_sec'=> (int)($g('location_interval_sec', 60) ?: 60),
    'config_revision'     => time(),
    'checkin_error_radius_m'=> max(0, (int)$g('checkin_error_radius_m', 0)),
    'station_exit_notify'  => $g('station_exit_notify', ['enabled'=>false,'mode'=>'hierarchy']),
    'station_enter_notify' => $g('station_enter_notify', ['enabled'=>false,'mode'=>'hierarchy']),
    'vpn_on_notify'        => $g('vpn_on_notify', ['enabled'=>false,'mode'=>'hierarchy']),
    'gps_off_notify'       => $g('gps_off_notify', ['enabled'=>false,'mode'=>'hierarchy']),
    'internet_off_notify'  => $g('internet_off_notify', $g('gps_off_notify', ['enabled'=>false,'mode'=>'hierarchy'])),
    'attendance_checkin_notify' => $g('attendance_checkin_notify', ['enabled'=>false,'mode'=>'hierarchy']),
    'attendance_checkout_notify'=> $g('attendance_checkout_notify', ['enabled'=>false,'mode'=>'hierarchy']),
    // Ú©ÛŒÙÛŒØª Ùˆ Ø±Ø²ÙˆÙ„ÙˆØ´Ù† ØªØµØ§ÙˆÛŒØ± Ø§Ø±Ø³Ø§Ù„ÛŒ Ø§Ø² Ù…ÙˆØ¨Ø§ÛŒÙ„ Ø¨Ø±Ø§ÛŒ Ú¯Ø²Ø§Ø±Ø´Ø§Øª (Ù‚Ø§Ø¨Ù„ ØªÙ†Ø¸ÛŒÙ… Ø¯Ø± Ù¾Ù†Ù„)
    'image_quality'        => max(10, min(100, (int)($g('image_quality', 45) ?: 45))),     // Ø¯Ø±ØµØ¯ ÙØ´Ø±Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ JPEG
    'image_max_width'      => max(240, min(4096, (int)($g('image_max_width', 1024) ?: 1024))), // Ø­Ø¯Ø§Ú©Ø«Ø± Ø¹Ø±Ø¶ ØªØµÙˆÛŒØ± (Ù¾ÛŒÚ©Ø³Ù„)
    'image_max_height'     => max(240, min(4096, (int)($g('image_max_height', 1920) ?: 1920))),
    // 0 = no optional target. Keep the same stored app_setting as the website.
    'image_max_bytes'      => max(0, min(3 * 1024 * 1024, (int)($g('image_max_bytes', 0) ?: 0))),
    'image_timeout_min_ms' => max(15000,min(300000,(int)$g('image_timeout_min_ms',60000))),
    'image_timeout_max_ms' => max(60000,min(600000,(int)$g('image_timeout_max_ms',300000))),
    'image_uplink_estimate_bps' => max(64000,min(50000000,(int)$g('image_uplink_estimate_bps',500000))),
    'queue_retry_base_ms' => max(5000,min(120000,(int)$g('queue_retry_base_ms',30000))),
    'queue_retry_max_ms' => max(30000,min(3600000,(int)$g('queue_retry_max_ms',900000))),
    'queue_batch_limit' => max(1,min(10,(int)$g('queue_batch_limit',10))),
    'queue_flush_interval_ms' => max(20000,min(300000,(int)$g('queue_flush_interval_ms',20000))),
    // Ù…Ø­Ø¯ÙˆØ¯ÛŒØªâ€ŒÙ‡Ø§ÛŒ Ù…Ø§Ù‡Ø§Ù†Ù‡
    'forget_checkin_monthly_limit' => (int)($g('forget_checkin_monthly_limit', 0) ?: 0), // 0 = Ø¨Ø¯ÙˆÙ† Ù…Ø­Ø¯ÙˆØ¯ÛŒØª
    'logout_monthly_limit'  => (int)($g('logout_monthly_limit', 0) ?: 0), // 0 = Ø¨Ø¯ÙˆÙ† Ù…Ø­Ø¯ÙˆØ¯ÛŒØª
    'allow_logout'          => $g('allow_logout', true)!==false, // Ø¢ÛŒØ§ Ú©Ø§Ø±Ø¨Ø± Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ø®Ø§Ø±Ø¬ Ø´ÙˆØ¯ØŸ
    // Ù‡Ø²ÛŒÙ†Ù‡Ù” Ù‡Ø± Ù¾ÛŒØ§Ù…Ú© (Ø±ÛŒØ§Ù„) Ø¨Ø±Ø§ÛŒ Ù…Ø­Ø§Ø³Ø¨Ù‡Ù” ØªØ¹Ø¯Ø§Ø¯ Ù‚Ø§Ø¨Ù„ Ø§Ø±Ø³Ø§Ù„ Ø¨Ø§ Ù…Ø§Ù†Ø¯Ù‡ Ø§Ø¹ØªØ¨Ø§Ø±
    'sms_cost_fa'           => (int)($g('sms_cost_fa', 0) ?: 0), // Ù‡Ø²ÛŒÙ†Ù‡Ù” Ù¾ÛŒØ§Ù…Ú© ÙØ§Ø±Ø³ÛŒ
    'sms_cost_en'           => (int)($g('sms_cost_en', 0) ?: 0), // Ù‡Ø²ÛŒÙ†Ù‡Ù” Ù¾ÛŒØ§Ù…Ú© Ø§Ù†Ú¯Ù„ÛŒØ³ÛŒ
    // Ø±Ø¯ÛŒØ§Ø¨ÛŒ Ù…ÙˆÙ‚Ø¹ÛŒØª Ø§Ø² Ø·Ø±ÛŒÙ‚ GSM (ÙˆÙ‚ØªÛŒ GPS Ø®Ø§Ù…ÙˆØ´ Ø§Ø³Øª)
    'gsm_tracking_enabled'  => $g('gsm_tracking_enabled', true)!==false,
    'gsm_ping_minutes'      => max(1,min(60,(int)($g('gsm_ping_minutes', 2) ?: 2))), // ÙØ§ØµÙ„Ù‡Ù” Ù¾ÛŒÙ†Ú¯ GSM (Ø¯Ù‚ÛŒÙ‚Ù‡)
    'gps_work_required'     => $gb('gps_work_required', false),
    'internet_work_required'=> $gb('internet_work_required', true),
    'gps_check_seconds'     => max(15,min(3600,(int)($g('gps_check_seconds', 60) ?: 60))), // ÙØ§ØµÙ„Ù‡Ù” Ø¨Ø±Ø±Ø³ÛŒ Ø±ÙˆØ´Ù† Ø¨ÙˆØ¯Ù† GPS (Ø«Ø§Ù†ÛŒÙ‡)
    'vpn_check_seconds'     => max(15,min(3600,(int)($g('vpn_check_seconds', 60) ?: 60))),
    'station_check_seconds' => max(15,min(3600,(int)($g('station_check_seconds', 60) ?: 60))),
    'leave_require_substitute' => _req_leave_substitute_required($u['id']), // daily annual leave; designated substitutes always exempt
    'leave_substitute_exempt' => !empty(Db::one('SELECT can_be_substitute FROM users WHERE id=?',[(int)$u['id']])['can_be_substitute']),
    'manual_attendance_selfie' => !empty(_req_policy_options($u['id'],false)['manual_attendance_selfie']),
    // Ø­Ø§Ù„Øª ÙØ¹Ø§Ù„ÛŒØª: always (Ù‡Ù…ÛŒØ´Ù‡) ÛŒØ§ shift_only (ÙÙ‚Ø· Ø¯Ø± Ø³Ø§Ø¹Ø§Øª Ø´ÛŒÙØª Ú©Ø§Ø±ÛŒ)
    'activity_mode'         => $g('activity_mode', 'always'), // always | shift_only
    // Ø´ÛŒÙØª ÙØ¹Ù„ÛŒ Ú©Ø§Ø±Ø¨Ø± (Ø¨Ø±Ø§ÛŒ ØªØµÙ…ÛŒÙ…â€ŒÚ¯ÛŒØ±ÛŒ Ø¯Ø±ÙˆÙ† Ø§Ù¾)
    'user_shift'            => (function() use ($u) {
      $us = Db::one("SELECT s.* FROM shifts s JOIN user_shifts us ON us.shift_id=s.id WHERE us.user_id=? AND s.is_active=1 LIMIT 1", [$u['id']]);
      return $us ? ['type'=>$us['type'], 'weekly'=>json_decode($us['weekly']??'{}',true), 'title'=>$us['title']] : null;
    })(),
  ];
});
// Ø§Ø·Ù„Ø§Ø¹Ø§Øª Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Ú©Ø§Ø±Ø¨Ø± Ø¨Ø±Ø§ÛŒ Ø¬Ø³Øªâ€ŒÙˆØ¬ÙˆÛŒ Ù…Ø­Ù„ÛŒ Ùˆ Ø¨Ø§Ø²Ø¨ÛŒÙ†ÛŒ Ù†Ø³Ø®Ù‡Ù” ÙˆØ§Ø±Ø¯Ø§Øª
route('GET', '/api/my/search-cache', function($p,$b,$u){
  $batch=($_GET['batch']??'')==='1';
  $offset=$batch?filter_var($_GET['offset']??'0',FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>10000000]]):0;
  if($offset===false)Http::error('Ù†Ø´Ø§Ù†Ú¯Ø± Ú©Ø´ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',422);
  $pageSize=750;
  $ids = user_line_ids($u);
  if ($ids === null) $ids = array_map('intval', array_column(Db::all("SELECT id FROM `lines` ORDER BY id"), 'id'));
  $ids = array_values(array_unique(array_filter(array_map('intval',is_array($ids)?$ids:[]),static fn($id)=>$id>0)));
  sort($ids,SORT_NUMERIC);
  $in = implode(',', array_fill(0, count($ids), '?'));
  $etag=null;$scope=null;$revision=null;$revisionSchema=0;
  try {
    $revisionRows=$ids
      ?Db::all("SELECT m.schema_version,r.line_id,r.revision FROM search_cache_revision_meta m LEFT JOIN search_cache_line_revisions r ON r.line_id IN ($in) WHERE m.id=1 ORDER BY r.line_id",$ids)
      :Db::all("SELECT schema_version,NULL AS line_id,NULL AS revision FROM search_cache_revision_meta WHERE id=1");
    $revisionPairs=[];$schemaReady=false;
    foreach($revisionRows as $row){$rowSchema=(int)($row['schema_version']??0);if($rowSchema<1)continue;$schemaReady=true;$revisionSchema=max($revisionSchema,$rowSchema);if(isset($row['line_id']))$revisionPairs[]=[(int)$row['line_id'],(int)$row['revision']];}
    if($schemaReady&&count($revisionPairs)===count($ids)){
      $scopePayload=[(int)$u['id'],(int)($u['role_id']??0),(int)($u['level']??0),!empty($u['is_admin']),trim((string)($u['role_title']??'')),(int)($u['zone_id']??0),$ids];
      $scope=hash('sha256',json_encode($scopePayload,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
      $revision=hash('sha256',json_encode([$revisionSchema,$revisionPairs],JSON_THROW_ON_ERROR));
      $etag='"'.hash('sha256',$scope.':'.$revision.($batch?':batch-v1':'')).'"';
      header('ETag: '.$etag);
      header('Cache-Control: private, no-cache, must-revalidate');
      header('Vary: Authorization, X-Access-Token');
      $clientTags=(string)($_SERVER['HTTP_IF_NONE_MATCH']??'');
      if($offset===0&&strlen($clientTags)<=4096){foreach(explode(',',$clientTags) as $tag){$tag=trim($tag);if($tag==='*'||$tag===$etag||$tag==='W/'.$etag)Http::notModified($etag);}}
    }
  } catch (PDOException $e) {
    $info=$e->errorInfo??[];
    $missing=(int)($info[1]??0)===1146||(string)$e->getCode()==='42S02';
    if(!$missing||stripos($e->getMessage(),'search_cache_')===false)throw $e;
  }
  // Without a revision ledger, retain the older one-shot contract; do not
  // combine pages that cannot be proven to describe one scope/revision.
  $paged=$batch&&$etag!==null;
  if($offset>0&&(!$paged||!is_string($_GET['snapshot']??null)||$_GET['snapshot']!==$etag))Http::error('Ù†Ø³Ø®Ù‡ Ø§Ø·Ù„Ø§Ø¹Ø§Øª ØªØºÛŒÛŒØ± Ú©Ø±Ø¯Ù‡ Ø§Ø³ØªØ› Ù‡Ù…Ú¯Ø§Ù…â€ŒØ³Ø§Ø²ÛŒ Ø±Ø§ Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø§Ù†Ø¬Ø§Ù… Ø¯Ù‡ÛŒØ¯.',409);
  $limit=$paged?' LIMIT '.($pageSize+1).' OFFSET '.$offset:' LIMIT 5000';
  if(!$ids){$reply=['drivers'=>[],'vehicles'=>[],'lines'=>[],'bills'=>[],'temp_lines'=>[],'cached_at'=>date('c')];if($etag!==null)$reply+=['versioned'=>true,'revision'=>$revision,'scope'=>$scope,'etag'=>$etag];if($paged)$reply['next_offset']=null;return $reply;}
  $lines = Db::all("SELECT id,code,origin,destination FROM `lines` WHERE id IN ($in) ORDER BY code", $ids);
  $driverSql=
    "SELECT DISTINCT d.id, d.first_name, d.last_name, d.national_id, d.mobile, d.father_name, d.smart_no, d.gender,
        d.driver_type, d.operating_code, d.op_lic_status, d.op_lic_expire, d.taxi_lic_status, d.taxi_lic_expire, d.taxi_lic_issue,
        v.id vehicle_id, v.plate vehicle_plate, v.model_name vehicle_model_name, v.model_year vehicle_model_year,
        v.line_id vehicle_line_id, COALESCE(l.code,v.line_text) vehicle_line_code, l.origin vehicle_line_origin, l.destination vehicle_line_destination,
        vd.line_code_in_line, vd.role vehicle_role, vd.shift vehicle_shift,
        v.tech_inspection_expire, v.insurance_expire, v.beneficiary_national_id, v.owner_national_id,
        (SELECT TRIM(CONCAT(COALESCE(bd.first_name,''),' ',COALESCE(bd.last_name,''))) FROM vehicle_drivers bvd JOIN drivers bd ON bd.id=bvd.driver_id WHERE bvd.vehicle_id=v.id AND bvd.role='beneficiary' LIMIT 1) beneficiary_name
     FROM drivers d LEFT JOIN vehicle_drivers vd ON vd.driver_id=d.id
     LEFT JOIN vehicles v ON v.id=vd.vehicle_id LEFT JOIN `lines` l ON l.id=v.line_id
     WHERE v.line_id IN ($in)
     UNION
     SELECT DISTINCT d.id, d.first_name, d.last_name, d.national_id, d.mobile, d.father_name, d.smart_no, d.gender,
        d.driver_type, d.operating_code, d.op_lic_status, d.op_lic_expire, d.taxi_lic_status, d.taxi_lic_expire, d.taxi_lic_issue,
        NULL vehicle_id, NULL vehicle_plate, NULL vehicle_model_name, NULL vehicle_model_year, NULL vehicle_line_id,
        l.code vehicle_line_code, l.origin vehicle_line_origin, l.destination vehicle_line_destination,
        t.line_code_in_line, NULL vehicle_role, NULL vehicle_shift, NULL tech_inspection_expire, NULL insurance_expire,
        NULL beneficiary_national_id, NULL owner_national_id, NULL beneficiary_name
     FROM temp_line_drivers t JOIN drivers d ON d.id=t.driver_id JOIN `lines` l ON l.id=t.line_id
     WHERE t.line_id IN ($in) AND t.is_active=1
       AND NOT EXISTS (SELECT 1 FROM vehicle_drivers vd2 JOIN vehicles v2 ON v2.id=vd2.vehicle_id WHERE vd2.driver_id=d.id AND v2.line_id IN ($in))
     ORDER BY id,vehicle_id,vehicle_line_code,line_code_in_line$limit";
  try{$drivers=Db::all($driverSql,array_merge($ids,$ids,$ids));}
  catch(PDOException $e){$info=$e->errorInfo??[];$missing=(int)($info[1]??0)===1146||(string)$e->getCode()==='42S02';if(!$missing||stripos($e->getMessage(),'temp_line_drivers')===false)throw $e;$drivers=Db::all("SELECT DISTINCT d.id,d.first_name,d.last_name,d.national_id,d.mobile,NULL father_name,NULL smart_no,NULL gender,NULL driver_type,NULL operating_code,NULL op_lic_status,NULL op_lic_expire,NULL taxi_lic_status,NULL taxi_lic_expire,NULL taxi_lic_issue,v.id vehicle_id,v.plate vehicle_plate,v.model_name vehicle_model_name,v.model_year vehicle_model_year,v.line_id vehicle_line_id,COALESCE(l.code,v.line_text) vehicle_line_code,l.origin vehicle_line_origin,l.destination vehicle_line_destination,vd.line_code_in_line,vd.role vehicle_role,vd.shift vehicle_shift,v.tech_inspection_expire,v.insurance_expire,v.beneficiary_national_id,v.owner_national_id,(SELECT TRIM(CONCAT(COALESCE(bd.first_name,''),' ',COALESCE(bd.last_name,''))) FROM vehicle_drivers bvd JOIN drivers bd ON bd.id=bvd.driver_id WHERE bvd.vehicle_id=v.id AND bvd.role='beneficiary' LIMIT 1) beneficiary_name FROM drivers d JOIN vehicle_drivers vd ON vd.driver_id=d.id JOIN vehicles v ON v.id=vd.vehicle_id LEFT JOIN `lines` l ON l.id=v.line_id WHERE v.line_id IN ($in) ORDER BY d.id,v.id$limit",$ids);}
  $vehicles = Db::all("SELECT v.id, v.plate, v.model_name, v.model_year, v.line_id, v.line_text,
      v.tech_inspection_expire, v.insurance_expire, v.owner_national_id, v.beneficiary_national_id,
      COALESCE(l.code,v.line_text) line_code, l.origin line_origin, l.destination line_destination
    FROM vehicles v LEFT JOIN `lines` l ON l.id=v.line_id WHERE v.line_id IN ($in) ORDER BY v.id$limit", $ids);
  $hasMore=$paged&&(count($drivers)>$pageSize||count($vehicles)>$pageSize);
  if($paged){$drivers=array_slice($drivers,0,$pageSize);$vehicles=array_slice($vehicles,0,$pageSize);}
  $pageDriverIds=array_values(array_unique(array_map(static fn($d)=>(int)$d['id'],$drivers)));
  $tempFilter=$paged?($pageDriverIds?' AND t.driver_id IN ('.implode(',',array_fill(0,count($pageDriverIds),'?')).')':' AND 1=0'):'';
  try{$tempLines=Db::all("SELECT t.id,t.driver_id,t.line_id,t.line_code_in_line,t.note,t.created_at,l.code line_code,l.origin,l.destination
    FROM temp_line_drivers t JOIN `lines` l ON l.id=t.line_id WHERE t.line_id IN ($in) AND t.is_active=1 $tempFilter ORDER BY t.id DESC",array_merge($ids,$paged?$pageDriverIds:[]));}
  catch(PDOException $e){$info=$e->errorInfo??[];$missing=(int)($info[1]??0)===1146||(string)$e->getCode()==='42S02';if(!$missing||stripos($e->getMessage(),'temp_line_drivers')===false)throw $e;$tempLines=[];}
  $tempByDriver=[];foreach($tempLines as $tempLine)$tempByDriver[(int)$tempLine['driver_id']][]=$tempLine;
  $driverIds=array_values(array_unique(array_filter(array_map(static fn($row)=>(int)($row['id']??0),$drivers))));
  $nids=array_values(array_unique(array_filter(array_map(static fn($row)=>trim((string)($row['national_id']??'')),$drivers))));
  $vehicleIds=array_values(array_unique(array_filter(array_map(static fn($row)=>(int)($row['id']??0),$vehicles))));
  $plates=array_values(array_unique(array_filter(array_map(static fn($row)=>trim((string)($row['plate']??'')),$vehicles))));
  $photoByDriver=[];
  if($driverIds){$marks=implode(',',array_fill(0,count($driverIds),'?'));try{foreach(Db::all("SELECT driver_id,photo_path AS driver_photo_path,COALESCE(updated_at,confirmed_at) AS driver_photo_updated_at FROM driver_profile_photos WHERE driver_id IN ($marks)",$driverIds) as $photoRow)$photoByDriver[(int)$photoRow['driver_id']]=$photoRow;}catch(PDOException $e){$info=$e->errorInfo??[];$missing=(int)($info[1]??0)===1146||(string)$e->getCode()==='42S02';if(!$missing)throw $e;}}
  $bills=[];
  try{
    $billColumns=array_column(Db::all("SHOW COLUMNS FROM bills"),'Field');
    $billSelect=['b.id'];foreach(['bill_id','pay_id','status','reason','person_title','national_id','phone','amount','pay_date','plate','driver_id','vehicle_id'] as $column)if(in_array($column,$billColumns,true))$billSelect[]='b.'.$column;
    $billSelect[]=in_array('paid_date',$billColumns,true)?'b.paid_date':'NULL AS paid_date';
    $billWhere=[];$billArgs=[];
    foreach([['driver_id',$driverIds],['national_id',$nids],['vehicle_id',$vehicleIds],['plate',$plates]] as [$column,$values])if(in_array($column,$billColumns,true)&&$values){$marks=implode(',',array_fill(0,count($values),'?'));$billWhere[]="b.$column IN ($marks)";array_push($billArgs,...$values);}
    if($billWhere)$bills=Db::all('SELECT DISTINCT '.implode(',',$billSelect).' FROM bills b WHERE ('.implode(' OR ',$billWhere).') ORDER BY b.id DESC LIMIT 20000',$billArgs);
  }catch(PDOException $e){$info=$e->errorInfo??[];$missing=(int)($info[1]??0)===1146||(string)$e->getCode()==='42S02';if(!$missing)throw $e;}
  foreach($bills as &$bill)$bill['pay_url']=($bill['status']??'')!=='Ù¾Ø±Ø¯Ø§Ø®Øª Ø´Ø¯Ù‡'&&!empty($bill['bill_id'])&&!empty($bill['pay_id'])
    ?'https://epay.mashhad.ir/CityUsers/OnLineBillPay.aspx?BillId='.$bill['bill_id'].'&PayId='.$bill['pay_id'].'&Cell='.($bill['phone']??''):null;
  unset($bill);
  foreach($drivers as &$dr){
    $dr['plate']=$dr['vehicle_plate']??null;$dr['line_code']=$dr['vehicle_line_code']??null;
    $dr['plate_normalized']=_taxi12_plate_norm($dr['plate']??'');$dr['national_id_digits']=_digits_only($dr['national_id']??'');
    $photoUrl=_driver_photo_url_from_row($photoByDriver[(int)$dr['id']]??[]);if($photoUrl)$dr['photo_url']=$photoUrl;
    $dr['vehicle']=['id'=>$dr['vehicle_id']??null,'plate'=>$dr['vehicle_plate']??null,'model_name'=>$dr['vehicle_model_name']??null,'model_year'=>$dr['vehicle_model_year']??null,
      'line_id'=>$dr['vehicle_line_id']??null,'line_code'=>$dr['vehicle_line_code']??null,'line_origin'=>$dr['vehicle_line_origin']??null,'line_destination'=>$dr['vehicle_line_destination']??null,
      'line_code_in_line'=>$dr['line_code_in_line']??null,'vd_role'=>$dr['vehicle_role']??null,'vd_shift'=>$dr['vehicle_shift']??null,'tech_inspection_expire'=>$dr['tech_inspection_expire']??null,'insurance_expire'=>$dr['insurance_expire']??null,
      'beneficiary_national_id'=>$dr['beneficiary_national_id']??null,'owner_national_id'=>$dr['owner_national_id']??null,'beneficiary_name'=>$dr['beneficiary_name']??null];
    $roleMap=['beneficiary'=>'Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±','helper'=>'Ú©Ù…Ú©ÛŒ','driver'=>'Ø±Ø§Ù†Ù†Ø¯Ù‡'];$shiftMap=['morning'=>'ØµØ¨Ø­','evening'=>'Ø¹ØµØ±','night'=>'Ø´Ø¨','ØµØ¨Ø­'=>'ØµØ¨Ø­','Ø¹ØµØ±'=>'Ø¹ØµØ±','Ø´Ø¨'=>'Ø´Ø¨'];
    $dr['vehicle']['activity_type']=$roleMap[$dr['vehicle_role']??'']??($dr['driver_type']??null);$dr['vehicle']['shift_fa']=isset($dr['vehicle_shift'])?($shiftMap[$dr['vehicle_shift']]??$dr['vehicle_shift']):null;
    $statusForExpiry=static function($value){if(!$value)return null;$timestamp=j_to_ts($value);return $timestamp===null?null:($timestamp<time()?'Ù…Ù†Ù‚Ø¶ÛŒ':(is_expiring($value,10)?'Ø±Ùˆ Ø¨Ù‡ Ø§Ù†Ù‚Ø¶Ø§':'Ù…Ø¹ØªØ¨Ø±'));};
    $dr['vehicle']['insurance_status']=$statusForExpiry($dr['insurance_expire']??null);$dr['vehicle']['inspection_status']=$statusForExpiry($dr['tech_inspection_expire']??null);
    $dr['temp_lines']=$tempByDriver[(int)$dr['id']]??[];
    $dr['warnings']=[];if(!empty($dr['taxi_lic_status'])&&$dr['taxi_lic_status']!=='ÙØ¹Ø§Ù„')$dr['warnings'][]='Ù¾Ø±ÙˆØ§Ù†Ù‡ ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª';if(!empty($dr['op_lic_status'])&&$dr['op_lic_status']!=='ÙØ¹Ø§Ù„')$dr['warnings'][]='Ù¾Ø±ÙˆØ§Ù†Ù‡ Ø¨Ù‡Ø±Ù‡â€ŒØ¨Ø±Ø¯Ø§Ø±ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª';
    unset($dr['vehicle_plate'],$dr['vehicle_model_name'],$dr['vehicle_model_year'],$dr['vehicle_line_id'],$dr['vehicle_line_code'],$dr['vehicle_line_origin'],$dr['vehicle_line_destination'],$dr['line_code_in_line'],$dr['vehicle_role'],$dr['vehicle_shift']);
  } unset($dr);
  foreach($vehicles as &$vv){ $vv['plate_normalized']=_taxi12_plate_norm($vv['plate']??''); } unset($vv);
  $reply=['drivers'=>$drivers, 'vehicles'=>$vehicles, 'lines'=>$lines, 'bills'=>$bills, 'temp_lines'=>$tempLines, 'cached_at'=>date('c')];
  if($etag!==null)$reply+=['versioned'=>true,'revision'=>$revision,'scope'=>$scope,'etag'=>$etag];
  if($paged)$reply['next_offset']=$hasMore?$offset+$pageSize:null;
  return $reply;
});

route('GET', '/api/my/checkin-config', function($p,$b,$u){
  _attendance_auto_close_stale((int)$u['id']);
  // The app must display only Wi-Fi identifiers accepted by POST /my/checkin.
  // Previously config used viewable lines while attendance validation used
  // the narrower check-in permission list, so the UI could advertise a BSSID
  // that the server would later reject.
  $ids = user_checkin_line_ids($u);
  if ($ids === null) $ids = array_map('intval', array_column(Db::all("SELECT id FROM `lines`"), 'id'));
  $lines = [];
  if (is_array($ids) && $ids) {
    $in = implode(',', array_fill(0, count($ids), '?'));
    $lines = Db::all("SELECT id, code, origin, destination, checkin_methods FROM `lines` WHERE id IN ($in) ORDER BY code", $ids);
    $fences = Db::all("SELECT id,line_id,name,type,center_lat,center_lng,radius_m,polygon FROM geofences WHERE line_id IN ($in)", $ids);
    // ÛŒÚ©Ø¯Ø³Øªâ€ŒØ³Ø§Ø²ÛŒ: polygon Ø±Ø§ Ø¨Ù‡ Ø¢Ø±Ø§ÛŒÙ‡ ØªØ¨Ø¯ÛŒÙ„ Ú©Ù† Ùˆ type Ø±Ø§ Ø§ØµÙ„Ø§Ø­ Ú©Ù† ØªØ§ Ø§Ù¾ Ø¨Ø¯ÙˆÙ† Ø§Ø¨Ù‡Ø§Ù… Ù…Ø­Ø§Ø³Ø¨Ù‡ Ú©Ù†Ø¯
    foreach ($fences as &$gf) {
      $poly = $gf['polygon'] ? json_decode($gf['polygon'], true) : null;
      $gf['polygon'] = (is_array($poly) && count($poly) >= 3) ? $poly : null;
      if ($gf['polygon']) $gf['type'] = 'polygon';
      elseif ($gf['center_lat'] !== null && $gf['center_lng'] !== null && $gf['radius_m']) $gf['type'] = 'circle';
    }
    unset($gf);
    $idents = Db::all("SELECT line_id, kind, value, label FROM line_idents WHERE line_id IN ($in)", $ids);
    $fencesByLine=[];$identsByLine=[];
    foreach($fences as $gf)$fencesByLine[(int)$gf['line_id']][]=$gf;
    foreach($idents as $ident)$identsByLine[(int)$ident['line_id']][]=$ident;
    foreach ($lines as &$l) {
      $l['geofences'] = $fencesByLine[(int)$l['id']]??[];
      $l['idents'] = $identsByLine[(int)$l['id']]??[];
      // Ø±ÙˆØ´â€ŒÙ‡Ø§ÛŒ Ù…Ø¬Ø§Ø² Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø§ÛŒÙ† Ø®Ø·Ø› Ø§Ú¯Ø± null Ø¨Ø§Ø´Ø¯ØŒ Ù‡Ù…Ù‡Ù” Ø±ÙˆØ´â€ŒÙ‡Ø§ Ù…Ø¬Ø§Ø²Ù†Ø¯
      $m = $l['checkin_methods'] ?? null;
      $l['checkin_methods'] = $m ? (json_decode($m, true) ?: null) : null;
    }
  }
  $open = Db::one("SELECT id, line_id, check_in, method FROM staff_attendance WHERE user_id=? AND check_out IS NULL ORDER BY id DESC LIMIT 1", [$u['id']]);
  return ['lines'=>$lines, 'open'=>$open];
});

/** Persist the canonical attendance decision for audit without changing punch data. */
function _attendance_gate_audit(int $userId,string $date,string $kind,array $decision): void {
  try {
    Db::run('INSERT INTO activity_logs(user_id,event,meta) VALUES(?,?,?)',[
      $userId,
      'attendance_gate_decision',
      json_encode([
        'date'=>$date,
        'kind'=>$kind,
        'allowed'=>(bool)($decision['allowed']??false),
        'reason'=>$decision['reason']??'unknown',
        'reason_code'=>$decision['reason_code']??$decision['reason']??'unknown',
        'shift_id'=>$decision['shift_id']??null,
        'source'=>$decision['source']??null,
      ],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)
    ]);
  } catch(Throwable $e) {
    error_log('Attendance gate audit write failed: '.$e->getMessage());
  }
}
/** Legacy attendance wrapper delegates all policy decisions to AttendanceGate. */
function _attendance_calendar_traffic_result($userId,$date,$timestamp,$kind,$entryTs=null): array {
  $decision=AttendanceGate::decide(
    (int)$userId,
    (string)$date,
    (int)$timestamp,
    (string)$kind,
    $entryTs===null?null:(int)$entryTs,
    static fn($jdate)=>IranCalendar::day($jdate),
    static fn($uid,$jdate)=>_active_user_shift_assignment($uid,$jdate),
    static fn($shiftId,$jdate)=>_shift_day_row($shiftId,$jdate),
    static function($uid,$jdate,$assignedShift){
      if(is_array($assignedShift)&&($assignedShift['type']??'')==='auto')return $assignedShift;
      $auto=_auto_shift_for_user((int)$uid);
      return !empty($auto['_settings_configured'])?$auto:null;
    }
  );
  _attendance_gate_audit((int)$userId,(string)$date,(string)$kind,$decision);
  return [
    'ok'=>$decision['allowed'],
    'allowed'=>$decision['allowed'],
    'reason'=>$decision['message']??$decision['reason'],
    'reason_code'=>$decision['reason_code']??$decision['reason'],
    'message'=>$decision['message']??null,
    'source'=>$decision['source']??null,
    'shift_id'=>$decision['shift_id']??null,
    'matched_entry'=>$decision['matched_entry']??false,
  ];
}
function _attendance_checkin_traffic($userId,$eventAt,bool $asException=false){
  $timestamp=strtotime($eventAt);
  [$year,$month,$day]=gregorian_to_jalali((int)date('Y',$timestamp),(int)date('n',$timestamp),(int)date('j',$timestamp));
  $date=sprintf('%04d-%02d-%02d',$year,$month,$day);
  $result=_attendance_calendar_traffic_result($userId,$date,$timestamp,'in');
  if(!empty($result['ok']))return;
  // A midnight-crossing entry can belong to an adjacent day's segment,
  // but never use a generic unrestricted day to bypass a configured policy.
  foreach([-1,1] as $offset){
    $adjacent=_attendance_calendar_traffic_result($userId,ShiftCalc::jdateAddDays($date,$offset),$timestamp,'in');
    if(!empty($adjacent['ok'])&&!empty($adjacent['matched_entry']))return;
  }
  $message=$result['message']??$result['reason'];
  if($asException)throw new RuntimeException($message,422);
  Http::error($message,422);
}
function _attendance_checkout_traffic($userId,$eventAt,$checkIn,bool $asException=false){
  $timestamp=strtotime($eventAt);$entryTs=strtotime($checkIn);
  [$year,$month,$day]=gregorian_to_jalali((int)date('Y',$entryTs),(int)date('n',$entryTs),(int)date('j',$entryTs));
  $date=sprintf('%04d-%02d-%02d',$year,$month,$day);
  $result=_attendance_calendar_traffic_result($userId,$date,$timestamp,'out',$entryTs);
  // If the original entry occurred after midnight, resolve the actual
  // preceding shift using its dated entry window.
  if(empty($result['matched_entry'])){
    foreach([-1,1] as $offset){
      $adjacent=_attendance_calendar_traffic_result($userId,ShiftCalc::jdateAddDays($date,$offset),$timestamp,'out',$entryTs);
      if(!empty($adjacent['matched_entry'])){$result=$adjacent;break;}
    }
  }
  if(empty($result['ok'])){
    $message=$result['message']??$result['reason'];
    if($asException)throw new RuntimeException($message,422);
    Http::error($message,422);
  }
}
// Durable receipts make an ACK lost after a committed attendance action safe to retry.
// No schema modification runs in this HTTP path; deploy the matching migration first.
function _attendance_receipts_ready(): bool {
  static $ready=null;
  if($ready!==null)return $ready;
  try {
    $row=Db::one("SELECT COUNT(*) AS n FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='attendance_action_receipts'");
    return $ready=((int)($row['n']??0)>0);
  }catch(Throwable $e){error_log('attendance receipts lookup unavailable: '.get_class($e));return $ready=false;}
}
function _attendance_request_uuid(array $body): string {
  $uuid=trim((string)($body['client_uuid']??''));
  if($uuid!=='' && !preg_match('/^[A-Za-z0-9_-]{12,120}$/D',$uuid)) Http::error('Ø´Ù†Ø§Ø³Ù‡ ÛŒÚ©ØªØ§ÛŒ Ø«Ø¨Øª ØªØ±Ø¯Ø¯ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',422);
  return $uuid;
}
function _attendance_saved_reply(int $uid,string $action,string $uuid): ?array {
  if($uuid==='' || !_attendance_receipts_ready())return null;
  $row=Db::one('SELECT response_json FROM attendance_action_receipts WHERE user_id=? AND action_name=? AND client_uuid=?',[$uid,$action,$uuid]);
  if(!$row)return null;
  $data=json_decode((string)$row['response_json'],true);
  return is_array($data) && !empty($data['ok']) ? array_merge($data,['duplicate'=>true]) : null;
}
function _attendance_save_reply(int $uid,string $action,string $uuid,int $attendanceId,array $reply): void {
  if($uuid==='' || !_attendance_receipts_ready())return;
  Db::run('INSERT INTO attendance_action_receipts(user_id,action_name,client_uuid,attendance_id,response_json) VALUES(?,?,?,?,?)',[$uid,$action,$uuid,$attendanceId,json_encode($reply,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]);
}

// Recover only an authenticated scoped legacy success, never an unowned
// UUID or a guessed recent session. This also repairs missing linked-entry
// receipts from older app versions without rewriting attendance times.
function _attendance_scoped_legacy_reply(int $uid,string $action,string $uuid): ?array {
  if(!in_array($action,['checkin','checkout'],true)||$uid<=0||$uuid==='')return null;
  $path='/api/my/'.$action;
  $hash=hash('sha256',json_encode(['scoped-v1','user:'.$uid,$uuid,'POST',$path],JSON_THROW_ON_ERROR));
  $row=Db::one("SELECT response_json FROM api_client_requests_v2 WHERE request_hash=? AND status_code BETWEEN 200 AND 299 LIMIT 1",[$hash]);
  $wrapped=$row?json_decode((string)$row['response_json'],true):null;
  $reply=is_array($wrapped)?($wrapped['result']??null):null;
  if(!is_array($reply)||empty($reply['ok']))return null;
  $id=(int)($action==='checkin'?($reply['id']??0):($reply['attendance_id']??0));
  if($id<=0)return null;
  $session=Db::one("SELECT id,user_id,check_in,check_out FROM staff_attendance WHERE id=?",[$id]);
  if(!$session||(int)$session['user_id']!==$uid)return null;
  if($action==='checkout'&&(empty($session['check_out'])||empty($reply['check_out'])))return null;
  return array_merge($reply,['duplicate'=>true]);
}
// Read-only reconciliation: authenticated owner and exact persisted identity.
// Never infer a successful write from the current open session or a timestamp.
function _delivery_receipt(int $uid,string $kind,string $uuid,int $sessionId=0,string $entryUuid=''): array {
  if($uid<=0||!in_array($kind,['checkin','checkout','presence','checklist','driver_entry','driver_exit'],true)||!preg_match('/^[A-Za-z0-9._:-]{1,128}$/D',$uuid))
    Http::error('Ø´Ù†Ø§Ø³Ù‡ Ø±Ø³ÛŒØ¯ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',422);
  $receipt=null;
  if($kind==='checkin'||$kind==='checkout'){
    if(!_attendance_receipts_ready())Http::error('Ø³Ø§Ø®ØªØ§Ø± Ø±Ø³ÛŒØ¯ ØªØ±Ø¯Ø¯ Ø¢Ù…Ø§Ø¯Ù‡ Ù†ÛŒØ³Øª.',503);
    $receipt=_attendance_saved_reply($uid,$kind,$uuid)??_attendance_scoped_legacy_reply($uid,$kind,$uuid);
    if($receipt&&$kind==='checkin'&&(int)($receipt['id']??0)<=0)$receipt=null;
    if($receipt&&$kind==='checkout'&&(empty($receipt['check_out'])||(int)($receipt['attendance_id']??0)<=0))$receipt=null;
    if($receipt){
      $id=(int)($kind==='checkin'?$receipt['id']:$receipt['attendance_id']);
      $session=Db::one("SELECT id,user_id,check_in,check_out,line_id,method FROM staff_attendance WHERE id=?",[$id]);
      if(!$session||(int)$session['user_id']!==$uid)$receipt=null;
      elseif($kind==='checkin'){
        $receipt['session_closed']=!empty($session['check_out']);
        if(!$receipt['session_closed'])$receipt['open']=$session;
      }elseif(empty($session['check_out']))$receipt=null;
    }
    if(!$receipt&&$kind==='checkout'&&($sessionId>0||$entryUuid!=='')){
      // The requested goal is closure of this specific session. A closed
      // owned session is sufficient evidence; no approximate time matching.
      if($entryUuid!==''){
        if(!preg_match('/^[A-Za-z0-9_-]{12,120}$/D',$entryUuid))Http::error('Ø´Ù†Ø§Ø³Ù‡ ÙˆØ±ÙˆØ¯ Ù…Ø±ØªØ¨Ø· Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',422);
        $entry=_attendance_saved_reply($uid,'checkin',$entryUuid)??_attendance_scoped_legacy_reply($uid,'checkin',$entryUuid);
        $linked=(int)($entry['id']??0);
        if($linked<=0||($sessionId>0&&$sessionId!==$linked))return ['ok'=>true,'found'=>false,'receipt'=>null];
        $sessionId=$linked;
      }
      $session=Db::one("SELECT id,user_id,check_out FROM staff_attendance WHERE id=?",[$sessionId]);
      if($session&&(int)$session['user_id']===$uid&&!empty($session['check_out']))
        $receipt=['ok'=>true,'already_closed'=>true,'attendance_id'=>(int)$session['id'],'check_out'=>$session['check_out']];
    }
  }elseif(in_array($kind,['driver_entry','driver_exit'],true)){
    if(!_attendance_receipts_ready())Http::error('Ø³Ø§Ø®ØªØ§Ø± Ø±Ø³ÛŒØ¯ Ø­Ø¶ÙˆØ± Ø±Ø§Ù†Ù†Ø¯Ú¯Ø§Ù† Ø¢Ù…Ø§Ø¯Ù‡ Ù†ÛŒØ³Øª.',503);
    $receipt=_attendance_saved_reply($uid,$kind,$uuid);
    if(!$receipt){
      // Older versions already used the owner-scoped generic HTTP ledger.
      $path=$kind==='driver_entry'?'/api/attendance':'/api/attendance/exit';
      $hash=hash('sha256',json_encode(['scoped-v1','user:'.$uid,$uuid,'POST',$path],JSON_THROW_ON_ERROR));
      $row=Db::one("SELECT response_json FROM api_client_requests_v2 WHERE request_hash=? AND status_code BETWEEN 200 AND 299 LIMIT 1",[$hash]);
      $old=$row?json_decode((string)$row['response_json'],true):null;
      $result=$old['result']??null;
      if(is_array($result)&&(int)($result['id']??0)>0&&($result['ok']??true)!==false)$receipt=array_merge($result,['ok'=>true,'client_uuid'=>$uuid,'duplicate'=>true]);
    }
    if($receipt&&(int)($receipt['id']??0)<=0)$receipt=null;
  }elseif($kind==='presence'){
    $row=Db::one("SELECT id FROM presence_checks WHERE user_id=? AND request_id=? AND BINARY request_id=BINARY ? AND selfie_path IS NOT NULL AND selfie_path<>'' AND vehicles_photo_path IS NOT NULL AND vehicles_photo_path<>'' LIMIT 1",[$uid,$uuid,$uuid]);
    if($row&&(int)$row['id']>0)$receipt=['ok'=>true,'id'=>(int)$row['id'],'duplicate'=>true];
  }else{
    if(!_checklist_receipts_ready())Http::error('Ø³Ø§Ø®ØªØ§Ø± Ø±Ø³ÛŒØ¯ Ú†Ú©â€ŒÙ„ÛŒØ³Øª Ø¢Ù…Ø§Ø¯Ù‡ Ù†ÛŒØ³Øª.',503);
    $receipt=_checklist_saved_reply($uid,$uuid);
  }
  return ['ok'=>true,'found'=>$receipt!==null,'receipt'=>$receipt];
}
// Ø«Ø¨Øª ÙˆØ±ÙˆØ¯
route('GET','/api/my/delivery-receipt',function($p,$b,$u){
  if(!headers_sent())header('Cache-Control: no-store, private');
  return _delivery_receipt((int)$u['id'],(string)($_GET['kind']??''),(string)($_GET['uuid']??''),(int)($_GET['attendance_id']??0),(string)($_GET['entry_uuid']??''));
});
route('POST', '/api/my/checkin', function($p,$b,$u){
  $clientUuid=_attendance_request_uuid($b);
  if($replay=_attendance_saved_reply((int)$u['id'],'checkin',$clientUuid))return $replay;
  $eventAt = _app_client_time($b);
  _attendance_auto_close_stale((int)$u['id']);
  // Ø§Ú¯Ø± Ø¬Ù„Ø³Ù‡Ù” Ø¨Ø§Ø² Ø¯Ø§Ø±Ø¯ØŒ Ø§Ø¬Ø§Ø²Ù‡Ù” ÙˆØ±ÙˆØ¯ Ù…Ø¬Ø¯Ø¯ Ù†Ø¯Ù‡
  $open = Db::one("SELECT id FROM staff_attendance WHERE user_id=? AND check_out IS NULL", [$u['id']]);
  if ($open) Http::error('Ø´Ù…Ø§ Ù‚Ø¨Ù„Ø§Ù‹ Ø«Ø¨Øª ÙˆØ±ÙˆØ¯ Ú©Ø±Ø¯Ù‡â€ŒØ§ÛŒØ¯. Ø§Ø¨ØªØ¯Ø§ Ø®Ø±ÙˆØ¬ Ø¨Ø²Ù†ÛŒØ¯.', 400);
  _attendance_reentry_guard((int)$u['id'],$eventAt);
  _attendance_checkin_traffic((int)$u['id'],$eventAt);
  $lineId = (int)($b['line_id'] ?? 0);
  $method = strtolower((string)($b['method'] ?? 'gps'));
  if (in_array($method, ['qr','nfc','rfid','bt','bluetooth'], true)) Http::error('Ø§ÛŒÙ† Ø±ÙˆØ´ Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ù¾Ø´ØªÛŒØ¨Ø§Ù†ÛŒ Ù†Ù…ÛŒâ€ŒØ´ÙˆØ¯. Ø§Ø² GPSØŒ Wi-Fi ÛŒØ§ GSM Ø§Ø³ØªÙØ§Ø¯Ù‡ Ú©Ù†ÛŒØ¯.', 422);
  $lineIds = user_checkin_line_ids($u);
  if ($lineIds === null) $lineIds = array_map('intval', array_column(Db::all("SELECT id FROM `lines`"), 'id'));
  // Ø§Ù†ØªØ®Ø§Ø¨ Ø®Ø· Ø§Ø² Ø§Ù¾ Ø­Ø°Ù Ø´Ø¯Ù‡ Ø§Ø³ØªØ› Ø§Ú¯Ø± Ú©Ù„Ø§ÛŒÙ†Øª Ù‚Ø¯ÛŒÙ…ÛŒ line_id Ø¨ÙØ±Ø³ØªØ¯ØŒ ÙÙ‚Ø· ÙˆÙ‚ØªÛŒ Ù…ÛŒâ€ŒÙ¾Ø°ÛŒØ±ÛŒÙ… Ú©Ù‡ Ø¬Ø²Ùˆ Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Ú©Ø§Ø±Ø¨Ø± Ø¨Ø§Ø´Ø¯.
  if ($lineId && (!is_array($lineIds) || !in_array($lineId, array_map('intval', $lineIds), true))) $lineId = 0;
  // Ø¨Ø±Ø±Ø³ÛŒ Ù…Ø¬Ø§Ø² Ø¨ÙˆØ¯Ù† Ø±ÙˆØ´ Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø®Ø· (Ø¯Ø± ØµÙˆØ±Øª ØªØ¹Ø±ÛŒÙ Ù…Ø­Ø¯ÙˆØ¯ÛŒØª)Ø› Ø¨Ø±Ø§ÛŒ Ø­Ø§Ù„Øª Ø®ÙˆØ¯Ú©Ø§Ø±ØŒ Ù¾Ø³ Ø§Ø² ØªØ´Ø®ÛŒØµ Ø®Ø· Ù†ÛŒØ² Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ú©Ù†ØªØ±Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯.
  if ($lineId) {
    $lrow = Db::one("SELECT checkin_methods FROM `lines` WHERE id=?", [$lineId]);
    if ($lrow && !empty($lrow['checkin_methods'])) {
      $allowed = json_decode($lrow['checkin_methods'], true);
      if (is_array($allowed)) $allowed = array_values(array_filter($allowed, fn($m)=>!in_array(strtolower((string)$m), ['qr','nfc','rfid','bt','bluetooth'], true)));
      if (is_array($allowed) && $allowed && !in_array($method, $allowed, true)) {
        $names = ['gps'=>'Ù…ÙˆÙ‚Ø¹ÛŒØª (GPS)','wifi'=>'WiFi','gsm'=>'Ø¢Ù†ØªÙ† GSM'];
        $allowedFa = implode('ØŒ ', array_map(fn($m)=>$names[$m]??$m, $allowed));
        Http::error("Ø±ÙˆØ´ Ø§Ù†ØªØ®Ø§Ø¨ÛŒ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø®Ø· Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª. Ø±ÙˆØ´â€ŒÙ‡Ø§ÛŒ Ù…Ø¬Ø§Ø²: {$allowedFa}", 422);
      }
    }
  }
  [$lat, $lng] = validGeo($b['lat'] ?? null, $b['lng'] ?? null);
  $ok = false; $err = 'ØªØ£ÛŒÛŒØ¯ Ø­Ø¶ÙˆØ± Ù†Ø§Ù…ÙˆÙÙ‚ Ø¨ÙˆØ¯.';
  if ($method === 'gps') {
    if ($lat === null) Http::error('Ù…ÙˆÙ‚Ø¹ÛŒØª Ù…Ú©Ø§Ù†ÛŒ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª. GPS Ø±Ø§ Ø±ÙˆØ´Ù† Ú©Ù†ÛŒØ¯ ÛŒØ§ Ø§Ø² Ø±ÙˆØ´ Ø¯ÛŒÚ¯Ø±ÛŒ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ú©Ù†ÛŒØ¯.', 422);
    // Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø®Ø·Ø§ÛŒ Ù…Ø¬Ø§Ø² + Ø¨Ø®Ø´ÛŒ Ø§Ø² accuracy Ú¯ÙˆØ´ÛŒ. Ø§Ú¯Ø± Ú©Ø§Ø±Ø¨Ø± ÙˆØ§Ù‚Ø¹Ø§Ù‹ Ø¯Ø§Ø®Ù„ Ù…Ø­Ø¯ÙˆØ¯Ù‡ Ø¨Ø§Ø´Ø¯ØŒ Ø§Ù†ØªØ®Ø§Ø¨ Ø§Ø´ØªØ¨Ø§Ù‡ Ø®Ø· Ø¯Ø± Ø§Ù¾ Ø¨Ø§Ø¹Ø« Ø±Ø¯ Ø­Ø¶ÙˆØ± Ù†Ø´ÙˆØ¯.
    $acc = isset($b['accuracy']) ? max(0, min(100, (float)$b['accuracy'])) : 0;
    $extraR = max(20, (int)_req_setting('checkin_error_radius_m', 0)) + (int)ceil(min(80, $acc * 0.75));
    $searchIds = $lineId ? [$lineId] : $lineIds;
    $st = station_at_point($lat, $lng, $searchIds, $extraR);
    // Ø§Ú¯Ø± Ø®Ø· Ø§Ù†ØªØ®Ø§Ø¨ÛŒ Ø§Ø´ØªØ¨Ø§Ù‡ Ø¨ÙˆØ¯ ÙˆÙ„ÛŒ Ú©Ø§Ø±Ø¨Ø± Ø¯Ø± ÛŒÚ©ÛŒ Ø§Ø² Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Ø®ÙˆØ¯Ø´ Ø­Ø§Ø¶Ø± Ø§Ø³ØªØŒ Ø®ÙˆØ¯Ú©Ø§Ø± Ù‡Ù…Ø§Ù† Ø®Ø· Ø¯Ø±Ø³Øª Ø§Ù†ØªØ®Ø§Ø¨ Ø´ÙˆØ¯.
    if (!$st && $lineId && is_array($lineIds)) $st = station_at_point($lat, $lng, $lineIds, $extraR);
    if ($st) { $ok = true; $lineId = (int)($st['line_id'] ?? $lineId ?: 0); }
    else {
      // Ú©Ø§Ø±Ø¨Ø± Ù…Ù…Ú©Ù† Ø§Ø³Øª Ø¯Ø³ØªØ±Ø³ÛŒ Ù…Ø´Ø§Ù‡Ø¯Ù‡Ù” Ø§Ø·Ù„Ø§Ø¹Ø§Øª ÛŒÚ© Ø®Ø· Ø±Ø§ Ø¯Ø§Ø´ØªÙ‡ Ø¨Ø§Ø´Ø¯ Ø§Ù…Ø§ Ù…Ø¬ÙˆØ² Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø¯Ø± Ø¢Ù† Ø®Ø· Ø±Ø§ Ù†Ø¯Ø§Ø´ØªÙ‡ Ø¨Ø§Ø´Ø¯.
      // ÙÙ‚Ø· Ø§Ú¯Ø± Ù…Ø®ØªØµØ§Øª Ø¯Ø§Ø®Ù„ Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” ÛŒÚ©ÛŒ Ø§Ø² Ø®Ø·ÙˆØ·Ù Ø¨Ø¯ÙˆÙ† Ù…Ø¬ÙˆØ² Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø¨Ø§Ø´Ø¯ØŒ Ù¾ÛŒØ§Ù… Ø§Ø®ØªØµØ§ØµÛŒ Ù†Ù…Ø§ÛŒØ´ Ø¨Ø¯Ù‡Ø›
      // Ø®Ø§Ø±Ø¬ Ø¨ÙˆØ¯Ù† Ø§Ø² Ù‡Ù…Ù‡Ù” Ø®Ø·ÙˆØ· ÛŒØ§ ØµØ±ÙØ§Ù‹ Ù†Ø²Ø¯ÛŒÚ© Ø¨ÙˆØ¯Ù† Ø¨Ù‡ ÛŒÚ© Ø®Ø·ØŒ Ù†Ø¨Ø§ÛŒØ¯ Ø§ÛŒÙ† Ù¾ÛŒØ§Ù… Ø±Ø§ ÙØ¹Ø§Ù„ Ú©Ù†Ø¯.
      $viewLineIds = user_line_ids($u);
      $deniedLineIds = [];
      if (is_array($viewLineIds) && is_array($lineIds)) {
        $deniedLineIds = array_values(array_diff(array_map('intval', $viewLineIds), array_map('intval', $lineIds)));
      }
      $deniedStation = $deniedLineIds ? station_at_point($lat, $lng, $deniedLineIds, $extraR) : null;
      $near = _nearest_station($lat, $lng, is_array($lineIds) ? $lineIds : ($lineId ? [$lineId] : $lineIds));
      if ($deniedStation) {
        $err = 'Ø´Ù…Ø§ Ù…Ø¬Ø§Ø² Ø¨Ù‡ Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø¯Ø± Ø§ÛŒÙ† Ø®Ø· Ù†ÛŒØ³ØªÛŒØ¯.';
        if ($near) {
          $err .= ' Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ Ø§Ø² Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Â«'.$near['name'].'Â» Ø¯Ø± ÙØ§ØµÙ„Ù‡Ù” '.number_format($near['distance_m']).' Ù…ØªØ±ÛŒ Ø´Ù…Ø§Ø³Øª'
            . ($extraR > 0 ? " (Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø®Ø·Ø§ÛŒ Ù…Ø¬Ø§Ø²: {$extraR} Ù…ØªØ±)" : '') . '.';
        } else {
          $err .= ' Ø¨Ø±Ø§ÛŒ Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Ø´Ù…Ø§ Ù…Ø­Ø¯ÙˆØ¯Ù‡â€ŒØ§ÛŒ Ø¨Ø±Ø§ÛŒ Ø«Ø¨Øª Ø­Ø¶ÙˆØ± ØªØ¹Ø±ÛŒÙ Ù†Ø´Ø¯Ù‡ Ø§Ø³ØªØ› Ø¨Ø§ Ù…Ø¯ÛŒØ± Ø³ÛŒØ³ØªÙ… ØªÙ…Ø§Ø³ Ø¨Ú¯ÛŒØ±ÛŒØ¯.';
        }
      } elseif ($near) {
        $err = 'Ø´Ù…Ø§ Ø¯Ø± Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ Ù†ÛŒØ³ØªÛŒØ¯. Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ Â«'.$near['name'].'Â» Ø¯Ø± '.number_format($near['distance_m']).' Ù…ØªØ±ÛŒ Ø´Ù…Ø§Ø³Øª' . ($extraR > 0 ? " (Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø®Ø·Ø§ÛŒ Ù…Ø¬Ø§Ø²: {$extraR} Ù…ØªØ±)" : '') . '.';
      } else {
        $err = 'Ø´Ù…Ø§ Ø¯Ø± Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ Ù†ÛŒØ³ØªÛŒØ¯.' . ($extraR > 0 ? " (Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø®Ø·Ø§: {$extraR} Ù…ØªØ±)" : '');
      }
    }
  } elseif ($method === 'gsm') {
    // ØªØ´Ø®ÛŒØµ Ø­Ø¶ÙˆØ± Ø¨Ø§ Ø¢Ù†ØªÙ† GSM: Ø´Ù†Ø§Ø³Ù‡Ù” Ø³Ù„ÙˆÙ„ (Cell ID/LAC/MCC/MNC) Ø§Ø±Ø³Ø§Ù„ÛŒ Ø¨Ø§ÛŒØ¯ Ø¨Ø§ Ø´Ù†Ø§Ø³Ù‡â€ŒÙ‡Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡Ù” Ø®Ø· Ù…Ø·Ø§Ø¨Ù‚Øª Ú©Ù†Ø¯
    $proof = trim((string)($b['proof'] ?? ''));
    if ($proof === '') Http::error('Ø´Ù†Ø§Ø³Ù‡Ù” Ø¢Ù†ØªÙ† GSM Ø¯Ø±ÛŒØ§ÙØª Ù†Ø´Ø¯. Ù…Ø·Ù…Ø¦Ù† Ø´ÙˆÛŒØ¯ Ø¢Ù†ØªÙ† Ø¯Ú©Ù„ Ø¯Ø± Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø®Ø· Ø«Ø¨Øª Ø´Ø¯Ù‡ Ø§Ø³Øª.', 400);
    $norm = strtolower(str_replace([' ',':','-'],'',$proof));
    $cond = $lineId ? "line_id=?" : ($lineIds ? "line_id IN (".implode(',',array_fill(0,count($lineIds),'?')).")" : "1=0");
    $args = $lineId ? [$lineId] : ($lineIds ?: []);
    $cands = Db::all("SELECT line_id, value FROM line_idents WHERE kind='gsm' AND ($cond)", $args);
    foreach ($cands as $c) {
      if (strtolower(str_replace([' ',':','-'],'',$c['value'])) === $norm) { $ok = true; if(!$lineId) $lineId = (int)$c['line_id']; break; }
    }
    if (!$ok) $err = 'Ø¢Ù†ØªÙ† GSM ÙØ¹Ù„ÛŒ Ø´Ù…Ø§ Ø¨Ø§ Ø¯Ú©Ù„â€ŒÙ‡Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡Ù” Ø§ÛŒÙ† Ø®Ø· Ù…Ø·Ø§Ø¨Ù‚Øª Ù†Ø¯Ø§Ø±Ø¯. (Ø¯Ø± Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø®Ø· Ù†ÛŒØ³ØªÛŒØ¯)';
  } else {
    // Wi-Fi â€” Ù…Ù‚Ø¯Ø§Ø± Ø§Ø±Ø§Ø¦Ù‡â€ŒØ´Ø¯Ù‡ Ø¨Ø§ÛŒØ¯ Ø¨Ø§ Ø´Ù†Ø§Ø³Ù‡â€ŒÙ‡Ø§ÛŒ Ø®Ø· Ù…Ø·Ø§Ø¨Ù‚Øª Ú©Ù†Ø¯
    $proof = trim((string)($b['proof'] ?? ''));
    if ($proof === '') Http::error('Ø´Ù†Ø§Ø³Ù‡Ù” ØªØ£ÛŒÛŒØ¯ Ø§Ø±Ø³Ø§Ù„ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.', 400);
    $norm = _attendance_normalize_bssid($proof);
    if ($norm === '') Http::error('Ù‚Ø§Ù„Ø¨ BSSID Ø§Ø±Ø³Ø§Ù„ÛŒ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª.', 400);
    $cond = $lineId ? "line_id=?" : ($lineIds ? "line_id IN (".implode(',',array_fill(0,count($lineIds),'?')).")" : "1=0");
    $args = $lineId ? [$lineId] : ($lineIds ?: []);
    $cands = Db::all("SELECT line_id, kind, value FROM line_idents WHERE kind=? AND ($cond)", array_merge([$method], $args));
    foreach ($cands as $c) {
      if (_attendance_normalize_bssid($c['value']) === $norm) { $ok = true; if(!$lineId) $lineId = (int)$c['line_id']; break; }
    }
    if (!$ok) $err = 'Ø´Ù†Ø§Ø³Ù‡Ù” Ø§Ø±Ø§Ø¦Ù‡â€ŒØ´Ø¯Ù‡ Ø¨Ø§ Ù‡ÛŒÚ†â€ŒÛŒÚ© Ø§Ø² Ø´Ù†Ø§Ø³Ù‡â€ŒÙ‡Ø§ÛŒ Ø§ÛŒÙ† Ø®Ø· Ù…Ø·Ø§Ø¨Ù‚Øª Ù†Ø¯Ø§Ø±Ø¯.';
  }
  if (!$ok) { _attendance_reject_log((int)$u['id'],$lineId,$method,$lat,$lng,$b['accuracy'] ?? null,$err,['line_ids'=>$lineIds]); Http::error($err, 403); }
  // Ù¾Ø³ Ø§Ø² ØªØ´Ø®ÛŒØµ Ø®ÙˆØ¯Ú©Ø§Ø± Ø®Ø·ØŒ Ø±ÙˆØ´ Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ù‡Ù…Ø§Ù† Ø®Ø· Ú©Ù†ØªØ±Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯ ØªØ§ Ø­Ø°Ù Ø§Ù†ØªØ®Ø§Ø¨ Ø¯Ø³ØªÛŒ Ø¨Ø§Ø¹Ø« Ø¯ÙˆØ±Ø²Ø¯Ù† Ù…Ø­Ø¯ÙˆØ¯ÛŒØª Ø±ÙˆØ´â€ŒÙ‡Ø§ Ù†Ø´ÙˆØ¯.
  if ($lineId) {
    $lrow = Db::one("SELECT checkin_methods FROM `lines` WHERE id=?", [$lineId]);
    if ($lrow && !empty($lrow['checkin_methods'])) {
      $allowed = json_decode($lrow['checkin_methods'], true);
      if (is_array($allowed)) $allowed = array_values(array_filter($allowed, fn($m)=>!in_array(strtolower((string)$m), ['qr','nfc','rfid','bt','bluetooth'], true)));
      if (is_array($allowed) && $allowed && !in_array($method, $allowed, true)) {
        $names = ['gps'=>'Ù…ÙˆÙ‚Ø¹ÛŒØª (GPS)','wifi'=>'WiFi','gsm'=>'Ø¢Ù†ØªÙ† GSM'];
        $allowedFa = implode('ØŒ ', array_map(fn($m)=>$names[$m]??$m, $allowed));
        $msg = "Ø±ÙˆØ´ Ø§Ù†ØªØ®Ø§Ø¨ÛŒ Ø¨Ø±Ø§ÛŒ Ø®Ø· ØªØ´Ø®ÛŒØµâ€ŒØ¯Ø§Ø¯Ù‡â€ŒØ´Ø¯Ù‡ Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª. Ø±ÙˆØ´â€ŒÙ‡Ø§ÛŒ Ù…Ø¬Ø§Ø²: {$allowedFa}";
        _attendance_reject_log((int)$u['id'],$lineId,$method,$lat,$lng,$b['accuracy'] ?? null,$msg,['line_ids'=>$lineIds,'auto_line'=>true]);
        Http::error($msg, 422);
      }
    }
  }
  // Ø«Ø¨Øª ÙˆØ±ÙˆØ¯/Ø®Ø±ÙˆØ¬ Ø¯Ø± Ù‡Ø± Ø³Ø§Ø¹Øª Ù…Ø¬Ø§Ø² Ø§Ø³Øª. Ø´ÛŒÙØª ÙÙ‚Ø· Ø¨Ø±Ø§ÛŒ Ù…Ø­Ø§Ø³Ø¨Ù‡Ù” Ù…ÙˆØ¸ÙÛŒØŒ Ø§Ø¶Ø§ÙÙ‡â€ŒÚ©Ø§Ø± Ùˆ
  // Ú¯Ø²Ø§Ø±Ø´ Ø±ÙˆØ²Ø§Ù†Ù‡ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯ Ùˆ Ù†Ø¨Ø§ÛŒØ¯ Ù…Ø§Ù†Ø¹ Ø«Ø¨Øª Ø­Ø¶ÙˆØ± ÙˆØ§Ù‚Ø¹ÛŒÙ Ù†ÛŒØ±Ùˆ Ø¯Ø± Ù…ÛŒØ§Ù†Ù‡Ù” Ø±ÙˆØ² Ø´ÙˆØ¯.
  [$jy,$jm,$jd] = gregorian_to_jalali(date('Y', strtotime($eventAt)),date('m', strtotime($eventAt)),date('d', strtotime($eventAt)));
  $jdate = sprintf('%04d-%02d-%02d',$jy,$jm,$jd);
  // Ù†Ø§Ù… Ù…Ø­Ù„ ÙˆØ±ÙˆØ¯ Ø§Ø² Ø±ÙˆÛŒ Ù…Ø®ØªØµØ§Øª (Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø§ÛŒØ³ØªÚ¯Ø§Ù‡/Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ø®Ø·)
  $inStation = $method === 'wifi' ? null : (($st['name'] ?? null) ?: _station_name_at($lat, $lng, $lineIds));
  $pdo=Db::pdo();$pdo->beginTransaction();
  try{
    // Serialize concurrent check-ins for this employee and repeat the guard before inserting.
    Db::one("SELECT id FROM users WHERE id=? FOR UPDATE",[(int)$u['id']]);
    if($replay=_attendance_saved_reply((int)$u['id'],'checkin',$clientUuid)){$pdo->commit();return $replay;}
    if(Db::one("SELECT id FROM staff_attendance WHERE user_id=? AND check_out IS NULL LIMIT 1",[(int)$u['id']]))Http::error('Ø´Ù…Ø§ Ù‚Ø¨Ù„Ø§Ù‹ Ø«Ø¨Øª ÙˆØ±ÙˆØ¯ Ú©Ø±Ø¯Ù‡â€ŒØ§ÛŒØ¯. Ø§Ø¨ØªØ¯Ø§ Ø®Ø±ÙˆØ¬ Ø¨Ø²Ù†ÛŒØ¯.',409);
    _attendance_reentry_guard((int)$u['id'],$eventAt);
    $id = Db::insert("INSERT INTO staff_attendance(user_id,line_id,method,check_in,in_lat,in_lng,in_station,client_check_in) VALUES(?,?,?,?,?,?,?,?)",
      [$u['id'], $lineId ?: null, $method, $eventAt, $lat, $lng, $inStation, $eventAt]);
    _attendance_save_reply((int)$u['id'],'checkin',$clientUuid,(int)$id,['ok'=>true,'id'=>$id,'check_in'=>$eventAt]);
    $pdo->commit();
  }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  if (_gps_work_required() && $lat !== null && $lng !== null) {
    try { _gps_work_record_event((int)$u['id'], 'gps_on', $eventAt, ['source'=>'attendance_checkin','attendance_id'=>(int)$id,'interval_minutes'=>30]); }
    catch (Throwable $e) { error_log('GPS check-in verification event failed: '.$e->getMessage()); }
  }
  // Client schedules random notifications from the saved attendance time.
  try { _notify_attendance_action('checkin',(int)$u['id'],$lineId ?: null,$method,$inStation,$eventAt); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  return ['ok'=>true, 'id'=>$id, 'check_in'=>$eventAt];
});

// Ø«Ø¨Øª Ø®Ø±ÙˆØ¬
/**
 * Resolve a replayed checkout to a provably owned attendance session.
 * Never guess the last closed session: legacy submissions need a unique
 * timestamp match; explicit IDs / check-in receipts are preferred.
 */
function _attendance_checkout_target(int $uid,array $body): ?array {
  $requestedId=(int)($body['attendance_id']??0);
  $checkinUuid=trim((string)($body['checkin_client_uuid']??''));
  if($requestedId<0) Http::error('Ø´Ù†Ø§Ø³Ù‡ Ø¬Ù„Ø³Ù‡ Ø­Ø¶ÙˆØ± Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',422);
  if($checkinUuid!=='' && !preg_match('/^[A-Za-z0-9_-]{12,120}$/D',$checkinUuid))
    Http::error('Ø´Ù†Ø§Ø³Ù‡ ÙˆØ±ÙˆØ¯ Ù…Ø±ØªØ¨Ø· Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',422);
  if($checkinUuid!=='') {
    if(!_attendance_receipts_ready()) Http::error('Ø±Ø³ÛŒØ¯ ÙˆØ±ÙˆØ¯ Ø¨Ø±Ø§ÛŒ ØªØ·Ø¨ÛŒÙ‚ Ø¬Ù„Ø³Ù‡ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª.',409);
    $receipt=Db::one("SELECT attendance_id FROM attendance_action_receipts WHERE user_id=? AND action_name='checkin' AND client_uuid=?",[$uid,$checkinUuid]);
    if(!$receipt){
      $legacy=_attendance_scoped_legacy_reply($uid,'checkin',$checkinUuid);
      if($legacy)$receipt=['attendance_id'=>(int)$legacy['id']];
    }
    if(!$receipt) Http::error('ÙˆØ±ÙˆØ¯ Ù…Ø±ØªØ¨Ø· Ù‡Ù†ÙˆØ² Ù‡Ù…Ú¯Ø§Ù… Ù†Ø´Ø¯Ù‡ Ø§Ø³ØªØ› Ø§Ø¨ØªØ¯Ø§ ÙˆØ±ÙˆØ¯ Ø±Ø§ Ø§Ø±Ø³Ø§Ù„ Ú©Ù†ÛŒØ¯.',409);
    $linkedId=(int)$receipt['attendance_id'];
    if($requestedId>0 && $linkedId!==$requestedId) Http::error('Ø´Ù†Ø§Ø³Ù‡ Ø¬Ù„Ø³Ù‡ Ùˆ Ø±Ø³ÛŒØ¯ ÙˆØ±ÙˆØ¯ ÛŒÚ©Ø³Ø§Ù† Ù†ÛŒØ³ØªÙ†Ø¯.',409);
    $requestedId=$linkedId;
  }
  if($requestedId>0) {
    $row=Db::one('SELECT id,user_id,check_in,check_out,line_id,method FROM staff_attendance WHERE id=?',[$requestedId]);
    if(!$row) Http::error('Ø¬Ù„Ø³Ù‡ Ø­Ø¶ÙˆØ± Ù…ÙˆØ±Ø¯Ù†Ø¸Ø± ÛŒØ§ÙØª Ù†Ø´Ø¯.',404);
    if((int)$row['user_id']!==$uid) Http::error('Ø§ÛŒÙ† Ø¬Ù„Ø³Ù‡ Ø­Ø¶ÙˆØ± Ù…ØªØ¹Ù„Ù‚ Ø¨Ù‡ Ø­Ø³Ø§Ø¨ Ø´Ù…Ø§ Ù†ÛŒØ³Øª.',403);
    return $row;
  }
  // Old app versions have no session ID. A precise event timestamp and a
  // unique closed session are essential to acknowledge without false success.
  $raw=$body['client_time']??$body['client_timestamp_ms']??null;
  if($raw===null||$raw==='')return null;
  if(is_numeric($raw)) { $n=(float)$raw;$at=(int)($n>200000000000?$n/1000:$n); }
  else $at=strtotime(_app_en_digits((string)$raw));
  if(!$at || $at>time()+600 || $at<time()-14*86400)return null;
  $candidates=Db::all('SELECT id,user_id,check_in,check_out,line_id,method FROM staff_attendance WHERE user_id=? AND check_out IS NOT NULL AND check_in<=? AND check_out>=? ORDER BY id DESC LIMIT 3',[$uid,date('Y-m-d H:i:s',$at),date('Y-m-d H:i:s',$at-900)]);
  return count($candidates)===1 ? $candidates[0] : null;
}
function _attendance_closed_checkout_reply(int $uid,string $uuid,array $target): array {
  if(empty($target['check_out'])) Http::error('Ø¬Ù„Ø³Ù‡ Ø­Ø¶ÙˆØ± Ù‡Ù†ÙˆØ² Ø¨Ø§Ø² Ø§Ø³Øª.',409);
  $answer=['ok'=>true,'already_closed'=>true,'attendance_id'=>(int)$target['id'],'check_out'=>$target['check_out']];
  if($uuid!=='' && _attendance_receipts_ready()) {
    // Serialized with checkin/checkout by the same user row lock.
    $pdo=Db::pdo();$pdo->beginTransaction();
    try {
      Db::one('SELECT id FROM users WHERE id=? FOR UPDATE',[$uid]);
      if($replay=_attendance_saved_reply($uid,'checkout',$uuid)){$pdo->commit();return $replay;}
      $current=Db::one('SELECT id,user_id,check_out FROM staff_attendance WHERE id=?',[(int)$target['id']]);
      if(!$current || (int)$current['user_id']!==$uid || empty($current['check_out']))
        Http::error('Ø¬Ù„Ø³Ù‡ Ø®Ø±ÙˆØ¬ Ù‚Ø§Ø¨Ù„ ØªØ£ÛŒÛŒØ¯ Ù†ÛŒØ³Øª.',409);
      $answer['check_out']=$current['check_out'];
      _attendance_save_reply($uid,'checkout',$uuid,(int)$target['id'],$answer);
      $pdo->commit();
    } catch(Throwable $e) {if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  }
  return $answer;
}

route('POST', '/api/my/checkout', function($p,$b,$u){
  $clientUuid=_attendance_request_uuid($b);
  if($replay=_attendance_saved_reply((int)$u['id'],'checkout',$clientUuid))return $replay;
  _ensure_attendance_phase1_schema();
  $eventAt = _app_client_time($b);
  $autoClosed = _attendance_auto_close_stale((int)$u['id']);
  $target=_attendance_checkout_target((int)$u['id'],$b);
  if($target && !empty($target['check_out']))
    return _attendance_closed_checkout_reply((int)$u['id'],$clientUuid,$target);
  $open = Db::one("SELECT id, check_in, line_id, method FROM staff_attendance WHERE user_id=? AND check_out IS NULL ORDER BY id DESC LIMIT 1", [$u['id']]);
  // A stale explicit checkout must never close a newer open session.
  if($target && empty($target['check_out']) && (!$open || (int)$target['id']!==(int)$open['id']))
    Http::error('Ø¬Ù„Ø³Ù‡ Ù‡Ø¯Ù Ø®Ø±ÙˆØ¬ Ø¨Ø§ Ø­Ø¶ÙˆØ± Ø¬Ø§Ø±ÛŒ ÛŒÚ©Ø³Ø§Ù† Ù†ÛŒØ³Øª. ÙˆØ¶Ø¹ÛŒØª Ø­Ø¶ÙˆØ± Ø±Ø§ ØªØ§Ø²Ù‡â€ŒØ³Ø§Ø²ÛŒ Ú©Ù†ÛŒØ¯.',409);
  // Ø¬Ù„Ø³Ù‡â€ŒØ§ÛŒ Ú©Ù‡ Ø¨Ù‡â€ŒØ¯Ù„ÛŒÙ„ Ø¹Ø¨ÙˆØ± Ø§Ø² Ø³Ù‚Ù Û±Û´ Ø³Ø§Ø¹Øª Ù‡Ù…ÛŒÙ† Ù„Ø­Ø¸Ù‡ Ø¨Ø³ØªÙ‡ Ø´Ø¯Ù‡ØŒ Ø®Ø·Ø§ÛŒ Ø«Ø¨Øª Ø®Ø±ÙˆØ¬ Ù†ÛŒØ³Øª.
  if (!$open && $autoClosed) {
    // A delayed checkout for an older attendance must not be misattributed
    // to a different session that happened to auto-close in this request.
    if(($target && (int)$target['id']!==(int)$autoClosed['id']) ||
       (!empty($b['client_time']) && strtotime($eventAt)<strtotime((string)$autoClosed['check_in'])))
      Http::error('Ø®Ø±ÙˆØ¬ Ø§Ø±Ø³Ø§Ù„ÛŒ Ø¨Ù‡ Ø¬Ù„Ø³Ù‡â€ŒØ§ÛŒ Ù¾ÛŒØ´ Ø§Ø² Ø¢Ø®Ø±ÛŒÙ† Ø­Ø¶ÙˆØ± Ù…Ø±Ø¨ÙˆØ· Ø§Ø³Øª Ùˆ Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ ØªØ·Ø¨ÛŒÙ‚ Ø§Ø³Øª.',409);
    $reply=['ok'=>true,'auto_closed'=>true,'check_out'=>$autoClosed['check_out'] ?? null,'attendance_id'=>(int)($autoClosed['id'] ?? 0),'auto_close_reason'=>$autoClosed['reason'] ?? '14_hour_limit'];
    // Store an acknowledgement for an automatically closed session as well;
    // repeated offline delivery must return the original success response.
    if($clientUuid!=='' && _attendance_receipts_ready()){
      $pdo=Db::pdo();$pdo->beginTransaction();
      try{Db::one('SELECT id FROM users WHERE id=? FOR UPDATE',[(int)$u['id']]);
        if($replay=_attendance_saved_reply((int)$u['id'],'checkout',$clientUuid)){$pdo->commit();return $replay;}
        _attendance_save_reply((int)$u['id'],'checkout',$clientUuid,(int)$reply['attendance_id'],$reply);
        $pdo->commit();
      }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
    }
    return $reply;
  }
  if (!$open) Http::error('Ø¬Ù„Ø³Ù‡Ù” ÙˆØ±ÙˆØ¯Ù Ø¨Ø§Ø² Ø¨Ø±Ø§ÛŒ Ø´Ù…Ø§ ÙˆØ¬ÙˆØ¯ Ù†Ø¯Ø§Ø±Ø¯Ø› Ø§Ú¯Ø± Ø®Ø±ÙˆØ¬ Ù‚Ø¨Ù„Ø§Ù‹ Ø«Ø¨Øª Ø´Ø¯Ù‡ØŒ Ø¨Ø±Ø§ÛŒ ØªØ·Ø¨ÛŒÙ‚ Ø±Ø³ÛŒØ¯ Ø¨Ù‡ ØµÙ Ø§Ø±Ø³Ø§Ù„ Ù…Ø±Ø§Ø¬Ø¹Ù‡ Ú©Ù†ÛŒØ¯.', 409);

  // Ø®Ø±ÙˆØ¬ Ù†ÛŒØ² Ø¨Ø§ÛŒØ¯ Ø¨Ø§ GPS Ú©Ù†ØªØ±Ù„ Ø´ÙˆØ¯ØŒ Ø§Ù…Ø§ Ø¨Ø±Ø®Ù„Ø§Ù ÙˆØ±ÙˆØ¯ØŒ Ø®Ø· Ø®Ø±ÙˆØ¬ Ø§Ù„Ø²Ø§Ù…Ø§Ù‹ Ù‡Ù…Ø§Ù† Ø®Ø· ÙˆØ±ÙˆØ¯ Ù†ÛŒØ³Øª.
  // Ú©Ø§Ø±Ø¨Ø± Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ø¯Ø± Ù‡Ø±Ú©Ø¯Ø§Ù… Ø§Ø² Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Ø®ÙˆØ¯Ø´ Ú©Ù‡ Ø§Ú©Ù†ÙˆÙ† Ø¯Ø§Ø®Ù„ Ù…Ø­Ø¯ÙˆØ¯Ù‡ Ø¢Ù† Ù‚Ø±Ø§Ø± Ø¯Ø§Ø±Ø¯ Ø®Ø±ÙˆØ¬ Ø¨Ø²Ù†Ø¯.
  [$lat, $lng] = validGeo($b['lat'] ?? null, $b['lng'] ?? null);
  if ($lat === null || $lng === null) {
    _attendance_reject_log((int)$u['id'], null, 'gps_checkout', $lat, $lng, $b['accuracy'] ?? null, 'Ù…ÙˆÙ‚Ø¹ÛŒØª GPS Ø¨Ø±Ø§ÛŒ Ø«Ø¨Øª Ø®Ø±ÙˆØ¬ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª.', ['open_line_id'=>(int)($open['line_id']??0)]);
    Http::error('Ø¨Ø±Ø§ÛŒ Ø«Ø¨Øª Ø®Ø±ÙˆØ¬ØŒ GPS Ùˆ Ù…ÙˆÙ‚Ø¹ÛŒØª Ù…Ú©Ø§Ù†ÛŒ Ø¨Ø§ÛŒØ¯ Ø±ÙˆØ´Ù† Ùˆ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ø¨Ø§Ø´Ø¯.', 422);
  }

  $lineIds = user_line_ids($u);
  $acc = isset($b['accuracy']) ? max(0, min(100, (float)$b['accuracy'])) : 0;
  $extraR = max(20, (int)_req_setting('checkin_error_radius_m', 0)) + (int)ceil(min(80, $acc * 0.75));
  $outFence = station_at_point($lat, $lng, $lineIds, $extraR);
  if (!$outFence) {
    $near = _nearest_station($lat, $lng, $lineIds);
    $msg = $near
      ? 'Ø´Ù…Ø§ Ø¯Ø± Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ù‡ÛŒÚ†â€ŒÛŒÚ© Ø§Ø² Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Ø®ÙˆØ¯ Ø¨Ø±Ø§ÛŒ Ø«Ø¨Øª Ø®Ø±ÙˆØ¬ Ù†ÛŒØ³ØªÛŒØ¯. Ù†Ø²Ø¯ÛŒÚ©â€ŒØªØ±ÛŒÙ† Ø§ÛŒØ³ØªÚ¯Ø§Ù‡ Â«'.$near['name'].'Â» Ø¯Ø± '.number_format($near['distance_m']).' Ù…ØªØ±ÛŒ Ø´Ù…Ø§Ø³Øª.'
      : 'Ø´Ù…Ø§ Ø¯Ø± Ù…Ø­Ø¯ÙˆØ¯Ù‡Ù” Ù‡ÛŒÚ†â€ŒÛŒÚ© Ø§Ø² Ø®Ø·ÙˆØ· Ù…Ø¬Ø§Ø² Ø®ÙˆØ¯ Ø¨Ø±Ø§ÛŒ Ø«Ø¨Øª Ø®Ø±ÙˆØ¬ Ù†ÛŒØ³ØªÛŒØ¯.';
    _attendance_reject_log((int)$u['id'], null, 'gps_checkout', $lat, $lng, $b['accuracy'] ?? null, $msg, ['line_ids'=>$lineIds,'open_line_id'=>(int)($open['line_id']??0)]);
    Http::error($msg, 403);
  }

  $outLineId = (int)($outFence['line_id'] ?? 0);
  $outStation = $outFence['name'] ?? _station_name_at($lat, $lng, $lineIds);
  $now = $eventAt;
  if (strtotime($now) <= strtotime($open['check_in'])) $now = date('Y-m-d H:i:s', strtotime($open['check_in']) + 60);
  _attendance_checkout_traffic((int)$u['id'],$now,$open['check_in']);
  $outLineCode = $outLineId ? (Db::one("SELECT code FROM `lines` WHERE id=?",[$outLineId])['code'] ?? null) : null;
  $checkoutReply=['ok'=>true,'attendance_id'=>(int)$open['id'],'check_out'=>$now,'checkout_line_id'=>$outLineId ?: null,'checkout_line_code'=>$outLineCode,'checkout_station'=>$outStation];
  $pdo=Db::pdo();$pdo->beginTransaction();
  try {
    Db::one("SELECT id FROM users WHERE id=? FOR UPDATE",[(int)$u['id']]);
    if($replay=_attendance_saved_reply((int)$u['id'],'checkout',$clientUuid)){$pdo->commit();return $replay;}
    $changed=Db::exec("UPDATE staff_attendance SET check_out=?, out_lat=?, out_lng=?, out_station=?, out_line_id=?, client_check_out=? WHERE id=? AND check_out IS NULL",
      [$now,$lat,$lng,$outStation,$outLineId ?: null,$now,$open['id']]);
    if($changed!==1) {
      $closed=Db::one('SELECT id,user_id,check_out FROM staff_attendance WHERE id=?',[(int)$open['id']]);
      if($closed && (int)$closed['user_id']===(int)$u['id'] && !empty($closed['check_out'])){
        $reconciled=['ok'=>true,'already_closed'=>true,'attendance_id'=>(int)$open['id'],'check_out'=>$closed['check_out']];
        _attendance_save_reply((int)$u['id'],'checkout',$clientUuid,(int)$open['id'],$reconciled);
        $pdo->commit();return $reconciled;
      }
      Http::error('Ø¬Ù„Ø³Ù‡ Ø®Ø±ÙˆØ¬ Ù‚Ø§Ø¨Ù„ ØªØ·Ø¨ÛŒÙ‚ Ù†ÛŒØ³Øª.',409);
    }
    _attendance_save_reply((int)$u['id'],'checkout',$clientUuid,(int)$open['id'],$checkoutReply);
    $pdo->commit();
  }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  // Only the winning checkout creates a GPS work event. Replay/closed
  // acknowledgements return earlier and do not change calculated attendance.
  if (_gps_work_required()) {
    try { _gps_work_record_event((int)$u['id'], 'gps_on', $now, ['source'=>'attendance_checkout','attendance_id'=>(int)$open['id'],'interval_minutes'=>30]); }
    catch (Throwable $e) { error_log('GPS checkout verification event failed: '.$e->getMessage()); }
  }

  try {
    [$jy,$jm,$jd] = gregorian_to_jalali((int)date('Y',strtotime($open['check_in'])),(int)date('n',strtotime($open['check_in'])),(int)date('j',strtotime($open['check_in'])));
    $jdate = sprintf('%04d-%02d-%02d',$jy,$jm,$jd);
    $shift = _active_user_shift_assignment($u['id'], $jdate);
    $sessions = [['in'=>strtotime($open['check_in']),'out'=>strtotime($now),'gps_invalid'=>_gps_work_invalid_intervals((int)$u['id'],strtotime($open['check_in']),strtotime($now))]];
    $hol = ShiftCalc::effectiveHoliday($jdate);
    $w = $shift ? ShiftCalc::dayWork($shift,$jdate,null,$sessions,$hol) : ['worked'=>0,'expected'=>0,'overtime'=>0,'shortage'=>0,'surplus'=>0];
    Db::run("UPDATE staff_attendance SET calc_json=? WHERE id=?", [json_encode($w,JSON_UNESCAPED_UNICODE), $open['id']]);
  } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  try { _notify_attendance_action('checkout',(int)$u['id'],$open['line_id']??null,$open['method']??'gps',$outStation,$now); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  return $checkoutReply;
});

// ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª Ø¨Ø§ QR Code: ØªØ­ÙˆÛŒÙ„â€ŒØ¯Ù‡Ù†Ø¯Ù‡ ØªÙˆÚ©Ù† Ù…ÛŒâ€ŒØ³Ø§Ø²Ø¯ØŒ ØªØ­ÙˆÛŒÙ„â€ŒÚ¯ÛŒØ±Ù†Ø¯Ù‡ Ø§Ø³Ú©Ù† Ù…ÛŒâ€ŒÚ©Ù†Ø¯Ø› Ø®Ø±ÙˆØ¬ Ø§ÙˆÙ„ÛŒ Ùˆ ÙˆØ±ÙˆØ¯ Ø¯ÙˆÙ…ÛŒ Ø«Ø¨Øª Ù…ÛŒâ€ŒØ´ÙˆØ¯.
route('POST', '/api/my/shift-handover/start', function($p,$b,$u){
  _ensure_attendance_phase1_schema();
  _attendance_auto_close_stale((int)$u['id']);
  $pdo=Db::pdo();$pdo->beginTransaction();
  try{
  Db::one('SELECT id FROM users WHERE id=? FOR UPDATE',[(int)$u['id']]);
  $open = Db::one("SELECT id,line_id,check_in FROM staff_attendance WHERE user_id=? AND check_out IS NULL ORDER BY id DESC LIMIT 1", [$u['id']]);
  if (!$open) Http::error('Ø¨Ø±Ø§ÛŒ ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª Ø§Ø¨ØªØ¯Ø§ Ø¨Ø§ÛŒØ¯ Ø­Ø¶ÙˆØ± Ø¨Ø§Ø² Ø¯Ø§Ø´ØªÙ‡ Ø¨Ø§Ø´ÛŒØ¯.', 400);
  $token = bin2hex(random_bytes(24));
  $ttl = max(1, min(15, (int)($b['ttl_min'] ?? 5)));
  Db::run("DELETE FROM shift_handovers WHERE from_user_id=? AND status='pending'", [$u['id']]);
  $id = Db::insert("INSERT INTO shift_handovers(token,from_user_id,line_id,attendance_id,expires_at) VALUES(?,?,?,?,DATE_ADD(NOW(), INTERVAL $ttl MINUTE))", [$token,$u['id'],$open['line_id'],$open['id']]);
  $pdo->commit();
  }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  return ['ok'=>true,'id'=>$id,'token'=>$token,'qr'=>'SHIFT_HANDOVER:'.$token,'expires_min'=>$ttl,'line_id'=>$open['line_id'],'attendance_id'=>(int)$open['id']];
});
route('POST', '/api/my/shift-handover/accept', function($p,$b,$u){
  _ensure_attendance_phase1_schema();
  _attendance_auto_close_stale((int)$u['id']);
  $token = trim((string)($b['token'] ?? ''));
  $token = preg_replace('/^SHIFT_HANDOVER:/','',$token);
  if (!preg_match('/^[a-f0-9]{48}$/D',$token)) Http::error('Ú©Ø¯ ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.', 422);
  $h = Db::one("SELECT * FROM shift_handovers WHERE token=?", [$token]);
  if (!$h) Http::error('Ú©Ø¯ ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª Ù…Ù†Ù‚Ø¶ÛŒ ÛŒØ§ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.', 404);
  if ((int)$h['from_user_id'] === (int)$u['id']) Http::error('ØªØ­ÙˆÛŒÙ„â€ŒÚ¯ÛŒØ±Ù†Ø¯Ù‡ Ù†Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø¯ Ù‡Ù…Ø§Ù† ØªØ­ÙˆÛŒÙ„â€ŒØ¯Ù‡Ù†Ø¯Ù‡ Ø¨Ø§Ø´Ø¯.', 422);
  $pdo=Db::pdo();$pdo->beginTransaction();
  try{
  $userIds=[(int)$u['id'],(int)$h['from_user_id']];sort($userIds,SORT_NUMERIC);
  foreach($userIds as $uid){
    $person=Db::one('SELECT id,is_active FROM users WHERE id=? FOR UPDATE',[$uid]);
    if(!$person||(int)$person['is_active']!==1)Http::error('Ø­Ø³Ø§Ø¨ Ø·Ø±ÙÛŒÙ† ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª Ø¨Ø§ÛŒØ¯ ÙØ¹Ø§Ù„ Ø¨Ø§Ø´Ø¯.',403);
  }
  $h=Db::one('SELECT *,expires_at>=NOW() AS valid_now FROM shift_handovers WHERE token=? FOR UPDATE',[$token]);
  if(!$h)Http::error('Ú©Ø¯ ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª Ù…Ù†Ù‚Ø¶ÛŒ ÛŒØ§ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª.',404);
  if($h['status']==='accepted'&&(int)$h['to_user_id']===(int)$u['id']){
    $saved=Db::one('SELECT id,check_in,check_out,line_id FROM staff_attendance WHERE handover_id=? AND user_id=? ORDER BY id DESC LIMIT 1',[$h['id'],$u['id']]);
    if(!$saved)Http::error('Ù†ØªÛŒØ¬Ù‡ ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³ØªØ› Ø¨Ø§ Ù¾Ø´ØªÛŒØ¨Ø§Ù†ÛŒ ØªÙ…Ø§Ø³ Ø¨Ú¯ÛŒØ±ÛŒØ¯.',409);
    $pdo->commit();return ['ok'=>true,'checkin_id'=>(int)$saved['id'],'line_id'=>(int)$saved['line_id'],'check_in'=>$saved['check_in'],'replayed'=>true,'session_closed'=>!empty($saved['check_out'])];
  }
  if($h['status']!=='pending'||!(int)$h['valid_now'])Http::error('Ú©Ø¯ ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª Ù…Ù†Ù‚Ø¶ÛŒ ÛŒØ§ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ø´Ø¯Ù‡ Ø§Ø³Øª.',409);
  $handoverLineId=(int)($h['line_id']??0);
  if($handoverLineId<=0) Http::error('Ø®Ø· Ø­Ø¶ÙˆØ± ØªØ­ÙˆÛŒÙ„â€ŒØ´Ø¯Ù‡ Ù…Ø´Ø®Øµ Ù†ÛŒØ³ØªØ› Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø¹Ø§Ø¯ÛŒ Ø±Ø§ Ø§Ù†Ø¬Ø§Ù… Ø¯Ù‡ÛŒØ¯.',422);
  $checkinLineIds=user_checkin_line_ids($u);
  if(is_array($checkinLineIds) && !in_array($handoverLineId,array_map('intval',$checkinLineIds),true))
    Http::error('Ø¨Ø±Ø§ÛŒ Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø±ÙˆÛŒ Ø®Ø· ØªØ­ÙˆÛŒÙ„â€ŒØ´Ø¯Ù‡ Ù…Ø¬ÙˆØ² Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ù†Ø¯Ø§Ø±ÛŒØ¯.',403);
  $myOpen = Db::one("SELECT id FROM staff_attendance WHERE user_id=? AND check_out IS NULL ORDER BY id DESC LIMIT 1", [$u['id']]);
  if ($myOpen) Http::error('Ø´Ù…Ø§ ÛŒÚ© Ø­Ø¶ÙˆØ± Ø¨Ø§Ø² Ø¯Ø§Ø±ÛŒØ¯. Ø§Ø¨ØªØ¯Ø§ Ø®Ø±ÙˆØ¬ Ø®ÙˆØ¯ Ø±Ø§ Ø«Ø¨Øª Ú©Ù†ÛŒØ¯.', 400);
  $source=Db::one('SELECT id,user_id,line_id,check_in,check_out FROM staff_attendance WHERE id=? FOR UPDATE',[$h['attendance_id']]);
  if(!$source||$source['check_out']!==null||(int)$source['user_id']!==(int)$h['from_user_id']||(int)$source['line_id']!==$handoverLineId)
    Http::error('Ø­Ø¶ÙˆØ± ØªØ­ÙˆÛŒÙ„â€ŒØ¯Ù‡Ù†Ø¯Ù‡ Ø¨Ø³ØªÙ‡ ÛŒØ§ ØªØºÛŒÛŒØ± Ú©Ø±Ø¯Ù‡ Ø§Ø³ØªØ› Ú©Ø¯ ØªØ§Ø²Ù‡ Ø¨Ø³Ø§Ø²ÛŒØ¯.',409);
  [$lat,$lng] = validGeo($b['lat'] ?? null, $b['lng'] ?? null);
  $station = _station_name_at($lat,$lng,$checkinLineIds);
  $eventAt=(string)Db::one('SELECT NOW() AS event_at')['event_at'];
  if(strtotime($eventAt)<strtotime($source['check_in']))Http::error('Ø²Ù…Ø§Ù† Ø­Ø¶ÙˆØ± ØªØ­ÙˆÛŒÙ„â€ŒØ¯Ù‡Ù†Ø¯Ù‡ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª.',409);
  _attendance_checkin_traffic((int)$u['id'],$eventAt);
  _attendance_checkout_traffic((int)$source['user_id'],$eventAt,$source['check_in']);
  $closed=Db::run("UPDATE staff_attendance SET check_out=?, out_lat=?, out_lng=?, out_station=?, handover_id=? WHERE id=? AND check_out IS NULL", [$eventAt,$lat,$lng,$station,$h['id'],$h['attendance_id']]);
  if($closed->rowCount()!==1)Http::error('Ø­Ø¶ÙˆØ± ØªØ­ÙˆÛŒÙ„â€ŒØ¯Ù‡Ù†Ø¯Ù‡ ØªØºÛŒÛŒØ± Ú©Ø±Ø¯Ù‡ Ø§Ø³ØªØ› Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ù†ÛŒØ¯.',409);
  $newId = Db::insert("INSERT INTO staff_attendance(user_id,line_id,method,check_in,in_lat,in_lng,in_station,handover_id) VALUES(?,?,?,?,?,?,'ØªØ­ÙˆÛŒÙ„ Ø´ÛŒÙØª',?)", [$u['id'],$handoverLineId,'handover_qr',$eventAt,$lat,$lng,$h['id']]);
  Db::run("UPDATE shift_handovers SET status='accepted', to_user_id=?, accepted_at=? WHERE id=?", [$u['id'],$eventAt,$h['id']]);
  $pdo->commit();
  }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  return ['ok'=>true,'checkin_id'=>$newId,'line_id'=>(int)$h['line_id'],'check_in'=>$eventAt];
});

route('GET', '/api/my/work-timer', function($p,$b,$u){
  _ensure_attendance_phase1_schema();
  $autoClosed = _attendance_auto_close_stale((int)$u['id']);
  return WorkReportReadScope::run(static function()use($u,$autoClosed){

  // ØªØ§ÛŒÙ…Ø± Ø±ÙˆØ²Ø§Ù†Ù‡ Ø¨Ø± Ø§Ø³Ø§Ø³ Ù…Ø¬Ù…ÙˆØ¹ Ù‡Ù…Ù‡Ù” Ø¨Ø§Ø²Ù‡â€ŒÙ‡Ø§ÛŒ Ø­Ø¶ÙˆØ± Ù‡Ù…Ø§Ù† Ø±ÙˆØ² Ø§Ø³ØªØ›
  // Ø¨Ù†Ø§Ø¨Ø±Ø§ÛŒÙ† Ø®Ø±ÙˆØ¬ Ùˆ ÙˆØ±ÙˆØ¯ Ù…Ø¬Ø¯Ø¯ Ø¯Ø± Ù…ÛŒØ§Ù†Ù‡Ù” Ø±ÙˆØ²ØŒ Ø²Ù…Ø§Ù† Ù‚Ø¨Ù„ÛŒ Ø±Ø§ Ø§Ø² Ø¨ÛŒÙ† Ù†Ù…ÛŒâ€ŒØ¨Ø±Ø¯.
  [$gy,$gm,$gd] = [(int)date('Y'), (int)date('n'), (int)date('j')];
  [$jy,$jm,$jd] = gregorian_to_jalali($gy,$gm,$gd);
  $jdate = sprintf('%04d-%02d-%02d',$jy,$jm,$jd);

  // Ø§Ø¨ØªØ¯Ø§ Ø¬Ù„Ø³Ù‡Ù” Ø¨Ø§Ø² ÙØ¹Ù„ÛŒ Ø±Ø§ Ø¨Ø¹Ø¯ Ø§Ø² Ú©Ù†ØªØ±Ù„ Ø³Ù‚Ù Û±Û´ Ø³Ø§Ø¹Øª Ø¯ÙˆØ¨Ø§Ø±Ù‡ Ø¨Ø®ÙˆØ§Ù†.
  $open = Db::one("SELECT id,line_id,check_in,check_out FROM staff_attendance WHERE user_id=? AND check_out IS NULL ORDER BY id DESC LIMIT 1", [$u['id']]);
  $rows = _attendance_rows_for_jdate((int)$u['id'], $jdate);

  $workedSec = 0;
  $completedSec = 0;
  $openElapsedSec = 0;
  foreach ($rows as $row) {
    $inTs = strtotime($row['check_in'] ?? '');
    if ($inTs === false) continue;
    $outTs = !empty($row['check_out']) ? strtotime($row['check_out']) : time();
    if ($outTs === false || $outTs <= $inTs) continue;
    $startTs = strtotime($row['_clip_start'] ?? '1970-01-01 00:00:00');
    $endTs = strtotime($row['_clip_end'] ?? '2999-01-01 00:00:00');
    $segIn = max($inTs, $startTs ?: $inTs);
    $segOut = min($outTs, $endTs ?: $outTs);
    $sec = max(0, $segOut - $segIn);
    foreach (($row['_work_invalid'] ?? $row['_gps_invalid'] ?? []) as $bad) {
      $badFrom=(int)($bad[0]??0); $badTo=(int)($bad[1]??0);
      if ($badTo>$badFrom) $sec -= max(0,min($segOut,$badTo)-max($segIn,$badFrom));
    }
    $sec=max(0,$sec);
    $workedSec += $sec;
    if (empty($row['check_out'])) $openElapsedSec += $sec;
    else $completedSec += $sec;
  }

  $role=_user_role_title($u['id']);
  $shift = _active_user_shift_assignment($u['id'], $jdate);
  $dayRow=($shift&&($shift['type']??'')==='advanced')?_shift_day_row($shift['shift_id']??$shift['id'],$jdate):null;
  $dayConfig=ShiftCalc::parseJson($dayRow['day_config']??null);
  $cap = !$shift?0:(($shift['type']??'')==='auto'?ShiftCalc::roleOtCap($shift):max(0,(int)($dayConfig['daily_ot']??$shift['daily_ot_cap']??27)));
  $expected = !$shift?0:((($shift['type']??'')==='auto')?(ShiftCalc::isFriday($jdate)||ShiftCalc::effectiveHoliday($jdate)?0:(int)($shift['auto_expected_min']??453)):max(0,(int)ShiftCalc::expectedMinutes($shift,$jdate,$dayRow)));

  $elapsedSec = (int)$workedSec;
  $elapsed = (int)floor($elapsedSec/60);
  $remain=max(0,$expected-$elapsed);
  $ot=$shift?max(0,min(max(0,$elapsed-$expected),$cap)):0;
  $surplus=$shift?max(0,$elapsed-$expected-$cap):0;
  $phase = !$shift?'unassigned':($remain>0 ? 'duty' : ($ot<$cap ? 'overtime' : 'surplus'));
  $checkInTs = $open ? strtotime($open['check_in']) : null;

  return [
    'open'=>$open,'auto_closed'=>$autoClosed ? true : false,'auto_closed_at'=>$autoClosed['check_out'] ?? null,'auto_close_reason'=>$autoClosed['reason'] ?? null,
    'gps_work_required'=>_gps_work_required(),
    'role_title'=>$role['title']??'','shift_title'=>$shift['title']??'',
    'expected_min'=>$expected,'ot_cap_min'=>$cap,'elapsed_min'=>$elapsed,'elapsed_sec'=>$elapsedSec,
    'worked_min'=>$elapsed,'worked_sec'=>$elapsedSec,'completed_min'=>(int)floor($completedSec/60),'completed_sec'=>(int)$completedSec,
    'open_elapsed_sec'=>(int)$openElapsedSec,'session_count'=>count($rows),
    'remaining_min'=>$remain,'overtime_min'=>$ot,'surplus_min'=>$surplus,'phase'=>$phase,
    'jdate'=>$jdate,'server_now'=>date('c'),'server_now_ts'=>time(),'check_in_ts'=>$checkInTs,'check_in_at'=>$open['check_in']??null,
    'night_start'=>$shift['night_start']??'22:00','night_end'=>$shift['night_end']??'06:00','next_sync_sec'=>60
  ];
  });
});

// ØªØ§Ø±ÛŒØ®Ú†Ù‡Ù” Ø«Ø¨Øª Ø­Ø¶ÙˆØ± Ø´Ø®ØµÛŒ
route('GET', '/api/my/attendance-history', fn($p,$b,$u) => Db::all(
  "SELECT sa.id, sa.check_in, sa.check_out, sa.method,
          l.code line,
          l.code in_line,
          lo.code out_line
   FROM staff_attendance sa
   LEFT JOIN `lines` l ON l.id=sa.line_id
   LEFT JOIN `lines` lo ON lo.id=sa.out_line_id
   WHERE sa.user_id=? ORDER BY sa.id DESC LIMIT 60", [$u['id']]));

// ==================== Ø³ÛŒØ§Ø³Øª Ú©Ø§Ø±ÛŒ (Ù…Ø¯Ù„ ÙÛŒÙ†ØªÙˆ) ====================
function _ensure_work_policies(){
  try {
    Db::run("CREATE TABLE IF NOT EXISTS work_policies (id INT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(200) NOT NULL, description TEXT NULL, apply_time_limit_on_approve TINYINT(1) NOT NULL DEFAULT 0, config JSON NULL, is_active TINYINT(1) NOT NULL DEFAULT 1, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    if (!Db::one("SHOW COLUMNS FROM users WHERE Field='work_policy_id'")) Db::run("ALTER TABLE users ADD COLUMN work_policy_id INT NULL");
    if (!Db::one("SHOW COLUMNS FROM users WHERE Field='leave_balance_start_min'")) Db::run("ALTER TABLE users ADD COLUMN leave_balance_start_min INT NOT NULL DEFAULT 0");
  } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
}

// ÙÙ‡Ø±Ø³Øª Ø³ÛŒØ§Ø³Øªâ€ŒÙ‡Ø§ÛŒ Ú©Ø§Ø±ÛŒ
route('GET', '/api/admin/work-policies', function($p,$b,$u){
  _ensure_work_policies();
  return Db::all("SELECT wp.*, (SELECT COUNT(*) FROM users WHERE work_policy_id=wp.id AND is_active=1) user_count FROM work_policies wp ORDER BY wp.is_active DESC, wp.id DESC");
}, false, ADMIN);

// ÛŒÚ© Ø³ÛŒØ§Ø³Øª Ú©Ø§Ø±ÛŒ
route('GET', '/api/admin/work-policies/{id}', function($p,$b,$u){
  _ensure_work_policies();
  $wp = Db::one("SELECT * FROM work_policies WHERE id=?", [(int)$p['id']]);
  if (!$wp) Http::error('ÛŒØ§ÙØª Ù†Ø´Ø¯', 404);
  $wp['config'] = $wp['config'] ? json_decode($wp['config'], true) : null;
  return $wp;
}, false, ADMIN);

// Ø³Ø§Ø®Øª/ÙˆÛŒØ±Ø§ÛŒØ´ Ø³ÛŒØ§Ø³Øª Ú©Ø§Ø±ÛŒ
route('POST', '/api/admin/work-policies', function($p,$b,$u){
  _ensure_work_policies();
  $title = trim($b['title'] ?? '');
  if ($title === '') Http::error('Ù†Ø§Ù… Ø³ÛŒØ§Ø³Øª Ú©Ø§Ø±ÛŒ Ø§Ù„Ø²Ø§Ù…ÛŒ Ø§Ø³Øª', 422);
  $desc = trim($b['description'] ?? '') ?: null;
  $applyLimit = !empty($b['apply_time_limit_on_approve']) ? 1 : 0;
  $config = isset($b['config']) ? json_encode($b['config'], JSON_UNESCAPED_UNICODE) : null;
  $active = isset($b['is_active']) ? (int)!!$b['is_active'] : 1;
  $options=is_array($b['config']['request_options']??null)?$b['config']['request_options']:[];
  $target=$active?_req_specific_approver($options):null;
  $pdo=Db::pdo();$pdo->beginTransaction();
  try{
    if(!empty($b['id'])){
      $id=(int)$b['id'];
      Db::run("UPDATE work_policies SET title=?, description=?, apply_time_limit_on_approve=?, config=?, is_active=? WHERE id=?",[$title,$desc,$applyLimit,$config,$active,$id]);
    }else{
      $id=Db::insert("INSERT INTO work_policies(title,description,apply_time_limit_on_approve,config,is_active) VALUES(?,?,?,?,?)",[$title,$desc,$applyLimit,$config,$active]);
    }
    $moved=$active&&$target!==null?_req_transfer_pending_policy($id,$target):0;
    $pdo->commit();
  }catch(Throwable $error){if($pdo->inTransaction())$pdo->rollBack();throw $error;}
  return ['id'=>$id,'reassigned_pending'=>$moved];
}, false, ADMIN);

// Ø­Ø°Ù Ø³ÛŒØ§Ø³Øª Ú©Ø§Ø±ÛŒ
route('DELETE', '/api/admin/work-policies/{id}', function($p,$b,$u){
  _ensure_work_policies();
  Db::run("UPDATE users SET work_policy_id=NULL WHERE work_policy_id=?", [(int)$p['id']]);
  Db::run("DELETE FROM work_policies WHERE id=?", [(int)$p['id']]);
  return ['ok'=>true];
}, false, ADMIN);

// ØªØ®ØµÛŒØµ Ø³ÛŒØ§Ø³Øª Ú©Ø§Ø±ÛŒ Ø¨Ù‡ Ú©Ø§Ø±Ø¨Ø±Ø§Ù† (Ø¢Ø±Ø§ÛŒÙ‡â€ŒØ§ÛŒ Ø§Ø² user_id)
route('POST', '/api/admin/work-policies/{id}/assign', function($p,$b,$u){
  _ensure_work_policies();
  $ids = $b['user_ids'] ?? [];
  if (!is_array($ids) || !count($ids)) Http::error('Ú©Ø§Ø±Ø¨Ø±ÛŒ Ø§Ù†ØªØ®Ø§Ø¨ Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª', 422);
  $pid = (int)$p['id'];
  $policy=Db::one('SELECT * FROM work_policies WHERE id=?',[$pid]);
  if(!$policy)Http::error('Ø³ÛŒØ§Ø³Øª Ú©Ø§Ø±ÛŒ ÛŒØ§ÙØª Ù†Ø´Ø¯',404);
  $cfg=is_array($policy['config'])?$policy['config']:json_decode((string)$policy['config'],true);
  $options=is_array($cfg['request_options']??null)?$cfg['request_options']:[];
  $target=!empty($policy['is_active'])?_req_specific_approver($options):null;
  $pdo=Db::pdo();$pdo->beginTransaction();
  try{
    foreach($ids as $uid)Db::run("UPDATE users SET work_policy_id=? WHERE id=?",[$pid,(int)$uid]);
    $moved=$target!==null?_req_transfer_pending_policy($pid,$target):0;
    $pdo->commit();
  }catch(Throwable $error){if($pdo->inTransaction())$pdo->rollBack();throw $error;}
  return ['ok'=>true,'count'=>count($ids),'reassigned_pending'=>$moved];
}, false, ADMIN);

// Ù…Ø§Ù†Ø¯Ù‡ Ù…Ø±Ø®ØµÛŒ Ø§Ø¨ØªØ¯Ø§ÛŒ Ø¯ÙˆØ±Ù‡ (Ø¢Ø±Ø§ÛŒÙ‡â€ŒØ§ÛŒ Ø§Ø² {user_id, minutes})
// ÙÙ‡Ø±Ø³Øª Ù¾Ø±Ø³Ù†Ù„ Ø¨Ø§ Ù…Ø§Ù†Ø¯Ù‡Ù” Ù…Ø±Ø®ØµÛŒ Ø§Ø³ØªØ­Ù‚Ø§Ù‚ÛŒ Ø§Ø¨ØªØ¯Ø§ÛŒ Ø¯ÙˆØ±Ù‡ (Ø¨Ø±Ø§ÛŒ Ú¯Ø±ÛŒØ¯)
route('GET', '/api/admin/leave-balance-init', function($p,$b,$u){
  try { if (!Db::one("SHOW COLUMNS FROM users WHERE Field='leave_balance_start_min'")) Db::run("ALTER TABLE users ADD COLUMN leave_balance_start_min INT NOT NULL DEFAULT 0"); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  return Db::all("SELECT u.id, CONCAT(u.first_name,' ',u.last_name) name, r.title role_title, COALESCE(u.leave_balance_start_min,0) minutes
    FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.is_active=1 ORDER BY r.level DESC, u.last_name");
}, false, ADMIN);

route('POST', '/api/admin/leave-balance-init', function($p,$b,$u){
  _ensure_work_policies();
  $items = $b['items'] ?? [];
  if (!is_array($items)) Http::error('Ø¯Ø§Ø¯Ù‡ Ù†Ø§Ù…Ø¹ØªØ¨Ø±', 422);
  foreach ($items as $it) {
    if (!isset($it['user_id'])) continue;
    Db::run("UPDATE users SET leave_balance_start_min=? WHERE id=?", [(int)($it['minutes'] ?? 0), (int)$it['user_id']]);
  }
  return ['ok'=>true, 'count'=>count($items)];
}, false, ADMIN);

// ==================== Ø³ÛŒØ³ØªÙ… Ø´ÛŒÙØª Ú©Ø§Ø±ÛŒ ====================
// ÙÙ‡Ø±Ø³Øª Ø´ÛŒÙØªâ€ŒÙ‡Ø§
function _ensure_user_shifts_schema(){
  Db::run("CREATE TABLE IF NOT EXISTS user_shifts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    shift_id INT NOT NULL,
    from_jdate VARCHAR(10) NULL,
    to_jdate VARCHAR(10) NULL,
    UNIQUE KEY uq_us (user_id),
    INDEX idx_us_shift (shift_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  foreach(['from_jdate','to_jdate'] as $column){
    if(!Db::one("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='user_shifts' AND COLUMN_NAME=?",[$column]))
      Db::run("ALTER TABLE user_shifts ADD COLUMN `$column` VARCHAR(10) NULL");
  }
}
function _is_smart_substitute_shift(array $shift): bool {
  return ($shift['type']??'')==='advanced' && !empty(ShiftCalc::parseJson($shift['advanced']??null)['smart_substitute']);
}
function _smart_substitute_shift(int $uid,array $definition): array {
  $auto=_auto_shift_for_user($uid);
  $auto['title']=$definition['title']??'Ø´ÛŒÙØª Ù‡ÙˆØ´Ù…Ù†Ø¯ Ù†ÛŒØ±ÙˆÛŒ Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ†';
  $auto['is_smart_substitute']=1;
  $auto['assignment_shift_id']=(int)($definition['shift_id']??$definition['id']??0);
  return $auto;
}
function _shift_definition_payload(int $id): array {
  $shift=Db::one('SELECT * FROM shifts WHERE id=?',[$id]);
  if(!$shift)Http::error('Ø´ÛŒÙØª ÛŒØ§ÙØª Ù†Ø´Ø¯',404);
  // Weekly day keys are numeric; keep them as a JSON object instead of a list.
  $shift['weekly']=(object)ShiftCalc::parseJson($shift['weekly']??null);
  $shift['advanced']=($shift['advanced']??null)===null?null:ShiftCalc::parseJson($shift['advanced']);
  $shift['days']=Db::all('SELECT jdate,segments,is_off,day_config FROM shift_days WHERE shift_id=? ORDER BY jdate',[$id]);
  foreach($shift['days'] as &$day){
    $day['segments']=ShiftCalc::parseJson($day['segments']??null);
    $day['day_config']=($day['day_config']??null)===null?null:ShiftCalc::parseJson($day['day_config']);
    $day['is_off']=(bool)($day['is_off']??false);
  }
  unset($day);
  return $shift;
}
route('GET', '/api/admin/shifts', function($p,$b,$u){
  $rows=Db::all("SELECT id,title,type,weekly,float_minutes,allow_offday,daily_ot_cap,monthly_ot_cap,night_calc,friday_calc,holiday_calc,advanced,is_active
    FROM shifts WHERE is_active=1 ORDER BY id DESC");
  foreach($rows as &$shift){
    $shift['weekly']=(object)ShiftCalc::parseJson($shift['weekly']??null);
    $shift['advanced']=($shift['advanced']??null)===null?null:ShiftCalc::parseJson($shift['advanced']);
  }
  unset($shift);
  return $rows;
}, false, ADMIN);

// Explicit admin action; idempotent and serialized, no automatic personnel changes.
function _ensure_smart_substitute_definition(): array {
  $lock='khatyar:smart-substitute-shift';
  if((int)(Db::one('SELECT GET_LOCK(?,8) AS ok',[$lock])['ok']??0)!==1)Http::error('ØªØ¹Ø±ÛŒÙ Ø´ÛŒÙØª Ø¯Ø± Ø­Ø§Ù„ Ø§Ù†Ø¬Ø§Ù… Ø§Ø³ØªØ› Ø¯ÙˆØ¨Ø§Ø±Ù‡ ØªÙ„Ø§Ø´ Ú©Ù†ÛŒØ¯',409);
  try{
    foreach(Db::all("SELECT id,title,type,advanced FROM shifts WHERE is_active=1 AND type='advanced' ORDER BY id") as $row)
      if(_is_smart_substitute_shift($row))return ['id'=>(int)$row['id'],'created'=>false];
    $id=Db::insert("INSERT INTO shifts(title,type,advanced,allow_offday,night_calc,friday_calc,holiday_calc,is_active) VALUES(?,'advanced',?,1,1,1,1,1)",['Ø´ÛŒÙØª Ù‡ÙˆØ´Ù…Ù†Ø¯ Ù†ÛŒØ±ÙˆÛŒ Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ†',json_encode(['smart_substitute'=>true])]);
    return ['id'=>$id,'created'=>true];
  }finally{Db::one('SELECT RELEASE_LOCK(?) AS ok',[$lock]);}
}
route('POST','/api/admin/shifts/smart-substitute',fn($p,$b,$u)=>_ensure_smart_substitute_definition(),false,ADMIN);

// ÛŒÚ© Ø´ÛŒÙØª + Ø±ÙˆØ²Ù‡Ø§ÛŒ Ù¾ÛŒØ´Ø±ÙØªÙ‡â€ŒØ§Ø´
route('GET', '/api/admin/shifts/{id}', function($p,$b,$u){
  return _shift_definition_payload((int)$p['id']);
}, false, ADMIN);

// Ø³Ø§Ø®Øª/ÙˆÛŒØ±Ø§ÛŒØ´ Ø´ÛŒÙØª
route('POST', '/api/admin/shifts', function($p,$b,$u){
  try { if (!Db::one("SHOW COLUMNS FROM shifts WHERE Field='advanced'")) Db::run("ALTER TABLE shifts ADD COLUMN advanced JSON NULL"); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  $weekly = isset($b['weekly']) ? json_encode((object)$b['weekly'], JSON_UNESCAPED_UNICODE) : null;
  $advanced = isset($b['advanced']) ? json_encode($b['advanced'], JSON_UNESCAPED_UNICODE) : null;
  $id = Db::insert("INSERT INTO shifts(title,type,weekly,float_minutes,allow_offday,daily_ot_cap,monthly_ot_cap,night_calc,friday_calc,holiday_calc,advanced)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)",
    [$b['title'] ?? 'Ø´ÛŒÙØª', $b['type'] ?? 'simple', $weekly, $b['float_minutes'] ?? null,
     !empty($b['allow_offday'])?1:0, $b['daily_ot_cap'] ?? null, $b['monthly_ot_cap'] ?? null,
     isset($b['night_calc'])?(!empty($b['night_calc'])?1:0):1,
     isset($b['friday_calc'])?(!empty($b['friday_calc'])?1:0):1,
     isset($b['holiday_calc'])?(!empty($b['holiday_calc'])?1:0):1, $advanced]);
  return ['id'=>$id];
}, false, ADMIN);

route('PUT', '/api/admin/shifts/{id}', function($p,$b,$u){
  $definition=Db::one('SELECT type,advanced FROM shifts WHERE id=?',[(int)$p['id']]);
  if(!$definition)Http::error('Ø´ÛŒÙØª ÛŒØ§ÙØª Ù†Ø´Ø¯',404);
  if($definition&&_is_smart_substitute_shift($definition))Http::error('Ø´ÛŒÙØª Ù‡ÙˆØ´Ù…Ù†Ø¯ Ø³ÛŒØ³ØªÙ…ÛŒ Ø§Ø³Øª Ùˆ Ù‚Ø§Ø¨Ù„ ÙˆÛŒØ±Ø§ÛŒØ´ Ø¯Ø³ØªÛŒ Ù†ÛŒØ³Øª',422);
  foreach(['weekly','advanced'] as $jsonField)
    if(array_key_exists($jsonField,$b)&&!is_array($b[$jsonField]))Http::error('Ø³Ø§Ø®ØªØ§Ø± Ø¨Ø±Ù†Ø§Ù…Ù‡ Ø´ÛŒÙØª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  try { if (!Db::one("SHOW COLUMNS FROM shifts WHERE Field='advanced'")) Db::run("ALTER TABLE shifts ADD COLUMN advanced JSON NULL"); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  $f=[]; $v=[];
  foreach (['title','type','float_minutes','allow_offday','daily_ot_cap','monthly_ot_cap','night_calc','friday_calc','holiday_calc'] as $k)
    if (array_key_exists($k,$b)) { $f[]="$k=?"; $v[]= is_bool($b[$k])?(int)$b[$k]:$b[$k]; }
  if (array_key_exists('weekly',$b)) { $f[]="weekly=?"; $v[]=json_encode((object)$b['weekly'], JSON_UNESCAPED_UNICODE); }
  if (array_key_exists('advanced',$b)) { $f[]="advanced=?"; $v[]=json_encode($b['advanced'], JSON_UNESCAPED_UNICODE); }
  if ($f) { $v[]=(int)$p['id']; Db::run("UPDATE shifts SET ".implode(',',$f)." WHERE id=?", $v); }
  return _shift_definition_payload((int)$p['id']);
}, false, ADMIN);

route('DELETE', '/api/admin/shifts/{id}', function($p,$b,$u){
  $definition=Db::one('SELECT type,advanced FROM shifts WHERE id=?',[(int)$p['id']]);
  if($definition&&_is_smart_substitute_shift($definition))Http::error('Ø´ÛŒÙØª Ù‡ÙˆØ´Ù…Ù†Ø¯ Ø³ÛŒØ³ØªÙ…ÛŒ Ù‚Ø§Ø¨Ù„ Ø­Ø°Ù Ù†ÛŒØ³Øª',422);
  Db::run("UPDATE shifts SET is_active=0 WHERE id=?", [$p['id']]); return ['ok'=>true];
}, false, ADMIN);

// Ø°Ø®ÛŒØ±Ù‡Ù” Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø´ÛŒÙØª Ù¾ÛŒØ´Ø±ÙØªÙ‡ (Ø¢Ø±Ø§ÛŒÙ‡â€ŒØ§ÛŒ Ø§Ø² {jdate,segments,is_off,day_config})
route('POST', '/api/admin/shifts/{id}/days', function($p,$b,$u){
  $definition=Db::one('SELECT type,advanced FROM shifts WHERE id=?',[(int)$p['id']]);
  if($definition&&_is_smart_substitute_shift($definition))Http::error('Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø´ÛŒÙØª Ù‡ÙˆØ´Ù…Ù†Ø¯ Ø§Ø² ØªØ®ØµÛŒØµâ€ŒÙ‡Ø§ÛŒ Ù‚Ø·Ø¹ÛŒ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯',422);
  try { if (!Db::one("SHOW COLUMNS FROM shift_days WHERE Field='day_config'")) Db::run("ALTER TABLE shift_days ADD COLUMN day_config JSON NULL"); } catch (\Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
  $days = $b['days'] ?? [];
  $deleted = $b['deleted_dates'] ?? [];
  if (!is_array($days)||!is_array($deleted)) Http::error('Ø¯Ø§Ø¯Ù‡ Ù†Ø§Ù…Ø¹ØªØ¨Ø±', 400);
  foreach (array_merge(array_column($days,'jdate'),$deleted) as $date) {
    if(!is_string($date)||!preg_match('/^1[34]\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/',$date))Http::error('ØªØ§Ø±ÛŒØ® Ø´ÛŒÙØª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  }
  // Validate directional clocks before writing any date, including bulk copies.
  foreach($days as $d){
    if(!is_array($d)||(isset($d['segments'])&&!is_array($d['segments'])))Http::error('Ù‚Ø·Ø¹Ù‡ Ø´ÛŒÙØª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
    foreach(($d['segments']??[]) as $segment){
      if(!is_array($segment))Http::error('Ù‚Ø·Ø¹Ù‡ Ø´ÛŒÙØª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
      foreach(['es','ls','ee','le'] as $key){
        $value=$segment[$key]??null;
        if($value!==null&&$value!==''&&(!is_string($value)||!preg_match('/^(?:[0-3]?\d|4[0-7]):[0-5]\d(?::[0-5]\d)?$/D',$value)))
          Http::error('Ø³Ø§Ø¹Øª Ø¨Ø§Ø²Ù‡ ÙˆØ±ÙˆØ¯ ÛŒØ§ Ø®Ø±ÙˆØ¬ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
      }
    }
  }
  $pdo=Db::pdo();$pdo->beginTransaction();
  try {
  foreach ($days as $d) {
    if (empty($d['jdate'])) continue;
    $seg = isset($d['segments']) ? json_encode($d['segments'], JSON_UNESCAPED_UNICODE) : null;
    $off = !empty($d['is_off']) ? 1 : 0;
    $dc = isset($d['day_config']) ? json_encode($d['day_config'], JSON_UNESCAPED_UNICODE) : null;
    Db::run("INSERT INTO shift_days(shift_id,jdate,segments,is_off,day_config) VALUES(?,?,?,?,?)
             ON DUPLICATE KEY UPDATE segments=VALUES(segments), is_off=VALUES(is_off), day_config=VALUES(day_config)",
      [$p['id'], $d['jdate'], $seg, $off, $dc]);
  }
  foreach (array_unique($deleted) as $jdate) Db::run('DELETE FROM shift_days WHERE shift_id=? AND jdate=?',[(int)$p['id'],$jdate]);
  $pdo->commit();
  }catch(\Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
  return ['ok'=>true, 'count'=>count($days), 'deleted'=>count(array_unique($deleted))];
}, false, ADMIN);

// Ø­Ø°Ù ÛŒÚ© Ø±ÙˆØ² Ø´ÛŒÙØª
route('DELETE', '/api/admin/shifts/{id}/days/{jdate}', function($p,$b,$u){
  Db::run("DELETE FROM shift_days WHERE shift_id=? AND jdate=?", [$p['id'], $p['jdate']]);
  return ['ok'=>true];
}, false, ADMIN);

// ØªØ®ØµÛŒØµ Ø´ÛŒÙØª Ø¨Ù‡ Ú©Ø§Ø±Ø¨Ø±
route('GET', '/api/admin/user-shifts', function($p,$b,$u){
  _ensure_user_shifts_schema();
  return Db::all("SELECT us.user_id, us.shift_id, s.title, s.type, us.from_jdate, us.to_jdate
    FROM user_shifts us LEFT JOIN shifts s ON s.id=us.shift_id");
}, false, ADMIN);
route('POST', '/api/admin/user-shifts', function($p,$b,$u){
  _ensure_user_shifts_schema();
  _ensure_role_work_rules();
  $uid=(int)($b['user_id']??0); $sid=(int)($b['shift_id']??0);
  if (!$uid||$sid<0) Http::error('Ú©Ø§Ø±Ø¨Ø± Ùˆ Ø´ÛŒÙØª Ø±Ø§ Ù…Ø´Ø®Øµ Ú©Ù†ÛŒØ¯',400);
  if($sid>0){
    $definition=Db::one('SELECT id,type,advanced FROM shifts WHERE id=? AND is_active=1',[$sid]);
    if(!$definition)Http::error('Ø´ÛŒÙØª Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª',422);
    if(_is_smart_substitute_shift($definition)&&!Db::one('SELECT id FROM users WHERE id=? AND is_active=1 AND can_be_substitute=1',[$uid]))
      Http::error('Ø´ÛŒÙØª Ù‡ÙˆØ´Ù…Ù†Ø¯ ÙÙ‚Ø· Ø¨Ø±Ø§ÛŒ Ù†ÛŒØ±ÙˆÛŒ Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ† ÙØ¹Ø§Ù„ Ù‚Ø§Ø¨Ù„ ØªØ®ØµÛŒØµ Ø§Ø³Øª',422);
  }
  $from = trim((string)($b['from_jdate']??'')); $to = trim((string)($b['to_jdate']??''));
  $from = $from!=='' ? str_replace('/','-',$from) : null;
  $to = $to!=='' ? str_replace('/','-',$to) : null;
  if ($from && !preg_match('/^\d{4}-\d{2}-\d{2}$/',$from)) Http::error('ØªØ§Ø±ÛŒØ® Ø´Ø±ÙˆØ¹ ØªØ®ØµÛŒØµ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  if ($to && !preg_match('/^\d{4}-\d{2}-\d{2}$/',$to)) Http::error('ØªØ§Ø±ÛŒØ® Ù¾Ø§ÛŒØ§Ù† ØªØ®ØµÛŒØµ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  if ($from && $to && strcmp($to,$from)<0) Http::error('ØªØ§Ø±ÛŒØ® Ù¾Ø§ÛŒØ§Ù† Ù†Ø¨Ø§ÛŒØ¯ Ù‚Ø¨Ù„ Ø§Ø² ØªØ§Ø±ÛŒØ® Ø´Ø±ÙˆØ¹ Ø¨Ø§Ø´Ø¯',422);
  // user_shifts has UNIQUE(user_id): assigning a different shift replaces the existing
  // assignment atomically. The former overlap check incorrectly rejected every edit.
  $previous = Db::one("SELECT shift_id,from_jdate,to_jdate FROM user_shifts WHERE user_id=?", [$uid]);
  Db::run("INSERT INTO user_shifts(user_id,shift_id,from_jdate,to_jdate) VALUES(?,?,?,?)
           ON DUPLICATE KEY UPDATE shift_id=VALUES(shift_id), from_jdate=VALUES(from_jdate), to_jdate=VALUES(to_jdate)",
    [$uid,$sid,$from,$to]);
  try { Db::run("INSERT INTO shift_assignment_audit(user_id,shift_id,from_jdate,to_jdate,action,actor_id,note) VALUES(?,?,?,?,?,?,?)", [$uid,$sid,$from,$to,'assign',$u['id']??null,$b['note']??null]); } catch (Throwable $e) {}
  return ['ok'=>true];
}, false, ADMIN);
route('DELETE', '/api/admin/user-shifts/{id}', function($p,$b,$u){
  _ensure_user_shifts_schema();
  _ensure_role_work_rules();
  $old = Db::one("SELECT * FROM user_shifts WHERE user_id=?", [$p['id']]);
  Db::run("DELETE FROM user_shifts WHERE user_id=?", [$p['id']]);
  if ($old) { try { Db::run("INSERT INTO shift_assignment_audit(user_id,shift_id,from_jdate,to_jdate,action,actor_id,note) VALUES(?,?,?,?,?,?,?)", [$p['id'],$old['shift_id']??null,$old['from_jdate']??null,$old['to_jdate']??null,'delete',$u['id']??null,$b['note']??null]); } catch (Throwable $e) {} }
  return ['ok'=>true];
}, false, ADMIN);

// ØªØ¹Ø·ÛŒÙ„Ø§Øª Ø±Ø³Ù…ÛŒ
route('GET', '/api/admin/holidays', fn($p,$b,$u) => Db::all("SELECT jdate,title FROM holidays ORDER BY jdate"), false, ADMIN);
route('POST', '/api/admin/holidays', function($p,$b,$u){
  // Ù¾Ø°ÛŒØ±Ø´ ÛŒÚ© ÛŒØ§ Ú†Ù†Ø¯ ØªØ¹Ø·ÛŒÙ„ÛŒ
  $items = isset($b['items']) && is_array($b['items']) ? $b['items'] : [['jdate'=>$b['jdate']??null,'title'=>$b['title']??null]];
  $n=0;
  foreach ($items as $it) { if (empty($it['jdate'])) continue;
    Db::run("INSERT INTO holidays(jdate,title) VALUES(?,?) ON DUPLICATE KEY UPDATE title=VALUES(title)", [$it['jdate'],$it['title']??null]); $n++; }
  return ['ok'=>true,'count'=>$n];
}, false, ADMIN);
route('DELETE', '/api/admin/holidays/{jdate}', function($p,$b,$u){
  Db::run("DELETE FROM holidays WHERE jdate=?", [$p['jdate']]); return ['ok'=>true];
}, false, ADMIN);



// Schema DDL belongs to the deployment migration, never routine requests.
function _ensure_attendance_phase1_schema(){ return; }

function _attendance_timing_minutes(string $key,int $default,int $min): int {
  $value=_req_setting($key,$default);
  $valid=filter_var($value,FILTER_VALIDATE_INT,['options'=>['min_range'=>$min,'max_range'=>10080]]);
  return $valid===false?$default:$valid;
}
function _attendance_reentry_guard(int $userId,string $eventAt): void {
  $minutes=_attendance_timing_minutes('staff_reentry_gap_minutes',180,0);
  if($minutes===0)return;
  // Use actual event time, including queued offline attendance, rather than upload time.
  $eventTs=strtotime($eventAt);
  $last=Db::one("SELECT check_out FROM staff_attendance WHERE user_id=? AND check_out IS NOT NULL ORDER BY check_out DESC LIMIT 1",[$userId]);
  if(!$last||empty($last['check_out']))return;
  $outTs=strtotime($last['check_out']);
  if($eventTs===false||$outTs===false)return;
  $next=$outTs+$minutes*60;
  if($eventTs<$next){
    $remaining=(int)ceil(($next-$eventTs)/60);
    Http::error('Ø­Ø¯Ø§Ù‚Ù„ ÙØ§ØµÙ„Ù‡ Ø®Ø±ÙˆØ¬ ØªØ§ ÙˆØ±ÙˆØ¯ Ù…Ø¬Ø¯Ø¯ Ø±Ø¹Ø§ÛŒØª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª. Ø²Ù…Ø§Ù† Ù…Ø¬Ø§Ø² ÙˆØ±ÙˆØ¯: '._app_jdate_from_time(date('Y-m-d H:i:s',$next)).' Ø³Ø§Ø¹Øª '.date('H:i',$next).' ('.$remaining.' Ø¯Ù‚ÛŒÙ‚Ù‡ ÙØ§ØµÙ„Ù‡ Ø¨Ø§Ù‚ÛŒ Ù…Ø§Ù†Ø¯Ù‡ Ø¯Ø± Ø²Ù…Ø§Ù† Ø«Ø¨Øª).',422);
  }
}
function _attendance_auto_close_stale($userId, $now=null){
  _ensure_attendance_phase1_schema();
  $now = $now ?: date('Y-m-d H:i:s');
  $open = Db::one("SELECT id, check_in, line_id, method FROM staff_attendance WHERE user_id=? AND check_out IS NULL ORDER BY id DESC LIMIT 1", [(int)$userId]);
  if (!$open || empty($open['check_in'])) return null;
  $inTs = strtotime($open['check_in']);
  $nowTs = strtotime($now);
  $limit=_attendance_timing_minutes('staff_auto_close_minutes',840,1);
  if ($inTs === false || $nowTs === false || ($nowTs - $inTs) < $limit*60) return null;

  $autoOutTs = $inTs + $limit*60;
  $autoOut = date('Y-m-d H:i:s', $autoOutTs);
  try {
    $gy=(int)date('Y', $inTs); $gm=(int)date('n', $inTs); $gd=(int)date('j', $inTs);
    [$jy,$jm,$jd] = gregorian_to_jalali($gy,$gm,$gd);
    $jdate=sprintf('%04d-%02d-%02d',$jy,$jm,$jd);
    $shift=function_exists('_active_user_shift_assignment') ? _active_user_shift_assignment((int)$userId,$jdate) : null;
    $sessions=[['in'=>$inTs,'out'=>$autoOutTs,'gps_invalid'=>_gps_work_invalid_intervals((int)$userId,$inTs,$autoOutTs)]];
    $hol=ShiftCalc::effectiveHoliday($jdate);
    $w=ShiftCalc::dayWork($shift,$jdate,null,$sessions,$hol);
    Db::run("UPDATE staff_attendance SET check_out=?, client_check_out=?, calc_json=? WHERE id=? AND check_out IS NULL",
      [$autoOut,$autoOut,json_encode($w,JSON_UNESCAPED_UNICODE),(int)$open['id']]);
  } catch (\Throwable $e) {
    Db::run("UPDATE staff_attendance SET check_out=?, client_check_out=? WHERE id=? AND check_out IS NULL",
      [$autoOut,$autoOut,(int)$open['id']]);
    error_log('attendance auto-close calculation failed: '.$e->getMessage());
  }
  return ['id'=>(int)$open['id'],'check_out'=>$autoOut,'check_in'=>$open['check_in'],'line_id'=>$open['line_id'],'method'=>$open['method'],'reason'=>$limit===840?'14_hour_limit':'configured_time_limit'];
}

function _user_role_title($userId){
  try { $r=Db::one("SELECT r.title, r.`key` role_key FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.id=?",[(int)$userId]); return $r ?: ['title'=>'','role_key'=>'']; } catch (\Throwable $e) { return ['title'=>'','role_key'=>'']; }
}
function _ensure_role_work_rules(){
  _kh_operational_schema_require('work_rules');
}
function _kh_migrate_work_rules(){
  _kh_operational_migration_authorized();
  Db::run("CREATE TABLE IF NOT EXISTS role_work_rules (id INT AUTO_INCREMENT PRIMARY KEY, role_key VARCHAR(80) NOT NULL UNIQUE, title VARCHAR(120) NULL, duty_minutes INT NOT NULL DEFAULT 453, overtime_limit_minutes INT NOT NULL DEFAULT 27, surplus_after_minutes INT NOT NULL DEFAULT 480, night_start TIME NOT NULL DEFAULT '22:00:00', night_end TIME NOT NULL DEFAULT '06:00:00', is_active TINYINT(1) NOT NULL DEFAULT 1, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='include_friday_in_duty'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN include_friday_in_duty TINYINT(1) NOT NULL DEFAULT 0");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='include_holiday_in_duty'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN include_holiday_in_duty TINYINT(1) NOT NULL DEFAULT 0");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='max_open_session_minutes'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN max_open_session_minutes INT NOT NULL DEFAULT 960");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='auto_close_enabled'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN auto_close_enabled TINYINT(1) NOT NULL DEFAULT 0");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='auto_close_after_minutes'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN auto_close_after_minutes INT NOT NULL DEFAULT 0");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='checkout_grace_minutes'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN checkout_grace_minutes INT NOT NULL DEFAULT 15");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='auto_shift_enabled'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN auto_shift_enabled TINYINT(1) NOT NULL DEFAULT 1");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='checkin_any_time'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN checkin_any_time TINYINT(1) NOT NULL DEFAULT 1");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='allowed_checkin_from'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN allowed_checkin_from TIME NULL");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='allowed_checkin_to'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN allowed_checkin_to TIME NULL");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='warn_before_overtime_cap_minutes'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN warn_before_overtime_cap_minutes INT NOT NULL DEFAULT 15");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='require_checkout_after_cap'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN require_checkout_after_cap TINYINT(1) NOT NULL DEFAULT 0");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='night_calc'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN night_calc TINYINT(1) NOT NULL DEFAULT 1");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='friday_calc'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN friday_calc TINYINT(1) NOT NULL DEFAULT 1");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='holiday_calc'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN holiday_calc TINYINT(1) NOT NULL DEFAULT 1");
  if (!Db::one("SHOW COLUMNS FROM role_work_rules WHERE Field='description'")) Db::run("ALTER TABLE role_work_rules ADD COLUMN description TEXT NULL");
  Db::run("CREATE TABLE IF NOT EXISTS user_work_rule_overrides (id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL UNIQUE, title VARCHAR(160) NULL, duty_minutes INT NULL, overtime_limit_minutes INT NULL, surplus_after_minutes INT NULL, night_start TIME NULL, night_end TIME NULL, auto_shift_enabled TINYINT(1) NULL, checkin_any_time TINYINT(1) NULL, allowed_checkin_from TIME NULL, allowed_checkin_to TIME NULL, warn_before_overtime_cap_minutes INT NULL, require_checkout_after_cap TINYINT(1) NULL, night_calc TINYINT(1) NULL, friday_calc TINYINT(1) NULL, holiday_calc TINYINT(1) NULL, include_friday_in_duty TINYINT(1) NULL, include_holiday_in_duty TINYINT(1) NULL, max_open_session_minutes INT NULL, auto_close_enabled TINYINT(1) NULL, auto_close_after_minutes INT NULL, checkout_grace_minutes INT NULL, is_active TINYINT(1) NOT NULL DEFAULT 1, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NULL DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP, INDEX idx_uwro_user(user_id,is_active)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  Db::run("CREATE TABLE IF NOT EXISTS shift_assignment_audit (id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, shift_id INT NULL, from_jdate VARCHAR(10) NULL, to_jdate VARCHAR(10) NULL, action VARCHAR(30) NOT NULL, actor_id INT NULL, note TEXT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_saa_user_time(user_id,created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
  Db::run("CREATE TABLE IF NOT EXISTS attendance_recalculate_logs (id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id INT NULL, from_jdate VARCHAR(10) NULL, to_jdate VARCHAR(10) NULL, rows_count INT NOT NULL DEFAULT 0, actor_id INT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_recalc_user_time(user_id,created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    $rules = [
      ['operator','Ø§Ù¾Ø±Ø§ØªÙˆØ±',453,27,480], ['line_chief','Ø±Ø¦ÛŒØ³ Ø®Ø·',453,27,480],
      ['inspector','Ø¨Ø§Ø²Ø±Ø³',453,147,600], ['senior_inspector','Ø³Ø±Ø¨Ø§Ø²Ø±Ø³',453,147,600], ['chief_inspector','Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯',453,147,600],
      ['office','Ù†ÛŒØ±ÙˆÛŒ Ø§Ø¯Ø§Ø±ÛŒ',453,240,693], ['default','Ù¾ÛŒØ´â€ŒÙØ±Ø¶',453,27,480]
    ];
    foreach($rules as $r) Db::run("INSERT IGNORE INTO role_work_rules(role_key,title,duty_minutes,overtime_limit_minutes,surplus_after_minutes) VALUES(?,?,?,?,?)", $r);

}
function _merge_user_rule_override($base,$userId){
  try {
    $ov = Db::one("SELECT * FROM user_work_rule_overrides WHERE user_id=? AND is_active=1 LIMIT 1", [(int)$userId]);
    if (!$ov) return $base;
    foreach (['title','duty_minutes','overtime_limit_minutes','surplus_after_minutes','night_start','night_end','auto_shift_enabled','checkin_any_time','allowed_checkin_from','allowed_checkin_to','warn_before_overtime_cap_minutes','require_checkout_after_cap','night_calc','friday_calc','holiday_calc','include_friday_in_duty','include_holiday_in_duty','max_open_session_minutes','auto_close_enabled','auto_close_after_minutes','checkout_grace_minutes'] as $k) {
      if (array_key_exists($k,$ov) && $ov[$k] !== null && $ov[$k] !== '') $base[$k] = $ov[$k];
    }
    $base['user_override_id'] = $ov['id'];
    $base['role_key'] = ($base['role_key'] ?? 'default').':user-'.$userId;
  } catch (Throwable $e) {}
  return $base;
}
function _role_work_rule_for_user($userId){
  _ensure_role_work_rules();
  $r = _user_role_title($userId);
  $key = trim((string)($r['role_key'] ?? ''));
  $title = trim((string)($r['title'] ?? ''));
  try {
    if ($key !== '') {
      $row = Db::one("SELECT * FROM role_work_rules WHERE is_active=1 AND role_key=?", [$key]);
      if ($row) return [_merge_user_rule_override($row, $userId), $r];
    }
    $txt = $key.' '.$title;
    $guess = 'default';
    if (preg_match('/Ø§Ø¯Ø§Ø±ÛŒ|niroo|office/i', $txt)) $guess = 'office';
    elseif (preg_match('/Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯|chief_inspector/i', $txt)) $guess = 'chief_inspector';
    elseif (preg_match('/Ø³Ø±Ø¨Ø§Ø²Ø±Ø³|senior_inspector/i', $txt)) $guess = 'senior_inspector';
    elseif (preg_match('/Ø¨Ø§Ø²Ø±Ø³|inspector/i', $txt)) $guess = 'inspector';
    elseif (preg_match('/Ø±Ø¦ÛŒØ³ Ø®Ø·|raees|line_chief/i', $txt)) $guess = 'line_chief';
    elseif (preg_match('/Ø§Ù¾Ø±Ø§ØªÙˆØ±|operator/i', $txt)) $guess = 'operator';
    $row = Db::one("SELECT * FROM role_work_rules WHERE is_active=1 AND role_key=?", [$guess]);
    if ($row) return [_merge_user_rule_override($row, $userId), $r];
  } catch (Throwable $e) {}
  return [_merge_user_rule_override([ 'role_key'=>'default','title'=>'Ù¾ÛŒØ´â€ŒÙØ±Ø¶','duty_minutes'=>453,'overtime_limit_minutes'=>27,'surplus_after_minutes'=>480,'night_start'=>'22:00:00','night_end'=>'06:00:00' ], $userId), $r];
}
function _auto_shift_for_user($userId){
  [$rule,$r] = _role_work_rule_for_user($userId);
  return [
    'id'=>0,'shift_id'=>0,'title'=>'Ø´ÛŒÙØª Ø®ÙˆØ¯Ú©Ø§Ø±','type'=>'auto',
    '_settings_configured'=>!empty($rule['id'])||!empty($rule['user_override_id']),
    'role_title'=>$r['title'] ?? '', 'role_key'=>$r['role_key'] ?? '',
    'rule_key'=>$rule['role_key'] ?? 'default',
    'auto_expected_min'=>(int)($rule['duty_minutes'] ?? 453),
    'auto_ot_cap_min'=>(int)($rule['overtime_limit_minutes'] ?? 27),
    'auto_surplus_after_min'=>(int)($rule['surplus_after_minutes'] ?? 480),
    'night_start'=>substr((string)($rule['night_start'] ?? '22:00:00'),0,5),
    'night_end'=>substr((string)($rule['night_end'] ?? '06:00:00'),0,5),
    'auto_shift_enabled'=>!isset($rule['auto_shift_enabled']) || !empty($rule['auto_shift_enabled']) ? 1 : 0,
    'checkin_any_time'=>!isset($rule['checkin_any_time']) || !empty($rule['checkin_any_time']) ? 1 : 0,
    'allowed_checkin_from'=>isset($rule['allowed_checkin_from']) ? substr((string)$rule['allowed_checkin_from'],0,5) : null,
    'allowed_checkin_to'=>isset($rule['allowed_checkin_to']) ? substr((string)$rule['allowed_checkin_to'],0,5) : null,
    'warn_before_overtime_cap_minutes'=>(int)($rule['warn_before_overtime_cap_minutes'] ?? 15),
    'require_checkout_after_cap'=>!empty($rule['require_checkout_after_cap']) ? 1 : 0,
    'night_calc'=>!isset($rule['night_calc']) || !empty($rule['night_calc']) ? 1 : 0,
    'friday_calc'=>!isset($rule['friday_calc']) || !empty($rule['friday_calc']) ? 1 : 0,
    'holiday_calc'=>!isset($rule['holiday_calc']) || !empty($rule['holiday_calc']) ? 1 : 0,
    'include_friday_in_duty'=>!empty($rule['include_friday_in_duty']) ? 1 : 0,
    'include_holiday_in_duty'=>!empty($rule['include_holiday_in_duty']) ? 1 : 0,
    'max_open_session_minutes'=>(int)($rule['max_open_session_minutes'] ?? 960),
    'auto_close_enabled'=>!empty($rule['auto_close_enabled']) ? 1 : 0,
    'auto_close_after_minutes'=>(int)($rule['auto_close_after_minutes'] ?? 0),
    'checkout_grace_minutes'=>(int)($rule['checkout_grace_minutes'] ?? 15),
    'allow_offday'=>1
  ];
}
// Compatible with partially deployed FTP releases. Never break API bootstrap for an optional report optimization.
if(!class_exists('WorkReportReadScope',false)){
  if(is_file(__DIR__.'/WorkReportReadScope.php'))require_once __DIR__.'/WorkReportReadScope.php';
  else {
    final class WorkReportReadScope {
      private static int $totalsDepth=0;
      public static function active(): bool {return self::$depth>0;}
      public static function totalsOnly(): bool {return self::$totalsDepth>0;}
      public static function totals(callable $fn){self::$totalsDepth++;try{return self::run($fn);}finally{self::$totalsDepth--;}}
      private static int $depth=0;
      private static array $values=[];
      public static function run(callable $fn){
        self::$depth++;
        try{return $fn();}finally{if(--self::$depth===0)self::$values=[];}
      }
      public static function remember(string $key,callable $fn){
        if(!self::$depth)return $fn();
        if(!array_key_exists($key,self::$values))self::$values[$key]=$fn();
        return self::$values[$key];
      }
    }
  }
}
function _attendance_adjusted_overtime($userId,$jdate){
  return WorkReportReadScope::remember('ot:'.(int)$userId.':'.str_replace('/','-',$jdate),
    static fn()=>_attendance_adjusted_overtime_uncached($userId,$jdate));
}
function _attendance_adjusted_overtime_uncached($userId,$jdate){
  static $schemaReady=false; if(!$schemaReady){ _ensure_attendance_phase1_schema(); $schemaReady=true; }
  try { $r=Db::one("SELECT minutes FROM attendance_ot_adjustments WHERE user_id=? AND jdate=?",[(int)$userId,str_replace('/','-',$jdate)]); return (int)($r['minutes'] ?? 0); } catch (\Throwable $e) { return 0; }
}
function _hm_min($m){ return sprintf('%02d:%02d', intdiv(max(0,(int)$m),60), max(0,(int)$m)%60); }

function _active_user_shift_assignment($userId, $jdate=null){
  return WorkReportReadScope::remember('shift:'.(int)$userId.':'.str_replace('/','-',(string)$jdate),
    static fn()=>_active_user_shift_assignment_uncached($userId,$jdate));
}
function _active_user_shift_assignment_uncached($userId, $jdate=null){
  $jdate = $jdate ? str_replace('/','-',$jdate) : null;
  if($jdate&&class_exists('LeaveSubstituteCoverage')){
    $composite=LeaveSubstituteCoverage::composite((int)$userId,$jdate);
    if($composite)return $composite;
    if(LeaveSubstituteCoverage::unresolvedComposite((int)$userId,$jdate)){
      // Keep only the independently valid permanent assignment. Never fabricate
      // an effective substitute from one member of an unresolved multiple cover.
      return LeaveSubstituteCoverage::ownShift((int)$userId,$jdate);
    }
  }
  // Ø´ÛŒÙØª Ù…ÙˆÙ‚Øª Ù†ÛŒØ±ÙˆÛŒ Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ†: Ø¯Ø± Ø±ÙˆØ²Ù‡Ø§ÛŒ Ù…Ø±Ø®ØµÛŒØŒ Ø¯Ù‚ÛŒÙ‚Ø§Ù‹ Ø´ÛŒÙØª ÙØ±Ø¯ Ù…Ø±Ø®ØµÛŒâ€ŒÚ¯ÛŒØ±Ù†Ø¯Ù‡ Ø§Ø¹Ù…Ø§Ù„ Ù…ÛŒâ€ŒØ´ÙˆØ¯.
  if ($jdate) {
    try {
      $sa=null;
      if(WorkReportReadScope::active()&&preg_match('/^\d{4}-\d{2}-\d{2}$/D',$jdate)){
        $month=substr($jdate,0,7);
        $subRows=WorkReportReadScope::remember('substitutes:'.(int)$userId.':'.$month,static fn()=>Db::all("SELECT sa.absent_user_id,sa.request_id,sa.from_date,sa.to_date,REPLACE(TRIM(COALESCE(NULLIF(rq.from_jdate,''),NULLIF(rq.the_date,''))),'/','-') request_from_date,REPLACE(TRIM(COALESCE(NULLIF(rq.to_jdate,''),NULLIF(rq.the_date,''),NULLIF(rq.from_jdate,''))),'/','-') request_to_date FROM substitute_assignments sa JOIN requests rq ON rq.id=sa.request_id AND rq.status='approved' AND rq.type='annual' AND COALESCE(rq.unit,'daily')='daily' WHERE sa.substitute_user_id=? AND sa.status='active' AND rq.substitute_user_id=sa.substitute_user_id AND rq.user_id=sa.absent_user_id AND sa.id=(SELECT MAX(latest.id) FROM substitute_assignments latest WHERE latest.request_id=sa.request_id AND latest.status='active') AND sa.from_date<=? AND sa.to_date>=? AND REPLACE(TRIM(COALESCE(NULLIF(rq.from_jdate,''),NULLIF(rq.the_date,''))),'/','-')<=? AND REPLACE(TRIM(COALESCE(NULLIF(rq.to_jdate,''),NULLIF(rq.the_date,''),NULLIF(rq.from_jdate,''))),'/','-')>=? ORDER BY sa.id DESC",[(int)$userId,$month.'-31',$month.'-01',$month.'-31',$month.'-01']));
        foreach($subRows as $candidate){if($candidate['from_date']<=$jdate&&$candidate['to_date']>=$jdate&&($candidate['request_from_date']??'')<=$jdate&&($candidate['request_to_date']??'')>=$jdate){$sa=$candidate;break;}}
      }else{
        $sa = Db::one("SELECT sa.absent_user_id,sa.request_id FROM substitute_assignments sa JOIN requests rq ON rq.id=sa.request_id AND rq.status='approved' AND rq.type='annual' AND COALESCE(rq.unit,'daily')='daily' WHERE sa.substitute_user_id=? AND sa.status='active' AND rq.substitute_user_id=sa.substitute_user_id AND rq.user_id=sa.absent_user_id AND sa.id=(SELECT MAX(latest.id) FROM substitute_assignments latest WHERE latest.request_id=sa.request_id AND latest.status='active') AND sa.from_date<=? AND sa.to_date>=? AND REPLACE(TRIM(COALESCE(NULLIF(rq.from_jdate,''),NULLIF(rq.the_date,''))),'/','-')<=? AND REPLACE(TRIM(COALESCE(NULLIF(rq.to_jdate,''),NULLIF(rq.the_date,''),NULLIF(rq.from_jdate,''))),'/','-')>=? ORDER BY sa.id DESC LIMIT 1",[(int)$userId,$jdate,$jdate,$jdate,$jdate]);
      }
      if ($sa) {
        $arows = Db::all("SELECT us.user_id, us.shift_id, us.from_jdate, us.to_jdate, s.* FROM user_shifts us JOIN shifts s ON s.id=us.shift_id WHERE us.user_id=? AND s.is_active=1",[(int)$sa['absent_user_id']]);
        foreach($arows as $r){
          $from=!empty($r['from_jdate'])?str_replace('/','-',$r['from_jdate']):null;
          $to=!empty($r['to_jdate'])?str_replace('/','-',$r['to_jdate']):null;
          if($from && strcmp($jdate,$from)<0) continue;
          if($to && strcmp($jdate,$to)>0) continue;
          if(_is_smart_substitute_shift($r))$r=_smart_substitute_shift((int)$sa['absent_user_id'],$r);
          $r['is_substitute_shift']=1; $r['absent_user_id']=(int)$sa['absent_user_id']; $r['request_id']=(int)$sa['request_id'];
          $r['title']='Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ†ÛŒ â€” '.($r['title']??'Ø´ÛŒÙØª');
          return $r;
        }
        // Substitute inherits an automatic shift only if the absent user explicitly selected it.
        $explicitAuto=Db::one('SELECT from_jdate,to_jdate FROM user_shifts WHERE user_id=? AND shift_id=0',[(int)$sa['absent_user_id']]);
        $autoFrom=ShiftCalc::normJdate($explicitAuto['from_jdate']??'');
        $autoTo=ShiftCalc::normJdate($explicitAuto['to_jdate']??'');
        if(!$explicitAuto||($autoFrom&&$jdate<$autoFrom)||($autoTo&&$jdate>$autoTo))return null;
        $auto=_auto_shift_for_user((int)$sa['absent_user_id']);
        $auto['is_substitute_shift']=1; $auto['absent_user_id']=(int)$sa['absent_user_id']; $auto['request_id']=(int)$sa['request_id'];
        $auto['title']='Ø¬Ø§ÛŒÚ¯Ø²ÛŒÙ†ÛŒ â€” '.($auto['title']??'Ø´ÛŒÙØª Ø®ÙˆØ¯Ú©Ø§Ø±');
        return $auto;
      }
    } catch (Throwable $e) {}
  }
  $rows = WorkReportReadScope::remember('assignments:'.(int)$userId,static fn()=>Db::all("SELECT us.user_id, us.shift_id, us.from_jdate, us.to_jdate, s.*
    FROM user_shifts us JOIN shifts s ON s.id=us.shift_id
    WHERE us.user_id=? AND s.is_active=1", [(int)$userId]));
  foreach($rows as $r){
    if($jdate){
      $from = !empty($r['from_jdate']) ? str_replace('/','-',$r['from_jdate']) : null;
      $to   = !empty($r['to_jdate']) ? str_replace('/','-',$r['to_jdate']) : null;
      if($from && strcmp($jdate,$from)<0) continue;
      if($to && strcmp($jdate,$to)>0) continue;
    }
    return _is_smart_substitute_shift($r)?_smart_substitute_shift((int)$userId,$r):$r;
  }
  // No implicit automatic shift: only an explicitly assigned shift is effective.
  $autoRow=WorkReportReadScope::remember('auto-assignment:'.(int)$userId,static fn()=>Db::one('SELECT from_jdate,to_jdate FROM user_shifts WHERE user_id=? AND shift_id=0',[(int)$userId]));
  if($autoRow){
    $from=!empty($autoRow['from_jdate'])?str_replace('/','-',$autoRow['from_jdate']):null;
    $to=!empty($autoRow['to_jdate'])?str_replace('/','-',$autoRow['to_jdate']):null;
    if(!$jdate||((!$from||strcmp($jdate,$from)>=0)&&(!$to||strcmp($jdate,$to)<=0)))return WorkReportReadScope::remember('auto-rule:'.(int)$userId,static fn()=>_auto_shift_for_user($userId));
  }
  return null;
}
function _shift_day_row($shiftId, $jdate){
  if((int)$shiftId<0&&class_exists('LeaveSubstituteCoverage'))return LeaveSubstituteCoverage::syntheticDay((int)$shiftId,str_replace('/','-',$jdate));
  return WorkReportReadScope::remember('shift-day:'.(int)$shiftId.':'.str_replace('/','-',$jdate),static fn()=>Db::one("SELECT jdate,segments,is_off,day_config FROM shift_days WHERE shift_id=? AND jdate=?", [(int)$shiftId, str_replace('/','-',$jdate)]));
}
function _attendance_day_bounds($jdate){
  $jdate = str_replace('/','-', trim((string)$jdate));
  if (!preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/', $jdate, $m)) return [null,null,null];
  [$gy,$gm,$gd] = jalali_to_gregorian((int)$m[1], (int)$m[2], (int)$m[3]);
  $start = sprintf('%04d-%02d-%02d 00:00:00', $gy, $gm, $gd);
  $end = date('Y-m-d H:i:s', strtotime($start) + 86400);
  return [$start, $end, date('Y-m-d', strtotime($start))];
}
/** Single indexed query for entry-owned report rows; no telemetry or writes. */
function _work_report_attendance_batch($userId,$fromJ,$toJ): array {
  return WorkReportReadScope::remember('attendance-batch:'.(int)$userId.':'.$fromJ.':'.$toJ,static fn()=>_work_report_attendance_batch_uncached($userId,$fromJ,$toJ));
}
function _work_report_attendance_batch_uncached($userId,$fromJ,$toJ): array {
  [$start]=_attendance_day_bounds($fromJ);
  [,$end]=_attendance_day_bounds($toJ);
  if(!$start||!$end||$start>=$end)return [];
  $grouped=[];
  foreach(Db::all("SELECT id, check_in, check_out, method, in_lat, in_lng, out_lat, out_lng, in_station, out_station
    FROM staff_attendance WHERE user_id=? AND check_in>=? AND check_in<? ORDER BY check_in,id",[(int)$userId,$start,$end]) as $row){
    $grouped[substr((string)$row['check_in'],0,10)][]=$row;
  }
  return $grouped;
}
function _attendance_rows_for_jdate($userId,$jdate,$ownedByEntry=false,$includeTelemetry=true,?array $preloadedRows=null){
  [$start,$end,$g] = _attendance_day_bounds($jdate);
  if (!$start || !$end) return [];
  // ÙØ§Ø² Û·.Û²: Ø±Ú©ÙˆØ±Ø¯Ù‡Ø§ÛŒÛŒ Ú©Ù‡ Ø¨Ø§ Ø±ÙˆØ² Ù‡Ù…â€ŒÙ¾ÙˆØ´Ø§Ù†ÛŒ Ø¯Ø§Ø±Ù†Ø¯ Ø§Ù†ØªØ®Ø§Ø¨ Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯ØŒ Ù†Ù‡ ÙÙ‚Ø· Ø±Ú©ÙˆØ±Ø¯Ù‡Ø§ÛŒÛŒ Ú©Ù‡ Ù‡Ù…Ø§Ù† Ø±ÙˆØ² Ø´Ø±ÙˆØ¹ Ø´Ø¯Ù‡â€ŒØ§Ù†Ø¯.
  // Ø§ÛŒÙ† Ø§ØµÙ„Ø§Ø­ Ø¨Ø§Ø¹Ø« Ù…ÛŒâ€ŒØ´ÙˆØ¯ Ø´ÛŒÙØª Ø´Ø¨ Û²Û³ ØªØ§ Û· Ø¯Ø± Ú¯Ø²Ø§Ø±Ø´ Ø±ÙˆØ² Ø¨Ø¹Ø¯ Ùˆ Ù…Ø§Ù‡ Ø¨Ø¹Ø¯ Ù†ÛŒØ² Ø¯Ø±Ø³Øª Ø¯ÛŒØ¯Ù‡ Ø´ÙˆØ¯.
  // Personal daily work owns the entire session on the check-in date.
  $condition = $ownedByEntry
    ? 'check_in < ? AND check_in >= ?'
    : 'check_in < ? AND COALESCE(check_out, NOW()) > ?';
  $rows = ($ownedByEntry&&$preloadedRows!==null)?($preloadedRows[$g]??[]):Db::all("SELECT id, check_in, check_out, method, in_lat, in_lng, out_lat, out_lng, in_station, out_station
    FROM staff_attendance
    WHERE user_id=? AND $condition
    ORDER BY check_in", [(int)$userId,$end,$start]);
  // Calculate both types from the same confirmed evidence and attendance
  // sessions. Reuse the effective internet ranges after administrative waivers.
  require_once __DIR__.'/../lib/InternetWorkIntervals.php';
  $internetDetails=$includeTelemetry?internet_work_daily_details((int)$userId,$rows):[];
  $internetRanges=[];
  foreach($internetDetails as $detail) {
    $from=strtotime((string)($detail['start_at']??''));
    $to=strtotime((string)($detail['end_at']??''));
    if($from && $to && $to>$from)$internetRanges[]=[$from,$to];
  }
  foreach ($rows as &$r) {
    $r['_clip_start'] = $start; $r['_clip_end'] = $end; $r['_gdate'] = $g;
    $rowIn=strtotime($r['check_in']??'');
    $rowOut=!empty($r['check_out'])?strtotime($r['check_out']):time();
    if ($ownedByEntry) {
      if (!empty($r['check_out'])) {
        [$rowIn,$rowOut]=ShiftCalc::normalizeSessionPair($rowIn,$rowOut);
      }
      $r['_clip_start'] = $r['check_in'];
      $r['_clip_end'] = date('Y-m-d H:i:s',$rowOut);
    }
    $gpsFrom=max(strtotime($r['_clip_start']),$rowIn?:strtotime($start));
    $gpsTo=min(strtotime($r['_clip_end']),$rowOut?:time());
    $pendingGpsGrace=empty($r['check_out']) && $gpsTo>=time()-60; // Ù…Ù‡Ù„Øª ÙÙ‚Ø· Ø¨Ø±Ø§ÛŒ Ù†ÛŒÙ…â€ŒØ³Ø§Ø¹Øª Ø¬Ø§Ø±ÛŒØ› Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø¨Ø³ØªÙ‡â€ŒØ´Ø¯Ù‡ Ø¯ÛŒÚ¯Ø± Ù…Ù‡Ù„Øª Ù†Ø¯Ø§Ø±Ù†Ø¯.
    $r['_gps_invalid']=$includeTelemetry&&$gpsTo>$gpsFrom?_gps_work_invalid_intervals((int)$userId,$gpsFrom,$gpsTo,$pendingGpsGrace):[];
    $r['_internet_invalid']=[];
    foreach($internetRanges as $range){
      $from=max($gpsFrom,(int)$range[0]);$to=min($gpsTo,(int)$range[1]);
      if($to>$from)$r['_internet_invalid'][]=[$from,$to];
    }
    // ShiftCalc subtracts the UNION, never two penalties for the same minute.
    $r['_work_invalid']=array_merge($r['_gps_invalid'],$r['_internet_invalid']);
  }
  return $rows;
}

/**
 * Daily shortage has already been reduced by eligible same-day leave.
 * Do not credit extra presence from other dates again: the organization
 * export subtracts shortage from the payable overtime exactly once.
 * Absence is collected in its own independent bucket.
 */
function _work_month_net_shortage(array $tot, array $requestMinutes=[]): int {
  return max(0,(int)($tot['shortage']??0));
}

/** Pure export settlement; all inputs are minutes, not decimal hours. */
function _work_organization_settlement(array $row,array $forecast,bool $includeSurplus): array {
  $gross=max(0,(int)($row['regular_overtime']??$row['overtime']??0));
  $cap=max(0,(int)($row['monthly_ot_cap']??0));
  if(($row['shift_type']??'')==='auto')$cap=0;
  $o=$cap>0?min($gross,$cap):$gross;
  $mission=max(0,(int)($row['mission_min']??0));
  $short=max(0,(int)($row['shortage']??0));
  $absence=max(0,(int)($row['absent_min']??0));
  $device=max(0,(int)($row['device_off_union_minutes']??0));
  $surplusIncluded=$includeSurplus?max(0,(int)($row['surplus']??0)):0;
  $forecastOt=max(0,(int)($forecast['overtime']??0));
  // Apply any monthly regular-overtime cap to actual plus forecast, not mission/off-day work.
  if($cap>0)$forecastOt=min($forecastOt,max(0,$cap-$o));
  // Security telemetry is informational only in organization settlement.
  $net=$o+$surplusIncluded+$mission-$short-$absence+$forecastOt;
  return compact('gross','o','mission','short','absence','device','surplusIncluded','forecastOt','net');
}

function _work_month_daily_attendance_totals(array $report, int $lastDay): ?array {
  if (!isset($report['days']) || !is_array($report['days']) || count($report['days']) !== $lastDay) return null;
  $parse = static function($value): int {
    if (is_int($value) || is_float($value)) return max(0,(int)$value);
    $value = trim(strtr((string)$value,['Û°'=>'0','Û±'=>'1','Û²'=>'2','Û³'=>'3','Û´'=>'4','Ûµ'=>'5','Û¶'=>'6','Û·'=>'7','Û¸'=>'8','Û¹'=>'9']));
    if (preg_match('/^([0-9]+):([0-5][0-9])$/',$value,$m)) return (int)$m[1]*60+(int)$m[2];
    return ctype_digit($value) ? (int)$value : 0;
  };
  $tot=['expected'=>0,'in_shift'=>0,'presence_for_shortage'=>0,'shortage'=>0,'absent_min'=>0,'credited_exemption'=>0,
    'gps_inactive_minutes'=>0,'internet_inactive_minutes'=>0,'device_off_union_minutes'=>0];
  $seen=[];
  foreach ($report['days'] as $day) {
    if (!is_array($day)) return null;
    $jdate=ShiftCalc::normJdate($day['jdate']??$day['date']??'');
    if (!$jdate || isset($seen[$jdate])) return null;
    $seen[$jdate]=true;
    if (!empty($day['is_future']) || !empty($day['outside_employment_period'])) continue;
    $tot['gps_inactive_minutes'] += $parse($day['gps_inactive_minutes']??0);
    $tot['internet_inactive_minutes'] += $parse($day['internet_inactive_minutes']??0);
    if(array_key_exists('device_off_union_minutes',$day)){
      $tot['device_off_union_minutes'] += $parse($day['device_off_union_minutes']);
    } elseif(!empty($day['gps_inactive_details'])||!empty($day['internet_inactive_details'])){
      $tot['device_off_union_minutes'] += work_device_off_union_minutes($day['gps_inactive_details']??[],$day['internet_inactive_details']??[]);
    } elseif($parse($day['gps_inactive_minutes']??0)>0 || $parse($day['internet_inactive_minutes']??0)>0){
      // Never silently double-count or discard legacy deductions without interval evidence.
      return null;
    }
    $expected=$parse($day['expected']??0);
    $inShift=$parse($day['in_shift']??0);
    // Raw presence is the shortage basis; preserve actual within-shift minutes for display.
    $presence=$parse($day['worked']??$day['in_shift']??0);
    $shortage=$parse($day['shortage']??0);
    $tot['expected'] += $expected;
    $tot['in_shift'] += $inShift;
    $tot['presence_for_shortage'] += $presence;
    // Displayed leave duration is request consumption, not proof of duty overlap.
    // The canonical daily report has already applied schedule-aware leave credit.
    $request=$parse($day['annual_leave']??0)+$parse($day['sick_leave']??0)
      +$parse($day['unpaid_leave']??0);
    $uncoveredDay=max(0,$expected-min($expected,$presence));
    $credited=min($uncoveredDay,$request);
    $punches=$day['punches']??[];
    if (empty($punches)) {
      // Do not recompute credit from raw request duration: the day's shortage
      // is authoritative and already reflects the exact scheduled overlap.
      $remaining=array_key_exists('absence_shortage',$day)?$parse($day['absence_shortage']):$shortage;
      $credited=min($uncoveredDay,max(0,$uncoveredDay-$remaining));
      $tot['absent_min'] += min($expected,$remaining);
    } else {
      $tot['shortage'] += $shortage;
    }
    $tot['credited_exemption'] += $credited;
  }
  return $tot;
}

// Ú¯Ø²Ø§Ø±Ø´ ØªØ¬Ù…ÛŒØ¹ÛŒ Ú©Ø§Ø±Ú©Ø±Ø¯ Ù…Ø§Ù‡Ø§Ù†Ù‡ (Ø´Ø¨ÛŒÙ‡ ÙÛŒÙ†ØªÙˆ) â€” Ø¨Ø± Ø§Ø³Ø§Ø³ staff_attendance Ùˆ Ø´ÛŒÙØª Ú©Ø§Ø±Ø¨Ø±
// Ù¾Ø§Ø±Ø§Ù…ØªØ±Ù‡Ø§: ?year=1404&month=6  (ÛŒØ§ from/to Ø¬Ù„Ø§Ù„ÛŒ)
// Employment boundaries are inclusive and are shared by actuals and forecasts.
function _work_employment_windows(): array {
  $windows=[];
  $columns=Db::one("SELECT COUNT(*) n FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='users' AND column_name IN ('employment_start_date','employment_end_date')");
  if((int)($columns['n']??0)!==2)return $windows;
  foreach(Db::all("SELECT id,employment_start_date,employment_end_date FROM users WHERE is_active=1") as $person){
    $normalize=static fn($v)=>ShiftCalc::normJdate(strtr((string)$v,['Û°'=>'0','Û±'=>'1','Û²'=>'2','Û³'=>'3','Û´'=>'4','Ûµ'=>'5','Û¶'=>'6','Û·'=>'7','Û¸'=>'8','Û¹'=>'9']));
    $windows[(int)$person['id']]=['start'=>$normalize($person['employment_start_date']??''),'end'=>$normalize($person['employment_end_date']??'')];
  }
  return $windows;
}
function _work_employment_contains(array $window,string $date): bool {
  return (empty($window['start'])||$date>=$window['start'])&&(empty($window['end'])||$date<=$window['end']);
}
function _shift_report_close_stale_attendance($onlyUserId=null,$allowedUserIds=null): void {
  // Ø±Ú©ÙˆØ±Ø¯Ù‡Ø§ÛŒ Ø¨Ø§Ø²Ù Ù‚Ø¯ÛŒÙ…ÛŒ Ø¨Ø§ÛŒØ¯ Ù¾ÛŒØ´ Ø§Ø² Ú¯Ø²Ø§Ø±Ø´ Ù…Ø·Ø§Ø¨Ù‚ Ø³ÛŒØ§Ø³Øª Auto-Close Ø¨Ø³ØªÙ‡ Ø´ÙˆÙ†Ø¯.
  try {
    $pending = $onlyUserId !== null
      ? Db::all("SELECT DISTINCT user_id FROM staff_attendance WHERE user_id=? AND check_out IS NULL", [(int)$onlyUserId])
      : Db::all("SELECT DISTINCT user_id FROM staff_attendance WHERE check_out IS NULL");
    foreach ($pending as $or) {
      if ($allowedUserIds !== null && !isset($allowedUserIds[(int)$or['user_id']])) continue;
      _attendance_auto_close_stale((int)$or['user_id']);
    }
  } catch (Throwable $e) { error_log('suppressed exception: '.$e->getMessage()); }
}
function _shift_month_report($jy, $jm, $throughJdate=null, $onlyUserId=null, $fromJdate=null, $allowedUserIds=null, $organization=false, $includeAttendanceDetails=false, ?array $preloadedAttendanceByUser=null, $staleAttendanceClosed=false) {
  return WorkReportReadScope::run(static fn()=>_shift_month_report_impl($jy,$jm,$throughJdate,$onlyUserId,$fromJdate,$allowedUserIds,$organization,$includeAttendanceDetails,$preloadedAttendanceByUser,$staleAttendanceClosed));
}
function _shift_month_report_impl($jy, $jm, $throughJdate=null, $onlyUserId=null, $fromJdate=null, $allowedUserIds=null, $organization=false, $includeAttendanceDetails=false, ?array $preloadedAttendanceByUser=null, $staleAttendanceClosed=false) {
  // Restricted work review must not calculate every employee before applying filters.
  if ($allowedUserIds !== null && !$allowedUserIds) return [];
  // A grouped-report request may close rows before preloading its bounded batch.
  if(!$staleAttendanceClosed)_shift_report_close_stale_attendance($onlyUserId,$allowedUserIds);
  $jmStr = str_pad($jm, 2, '0', STR_PAD_LEFT);
  $prefix = "$jy-$jmStr-";
  // ØªØ¹Ø¯Ø§Ø¯ Ø±ÙˆØ²Ù‡Ø§ÛŒ Ù…Ø§Ù‡ Ø´Ù…Ø³ÛŒ: Û±..Û¶ â‡’Û³Û±ØŒ Û·..Û±Û±â‡’Û³Û°ØŒ Û±Û²â‡’Û²Û¹/Û³Û°
  $days = ShiftCalc::jMonthDays($jy, $jm);
  $throughJdate=$throughJdate?ShiftCalc::normJdate($throughJdate):null;
  // Cap live reports to today's Jalali date: future dates are neither absent nor deficient.
  [$cy,$cm,$cd]=gregorian_to_jalali((int)date('Y'),(int)date('n'),(int)date('j'));
  $todayJ=sprintf('%04d-%02d-%02d',$cy,$cm,$cd);
  $firstJ=sprintf('%04d-%02d-01',$jy,$jm);
  $fromJdate=$fromJdate?ShiftCalc::normJdate($fromJdate):$firstJ;
  $firstIncludedDay=max(1,(int)substr($fromJdate,8,2));
  $endJ=sprintf('%04d-%02d-%02d',$jy,$jm,ShiftCalc::jMonthDays($jy,$jm));
  // Monthly actuals stop at the end of yesterday, never at an incomplete current day.
  $yesterdayJ=_app_jdate_from_time(date('Y-m-d H:i:s',strtotime('yesterday noon')));
  $yesterdayJ=ShiftCalc::normJdate($yesterdayJ);
  if($endJ>$yesterdayJ && ($throughJdate===null || $throughJdate>$yesterdayJ))$throughJdate=$yesterdayJ;
  $lastDay=$firstJ>$yesterdayJ?0:ShiftCalc::monthReportLastDay($jy,$jm,$throughJdate);
  // monthReportLastDay may treat a cutoff before the month as a full month.
  if($firstJ>$yesterdayJ||($organization&&$throughJdate!==null&&$throughJdate<$firstJ))$lastDay=0;
  $reportNow=time();
  $holidays = array_column(Db::all("SELECT jdate FROM holidays WHERE jdate LIKE ?", [$prefix.'%']), 'jdate');
  $holidaySet = array_flip($holidays);
  unset($holidaySet['1405-07-05'], $holidaySet['1405/07/05']);
  // Ú©Ø§Ø±Ø¨Ø±Ø§Ù†ÛŒ Ú©Ù‡ Ø¯Ø± Ø¨Ø®Ø´ÛŒ Ø§Ø² Ù…Ø§Ù‡ Ø´ÛŒÙØª ÙØ¹Ø§Ù„ Ø¯Ø§Ø±Ù†Ø¯
  $userFilter = $onlyUserId !== null ? " AND us.user_id=?" : "";
  $assignParams = [$prefix.'31', $prefix.'01'];
  if ($onlyUserId !== null) $assignParams[]=(int)$onlyUserId;
  $assigns = Db::all("SELECT us.user_id, us.shift_id, us.from_jdate, us.to_jdate, CONCAT(uu.first_name,' ',uu.last_name) name, r.title role
    FROM user_shifts us JOIN users uu ON uu.id=us.user_id AND uu.is_active=1 LEFT JOIN roles r ON r.id=uu.role_id
    WHERE (us.from_jdate IS NULL OR us.from_jdate <= ?) AND (us.to_jdate IS NULL OR us.to_jdate >= ?)" . $userFilter, $assignParams);
  // A substitute can have a temporary assignment without a permanent user_shifts row.
  try{
    $subParams=[$endJ,$firstJ];if($onlyUserId!==null)$subParams[]=(int)$onlyUserId;
    $subUsers=Db::all("SELECT sa.substitute_user_id user_id,0 shift_id,sa.from_date from_jdate,sa.to_date to_jdate,CONCAT(uu.first_name,' ',uu.last_name) name,r.title role
      FROM substitute_assignments sa JOIN requests rq ON rq.id=sa.request_id AND rq.status='approved' AND rq.type='annual' AND COALESCE(rq.unit,'daily')='daily'
      JOIN users uu ON uu.id=sa.substitute_user_id AND uu.is_active=1 LEFT JOIN roles r ON r.id=uu.role_id
      WHERE sa.status='active' AND sa.from_date<=? AND sa.to_date>=?".($onlyUserId!==null?' AND sa.substitute_user_id=?':''),$subParams);
    $assigns=array_merge($assigns,$subUsers);
  }catch(Throwable $e){/* Legacy databases can lack substitute_assignments until first use. */}
  $shiftsById = [];
  foreach (Db::all("SELECT * FROM shifts WHERE is_active=1") as $sx) $shiftsById[$sx['id']] = $sx;
  $out = [];
  $reportedUsers=[];
  $progressUsers=count(array_unique(array_column($assigns,'user_id')));
  $progressMax=in_array($GLOBALS['kh_work_progress']['mode']??'',['organization','template-preview'],true)?55:96;
  $employmentWindows=_work_employment_windows();
  $attendanceDetailsByUser=[];
  foreach ($assigns as $a) {
    // Several shift assignments can overlap one month; calculate each user only once.
    $reportUid=(int)$a['user_id'];
    if ($allowedUserIds !== null && !isset($allowedUserIds[$reportUid])) continue;
    if(isset($reportedUsers[$reportUid]))continue;
    $reportedUsers[$reportUid]=true;
    _work_progress_tick(5+(int)floor(($progressMax-5)*max(0,count($reportedUsers)-1)/max(1,$progressUsers)),'Ù…Ø­Ø§Ø³Ø¨Ù‡ Ú©Ø§Ø±Ú©Ø±Ø¯ Ù†ÛŒØ±ÙˆÙ‡Ø§',count($reportedUsers)-1,$progressUsers);
    $employment=$employmentWindows[$reportUid]??[];
    // Select an effective shift within the reporting window, not the first historical assignment.
    $shift=null;
    for($probe=$firstIncludedDay;$probe<=$lastDay;$probe++){
      $probeJ=$prefix.str_pad($probe,2,'0',STR_PAD_LEFT);
      if(!_work_employment_contains($employment,$probeJ))continue;
      $shift=_active_user_shift_assignment($reportUid,$probeJ);
      if($shift)break;
    }
    // Include personnel whose employment/shift begins today or later in the selected
    // organization month, without inventing actual duty or absence for those days.
    if(!$shift&&$organization){
      for($probe=max($firstIncludedDay,$lastDay+1);$probe<=$days;$probe++){
        $probeJ=$prefix.str_pad($probe,2,'0',STR_PAD_LEFT);
        if(!_work_employment_contains($employment,$probeJ))continue;
        $shift=_active_user_shift_assignment($reportUid,$probeJ);
        if($shift)break;
      }
    }
    if(!$shift)continue;
    $dayRows = [];
    if (($shift['type'] ?? '') === 'advanced') {
      foreach (Db::all("SELECT jdate,segments,is_off,day_config FROM shift_days WHERE shift_id=? AND jdate LIKE ?", [$a['shift_id'], $prefix.'%']) as $dr)
        $dayRows[$dr['jdate']] = $dr;
    }
    // Ù…Ø±Ø®ØµÛŒ ØªØ£ÛŒÛŒØ¯Ø´Ø¯Ù‡ Ø¨Ø§ÛŒØ¯ Ø§Ø² Ú©Ø³Ø±ÛŒ Ù‡Ù…Ø§Ù† Ø±ÙˆØ² Ú©Ù… Ø´ÙˆØ¯Ø› Ø¨Ø§Ø²Ù‡â€ŒÙ‡Ø§ÛŒ Ú†Ù†Ø¯Ø±ÙˆØ²Ù‡
    // Ù…Ø·Ø§Ø¨Ù‚ Ú¯Ø²Ø§Ø±Ø´ Ø±ÙˆØ²Ø§Ù†Ù‡ Ø¨ÛŒÙ† Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø¨Ø§Ø²Ù‡ ØªÙ‚Ø³ÛŒÙ… Ù…ÛŒâ€ŒØ´ÙˆÙ†Ø¯. Ù…Ø£Ù…ÙˆØ±ÛŒØª Ù…Ø³ØªÙ‚Ù„ Ù…ÛŒâ€ŒÙ…Ø§Ù†Ø¯.
    $reqAgg = ['annual_min'=>0,'sick_min'=>0,'mission_min'=>0,'unpaid_min'=>0,'ot_req_min'=>0];
    $rqs=Db::all("SELECT type,unit,from_jdate,to_jdate,the_date,from_time,to_time,MAX(minutes) AS minutes
      FROM requests WHERE user_id=? AND status='approved' AND type IN('annual','sick','unpaid','mission','overtime')
      GROUP BY type,unit,from_jdate,to_jdate,the_date,from_time,to_time",[$a['user_id']]);
    // Include the following calendar date for overnight hourly leave, but
    // never charge the next date's request minutes to this reporting period.
    $lastActualDate=$prefix.str_pad($lastDay,2,'0',STR_PAD_LEFT);
    $approvedRequestDays=$lastDay>=$firstIncludedDay
      ?ShiftCalc::approvedRequestDays($rqs,$fromJdate,ShiftCalc::jdateAddDays($lastActualDate,1))
      :[];
    foreach($approvedRequestDays as $reqDate=>$types){
      if($reqDate>$lastActualDate||!_work_employment_contains($employment,$reqDate))continue;
      foreach($types as $type=>$request){
        $mins=0;$dailyDuty=null;
        foreach($request['coverage'] as $coverage){
          if(in_array($type,['annual','sick','unpaid'],true)&&$coverage['unit']!=='hourly'){
            if($dailyDuty===null){
              $leaveShift=_active_user_shift_assignment($a['user_id'],$reqDate);
              $leaveDay=($leaveShift['type']??'')==='advanced'?_shift_day_row($leaveShift['shift_id']??$leaveShift['id'],$reqDate):null;
              $dailyDuty=_work_leave_daily_duty($leaveShift,$reqDate,$leaveDay);
            }
            $mins+=$dailyDuty;
          }else $mins+=(int)$coverage['minutes'];
        }
        $key=$type==='overtime'?'ot_req_min':$type.'_min';
        $reqAgg[$key]+=$mins;
      }
    }
    $leaveCoverageForDate=static fn(string $jdate)=>ShiftCalc::approvedLeaveRequestsForDate($approvedRequestDays,$jdate);
    // Ø¬Ù„Ø³Ø§Øª Ø«Ø¨Øªâ€ŒØ­Ø¶ÙˆØ± Ú©Ø§Ø±Ø¨Ø± Ø¯Ø± Ø§ÛŒÙ† Ù…Ø§Ù‡ (Ø¨Ø± Ø§Ø³Ø§Ø³ ØªØ§Ø±ÛŒØ® Ù…ÛŒÙ„Ø§Ø¯ÛŒÙ Ù…ØªÙ†Ø§Ø¸Ø± Ø¨Ø§ Ù‡Ø± Ø±ÙˆØ² Ø´Ù…Ø³ÛŒ)
    $tot = ['friday_overtime'=>0,'worked'=>0,'in_shift'=>0,'expected'=>0,'overtime'=>0,'shortage'=>0,'night'=>0,'friday'=>0,'holiday'=>0,'late_in'=>0,'early_out'=>0,'surplus'=>0,'adjusted_ot'=>0,'present_days'=>0,'absent_min'=>0];
    if($organization&&$lastDay<$firstIncludedDay)$tot['gps_inactive_minutes']=$tot['internet_inactive_minutes']=0;
    $metricDetails=[];
    $batchRows=$lastDay>=$firstIncludedDay
      ? ($preloadedAttendanceByUser!==null?($preloadedAttendanceByUser[$reportUid]??[]):_work_report_attendance_batch($reportUid,$fromJdate,$prefix.str_pad($lastDay,2,'0',STR_PAD_LEFT)))
      : [];
    for ($d=$firstIncludedDay; $d<=$lastDay; $d++) {
      $jdate = $prefix.str_pad($d,2,'0',STR_PAD_LEFT);
      if(!_work_employment_contains($employment,$jdate))continue;
      // Resolve the effective assignment on each date, including substitute shifts.
      // A single month may span several shift assignments.
      $dayShift = _active_user_shift_assignment($a['user_id'], $jdate);
      if (!$dayShift) {
        // A punch on a date with no effective shift is still an attendance
        // finding even though it contributes no scheduled work or absence.
        if($includeAttendanceDetails){
          $unassignedRows=_attendance_rows_for_jdate($a['user_id'],$jdate,true,false,$batchRows);
          if($unassignedRows){
            $findingDay=['jdate'=>str_replace('-','/',$jdate),
              'punches'=>array_values(array_map(static fn($row)=>[
                'in_full'=>$row['check_in']??null,'out_full'=>$row['check_out']??null
              ],$unassignedRows)),
              'expected'=>'00:00','shortage'=>'00:00','absence_shortage'=>'00:00',
              'absent'=>0,'late_in'=>'00:00','early_out'=>'00:00'];
            $findingDay=_attendance_finding_day_metadata_for_shift($findingDay,null,null);
            $findingDay['effective_shift_title']='Ø¨Ø¯ÙˆÙ† Ø´ÛŒÙØª';
            $attendanceDetailsByUser[$reportUid][]=$findingDay;
          }
        }
        continue;
      }
      $shift = $dayShift;
      // Monthly work owns the complete session on its check-in date, including next-day checkout.
      $rows = _attendance_rows_for_jdate($a['user_id'], $jdate, true, false,$batchRows);
      $dr = (($shift['type']??'')==='advanced') ? _shift_day_row($shift['shift_id']??$shift['id'], $jdate) : null;
      $isHol = ShiftCalc::effectiveHoliday($jdate);
      // Ù…Ø­Ø§Ø³Ø¨Ù‡Ù” Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø¨Ø¯ÙˆÙ† ØªØ±Ø¯Ø¯ Ù†ÛŒØ² Ø¨Ø§ÛŒØ¯ Ø¯Ù‚ÛŒÙ‚Ø§Ù‹ Ø§Ø² Ù‡Ù…Ø§Ù† Ù…ÙˆØªÙˆØ± Ù…Ø­Ø§Ø³Ø¨Ù‡Ù”
      // Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø¯Ø§Ø±Ø§ÛŒ ØªØ±Ø¯Ø¯ Ø¹Ø¨ÙˆØ± Ú©Ù†Ø¯Ø› Ù…Ø®ØµÙˆØµØ§Ù‹ Ø¨Ø±Ø§ÛŒ Ø´ÛŒÙØª Ø®ÙˆØ¯Ú©Ø§Ø±ØŒ Ø¬Ù…Ø¹Ù‡ØŒ ØªØ¹Ø·ÛŒÙ„
      // Ùˆ Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø¨Ø¯ÙˆÙ† Ù…ÙˆØ¸ÙÛŒ. Ø¯Ø± ØºÛŒØ± Ø§ÛŒÙ† ØµÙˆØ±Øª Ú¯Ø²Ø§Ø±Ø´ Ù…Ø§Ù‡Ø§Ù†Ù‡ Ù…ÛŒâ€ŒØªÙˆØ§Ù†Ø³Øª ÛŒÚ© Ø±ÙˆØ²
      // Ø¢Ø²Ø§Ø¯ Ø±Ø§ Ø¨Ù‡ Ø§Ø´ØªØ¨Ø§Ù‡ ØºÛŒØ¨Øª Û·:Û³Û³ Ø«Ø¨Øª Ú©Ù†Ø¯.
      $sessions = array_map(fn($r)=>['in'=>strtotime($r['check_in']),'out'=>$r['check_out']?strtotime($r['check_out']):($throughJdate!==null?$reportNow:null),'clip_start'=>strtotime($r['_clip_start'] ?? '1970-01-01 00:00:00'),'clip_end'=>strtotime($r['_clip_end'] ?? '2999-01-01 00:00:00')], $rows);
      $w = ShiftCalc::dayWork($shift, $jdate, $dr, $sessions, $isHol);
      $hasOpenSession=(bool)array_filter($rows,static fn($r)=>empty($r['check_out']));
      $isInCurrentReport=$throughJdate!==null&&strcmp($jdate,$throughJdate)<=0;
      $fullExpected=max(0,(int)($w['expected']??0));
      $elapsedExpected=$isInCurrentReport?ShiftCalc::elapsedExpectedMinutes($shift,$jdate,$dr,$reportNow):null;
      $isAsOfDay=false; // Only fully completed dates are included; open sessions must not be finalized as shortages.
      // Do not prorate past scheduled shifts by the current clock time.

      if (!$rows) {
        // Ù…ÙˆØ¸ÙÛŒ Ù…Ø§Ù‡Ø§Ù†Ù‡ Ø¨Ø§ÛŒØ¯ Ø­ØªÛŒ Ø¯Ø± Ø±ÙˆØ² ØºÛŒØ¨Øª Ù‡Ù… Ø¯Ø± Ù…Ø¬Ù…ÙˆØ¹ Ø«Ø¨Øª Ø´ÙˆØ¯.
        // ØºÛŒØ¨Øª Ù‡Ù…Ø§Ù† Ù…ÙˆØ¸ÙÛŒÙ Ø§Ù†Ø¬Ø§Ù…â€ŒÙ†Ø´Ø¯Ù‡ Ø§Ø³ØªØ› Ø¨Ù†Ø§Ø¨Ø±Ø§ÛŒÙ† Ø­Ø°Ù expected Ø§Ø²
        // Ø§ÛŒÙ† Ø±ÙˆØ²Ù‡Ø§ Ø¨Ø§Ø¹Ø« Ú©Ù…â€ŒÙ†Ù…Ø§ÛŒÛŒ Ù…ÙˆØ¸ÙÛŒ Ù…Ø§Ù‡Ø§Ù†Ù‡ Ù…ÛŒâ€ŒØ´Ø¯.
        $dayExpected = max(0, (int)($w['expected'] ?? 0));
        $dayExempt=ShiftCalc::approvedLeaveCoverageMinutes($shift,$jdate,$dr,$leaveCoverageForDate($jdate));
        $dayAbsent=($isAsOfDay&&$elapsedExpected===null)?0:max(0,$dayExpected-$dayExempt);
        $tot['expected'] += $dayExpected;
        $tot['absent_min'] += $dayAbsent;
        if($includeAttendanceDetails){
          $absenceFlag=(!$isHol&&!ShiftCalc::isFriday($jdate)&&$dayExpected>0&&$dayExempt<=0)?1:0;
          $findingDay=['jdate'=>str_replace('-','/',$jdate),'punches'=>[],
            'expected'=>_hm_min($dayExpected),'shortage'=>_hm_min($dayAbsent),
            'absence_shortage'=>_hm_min($dayAbsent),'absent'=>$absenceFlag,
            'late_in'=>'00:00','early_out'=>'00:00'];
          $attendanceDetailsByUser[$reportUid][]=_attendance_finding_day_metadata_for_shift($findingDay,$shift,$dr);
        }
        continue;
      }
      if($hasOpenSession)$w['shortage']=0;
      if($hasOpenSession)$w['early_out']=0;
      $dayExempt=ShiftCalc::approvedLeaveCoverageMinutes($shift,$jdate,$dr,$leaveCoverageForDate($jdate));
      if($dayExempt>0)$w['shortage']=max(0,(int)($w['shortage']??0)-$dayExempt);
      if($includeAttendanceDetails){
        $findingPunches=array_values(array_map(static fn($row)=>[
          'in_full'=>$row['check_in']??null,'out_full'=>$row['check_out']??null
        ],$rows));
        $findingDay=['jdate'=>str_replace('-','/',$jdate),'punches'=>$findingPunches,
          'expected'=>_hm_min($w['expected']??0),'shortage'=>_hm_min($w['shortage']??0),
          'surplus'=>_hm_min($w['surplus']??0),
          'absence_shortage'=>_hm_min($w['shortage']??0),'absent'=>0,
          'late_in'=>_hm_min($w['late_in']??0),'early_out'=>_hm_min($w['early_out']??0)];
        $attendanceDetailsByUser[$reportUid][]=_attendance_finding_day_metadata_for_shift($findingDay,$shift,$dr);
      }
      $adj = _attendance_adjusted_overtime($a['user_id'],$jdate);
      if ($adj > 0) { $use = min($adj, (int)($w['surplus'] ?? 0)); $w['overtime'] = (int)($w['overtime'] ?? 0) + $use; $w['surplus'] = max(0, (int)($w['surplus'] ?? 0) - $use); $w['adjusted_ot'] = $use; }
      foreach (['worked','in_shift','expected','overtime','shortage','night','friday','holiday','late_in','early_out','surplus','adjusted_ot'] as $k) $tot[$k]+=($w[$k] ?? 0);
      // Keep the exact contribution to the displayed monthly total, not a second calculation.
      $metrics=array_intersect_key($w,array_flip(['late_in','early_out','night','overtime','surplus']));
      if(array_sum($metrics)>0){
        $cfg=ShiftCalc::parseJson($dr['day_config']??null);
        $metricDetails[]=['jdate'=>$jdate,'metrics'=>$metrics,'shift'=>$shift['title']??'','shift_type'=>$shift['type']??'',
          'segments'=>array_values(array_map(static fn($s)=>['s'=>$s['s']??null,'e'=>$s['e']??null],ShiftCalc::daySegments($shift,$jdate,$dr)?:[])),
          'in'=>$w['in']??null,'out'=>$w['out']??null,'worked'=>(int)($w['worked']??0),'expected'=>(int)($w['expected']??0),
          'adjusted_ot'=>(int)($w['adjusted_ot']??0),'late_ok'=>(int)($cfg['late_ok']??0),'early_ok'=>(int)($cfg['early_ok']??0),
          'night_start'=>$shift['night_start']??'22:00','night_end'=>$shift['night_end']??'06:00',
          'punches'=>array_values(array_map(static fn($r)=>['in'=>$r['check_in']??null,'out'=>$r['check_out']??null],$rows))];
      }
      // Ø¬Ù…Ø¹Ù‡ Ú©Ø§Ø±ÛŒ Ø§Ø¶Ø§ÙÙ‡ Ø¨Ø± Ø³Ø§Ø¹Øª Ù…ÙˆØ¸ÙÛŒØŒ Ù…Ø³ØªÙ‚Ù„ Ø§Ø² Ø¬Ù…Ø¹Ù‡ Ú©Ø§Ø±ÛŒ Ù¾Ø§ÛŒÙ‡ Ø¯Ø± Ú¯Ø²Ø§Ø±Ø´ Ø³Ø§Ø²Ù…Ø§Ù†ÛŒ.
      // Friday worked minutes are already included in 'friday'; do not add them a second time.
      // Friday overtime is the Friday work itself; never add a separate overtime bucket.
      if ($w['worked']>0) $tot['present_days']++;
    }
    // Reconcile the monthly detail with the canonical report returned to the
    // attendance UI. Previously this independent loop could show 02:02 shortage
    // when all visible daily rows showed 00:00.
    // Findings tabs consume the daily details collected above. Re-running the
    // full owned daily report for every employee repeats the same shift/session
    // work and can exceed the browser's report timeout for organization ranges.
    if ($lastDay > 0 && !$includeAttendanceDetails) {
      try {
        require_once (is_file(__DIR__.'/../app/api/admin-attendance-report-owned.php')?__DIR__.'/../app/api/admin-attendance-report-owned.php':__DIR__.'/../khat-yar.ir/api/admin-attendance-report-owned.php');
        $monthlyTo=$prefix.str_pad($lastDay,2,'0',STR_PAD_LEFT);
        $dailyReport=WorkReportReadScope::totals(static fn()=>attendance_report_owned_by_entry_date($reportUid,$fromJdate,$monthlyTo,true));
        if($includeAttendanceDetails&&isset($dailyReport['days'])&&is_array($dailyReport['days']))$attendanceDetailsByUser[$reportUid]=array_values(array_filter($dailyReport['days'],static function($day)use($employment){$date=ShiftCalc::normJdate($day['jdate']??$day['date']??'');return $date&&_work_employment_contains($employment,$date);}));
        $dailyTotals=_work_month_daily_attendance_totals($dailyReport,max(0,$lastDay-$firstIncludedDay+1));
        if ($dailyTotals !== null) {
          foreach ($dailyTotals as $field=>$minutes) $tot[$field]=$minutes;
        } else {
          error_log('monthly work daily reconciliation unavailable for user '.$reportUid);
        }
      } catch (Throwable $reconciliationError) {
        error_log('monthly work daily reconciliation failed for user '.$reportUid.': '.$reconciliationError->getMessage());
      }
    }
    // Preserve daily shortages until export; absence remains a separate bucket.
    $tot['shortage']=_work_month_net_shortage($tot,$reqAgg);
    if($lastDay<$firstIncludedDay || work_deduction_security_exempt($reportUid))$tot['device_off_union_minutes']=0;
    $tot['settlement_policy_version']=2;
    unset($tot['credited_exemption'],$tot['presence_for_shortage']);
    // Keep regular overtime and Friday/holiday work as disjoint minute buckets.
    // The monthly visible overtime is their sum, matching daily total_overtime.
    // Apply the monthly cap to regular overtime only, not to Friday/holiday work.
    $tot['regular_overtime']=max(0,(int)($tot['overtime']??0));
    $tot['friday_overtime']=max(0,(int)($tot['friday']??0));
    $tot['holiday_overtime']=max(0,(int)($tot['holiday']??0));
    $tot['holiday_friday_overtime']=$tot['friday_overtime']+$tot['holiday_overtime'];
    // Gross time is the sum of daily detail, irrespective of payroll caps.
    $tot['total_overtime']=$tot['regular_overtime']+$tot['holiday_friday_overtime'];
    // 'overtime' is the regular-only column in daily/monthly reports.
    // Friday and holiday minutes are exposed separately and in total_overtime.
    $tot['overtime']=$tot['regular_overtime'];
    // Automatic shifts have no monthly overtime ceiling, regardless of legacy DB settings.
    $monthlyCap=(($shift['type']??'')==='auto')?0:max(0,(int)($shift['monthly_ot_cap']??0));
    $tot['monthly_ot_cap']=$monthlyCap;
    $tot['payable_regular_overtime']=$monthlyCap>0?min($tot['regular_overtime'],$monthlyCap):$tot['regular_overtime'];
    $tot['capped_overtime_minutes']=$tot['regular_overtime']-$tot['payable_regular_overtime'];
    $tot['payable_total_overtime']=$tot['payable_regular_overtime']+$tot['holiday_friday_overtime'];
    $out[] = array_merge(['user_id'=>$a['user_id'],'name'=>$a['name'],'role'=>$a['role'],'shift'=>$shift['title'],'shift_type'=>$shift['type']??'auto','metric_details'=>$metricDetails], $tot, $reqAgg, $includeAttendanceDetails?['attendance_details'=>$attendanceDetailsByUser[$reportUid]??[]]:[]);
  }
  return $out;
}

// Ù…Ø¬ÙˆØ² Ù…Ø³ØªÙ‚Ù„ Ú¯Ø²Ø§Ø±Ø´ Ú©Ø§Ø±Ú©Ø±Ø¯ Ù…Ø§Ù‡Ø§Ù†Ù‡Ø› Ø¨Ø§ Ø¯Ø³ØªØ±Ø³ÛŒ Ø´ÛŒÙØª Ùˆ Ø­Ø¶ÙˆØ± Ø§Ø´ØªØ±Ø§Ú© Ù†Ø¯Ø§Ø±Ø¯.
function _monthly_work_report_need($u){
  $row=Db::one("SELECT value FROM app_settings WHERE `key`='role_perms' LIMIT 1");
  if(!$row)return; // Ø³Ø§Ø²Ú¯Ø§Ø± Ø¨Ø§ Ø­Ø§Ù„Øª Ù¾ÛŒØ´â€ŒÙØ±Ø¶ Ù¾Ù†Ù„: Ø¨Ø¯ÙˆÙ† Ù¾ÛŒÚ©Ø±Ø¨Ù†Ø¯ÛŒ Ù‡Ù…Ù‡Ù” Ø¢ÛŒØªÙ…â€ŒÙ‡Ø§ Ù…Ø¬Ø§Ø²Ù†Ø¯.
  $cfg=json_decode((string)$row['value'],true);
  $rid=(string)($u['role_id']??'');
  if(!is_array($cfg)||!array_key_exists($rid,$cfg))return;
  $items=is_array($cfg[$rid])?$cfg[$rid]:[];
  if(!in_array('monthlyworkreport',$items,true))Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ú¯Ø²Ø§Ø±Ø´ Ú©Ø§Ø±Ú©Ø±Ø¯ Ù…Ø§Ù‡Ø§Ù†Ù‡ Ø¨Ø±Ø§ÛŒ Ø³Ù…Øª Ø´Ù…Ø§ ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª',403);
}

// ØªØ¨ Ø¨Ø±Ø±Ø³ÛŒ Ú©Ø§Ø±Ú©Ø±Ø¯ØŒ Ø²ÛŒØ±Ù…Ø¬Ù…ÙˆØ¹Ù‡ Ú¯Ø²Ø§Ø±Ø´ ØªØ±Ø¯Ø¯ Ø§Ø³ØªØ› Ù…Ø¬ÙˆØ² Ú¯Ø²Ø§Ø±Ø´ Ù…Ø§Ù‡Ø§Ù†Ù‡ Ù…Ø³ØªÙ‚Ù„ Ø±Ø§ Ù†Ù…ÛŒâ€ŒØ®ÙˆØ§Ù‡Ø¯.
function _attendance_work_review_need($u){
  $row=Db::one("SELECT value FROM app_settings WHERE `key`='role_perms' LIMIT 1");
  if(!$row)return;
  $cfg=json_decode((string)$row['value'],true);
  $rid=(string)($u['role_id']??'');
  if(!is_array($cfg)||!array_key_exists($rid,$cfg))return;
  $items=is_array($cfg[$rid])?$cfg[$rid]:[];
  if(!in_array('attreport',$items,true))Http::error('Ø¯Ø³ØªØ±Ø³ÛŒ Ú¯Ø²Ø§Ø±Ø´ ØªØ±Ø¯Ø¯ Ø¨Ø±Ø§ÛŒ Ø³Ù…Øª Ø´Ù…Ø§ ÙØ¹Ø§Ù„ Ù†ÛŒØ³Øª',403);
}

function _attendance_finding_segments($shift,$jdate,$dayRow=null){
  if(!$shift)return [];
  if(!empty($dayRow['composite_parts'])){
    $segments=[];
    foreach($dayRow['composite_parts'] as $part){
      foreach(_attendance_finding_segments($part['shift']??null,$jdate,$part['day_row']??null) as $segment)$segments[]=$segment;
    }
    return $segments;
  }
  if(($shift['type']??'')==='advanced'&&!$dayRow)$dayRow=_shift_day_row($shift['shift_id']??$shift['id']??0,$jdate);
  return ShiftCalc::daySegments($shift,$jdate,$dayRow)?:[];
}

function _attendance_finding_day_metadata_for_shift(array $day,$shift,$dayRow=null): array {
  $jdate=ShiftCalc::normJdate($day['jdate']??$day['date']??'');
  if(!$jdate)return $day;
  $segments=_attendance_finding_segments($shift,$jdate,$dayRow);
  $punches=is_array($day['punches']??null)?$day['punches']:[];
  $segmentCount=count($segments);
  $minutes=static function($value){
    if(is_numeric($value))return max(0,(int)$value);
    if(preg_match('/^(\d+):(\d{2})$/',(string)$value,$m))return (int)$m[1]*60+(int)$m[2];
    return 0;
  };
  $base=ShiftCalc::jdateToTs($jdate);
  $scheduledStart=null;$scheduledEnd=null;
  if($base!==null)foreach($segments as $segment){
    $window=ShiftCalc::segmentWindow($segment,$base);
    if(!$window)continue;
    $scheduledStart=$scheduledStart===null?$window[0]:min($scheduledStart,$window[0]);
    $scheduledEnd=$scheduledEnd===null?$window[1]:max($scheduledEnd,$window[1]);
  }
  $checkins=[];$segmentAttendanceCounts=array_fill(0,$segmentCount,0);$outsideMismatch=false;
  $hasOpenPunch=false;$firstCompleteIn=null;$lastCompleteOut=null;
  if($punches){
    foreach($punches as $punch){
      $in=!empty($punch['in_full'])?strtotime((string)$punch['in_full']):0;
      $isOpen=empty($punch['out_full']);
      if($isOpen)$hasOpenPunch=true;
      $out=$isOpen?time():strtotime((string)$punch['out_full']);
      if(!$in||!$out)continue;
      [$in,$out]=ShiftCalc::normalizeSessionPair($in,$out);
      if($out<=$in)continue;
      $inKey=date('Y-m-d H:i:s',$in);
      $checkins[$inKey]=($checkins[$inKey]??0)+1;
      if(!$isOpen){
        $firstCompleteIn=$firstCompleteIn===null?$in:min($firstCompleteIn,$in);
        $lastCompleteOut=$lastCompleteOut===null?$out:max($lastCompleteOut,$out);
      }
      // Automatic/floating shifts, off-days, and unassigned days may have no
      // fixed windows. Without a window, attendance itself cannot prove a
      // mismatch; repeated check-ins are still detected below.
      if($segmentCount===0)continue;
      $matchedSegments=[];
      foreach($segments as $segmentIndex=>$segment){
        $allowed=$segment;
        $allowed['s']=$segment['es']??$segment['s']??null;
        $allowed['e']=$segment['le']??$segment['e']??null;
        $window=ShiftCalc::segmentWindow($allowed,$base);
        if($window&&ShiftCalc::overlapMinutes($in,$out,$window[0],$window[1])>0){$matchedSegments[]=$segmentIndex;$segmentAttendanceCounts[$segmentIndex]++;}
      }
      if(!$matchedSegments)$outsideMismatch=true;
    }
  }
  $mismatchDetails=[];
  $expected=$minutes($day['expected']??0);
  $shortage=$minutes($day['shortage']??0);
  $surplus=$minutes($day['surplus']??0);
  $majorThreshold=max(60,(int)ceil($expected*0.2));
  $edgeDeviation=0;
  if($scheduledStart!==null&&$scheduledEnd!==null&&$firstCompleteIn!==null&&$lastCompleteOut!==null)
    $edgeDeviation=(int)floor(max(abs($firstCompleteIn-$scheduledStart),abs($lastCompleteOut-$scheduledEnd))/60);
  $majorShiftMismatch=$segmentCount>0&&$expected>0&&!$hasOpenPunch&&$firstCompleteIn!==null&&
    $edgeDeviation>=$majorThreshold&&max($shortage,$surplus)>=$majorThreshold;
  if($majorShiftMismatch){
    if($outsideMismatch)$mismatchDetails[]='Ø¬Ù„Ø³Ù‡ Ø®Ø§Ø±Ø¬ Ø§Ø² Ù¾Ù†Ø¬Ø±Ù‡â€ŒÙ‡Ø§ÛŒ Ù…Ø¬Ø§Ø² Ø´ÛŒÙØª';
    $mismatchDetails[]='Ø§Ø®ØªÙ„Ø§Ù Ø²ÛŒØ§Ø¯ Ø²Ù…Ø§Ù† ÙˆØ±ÙˆØ¯/Ø®Ø±ÙˆØ¬ Ø¨Ø§ Ø´ÛŒÙØª: '.sprintf('%02d:%02d',intdiv($edgeDeviation,60),$edgeDeviation%60);
    $balanceDetails=[];
    if($shortage>=$majorThreshold)$balanceDetails[]='Ú©Ø³Ø±ÛŒ Ú©Ø§Ø± '.sprintf('%02d:%02d',intdiv($shortage,60),$shortage%60);
    if($surplus>=$majorThreshold)$balanceDetails[]='Ù…Ø§Ø²Ø§Ø¯ Ø­Ø¶ÙˆØ± '.sprintf('%02d:%02d',intdiv($surplus,60),$surplus%60);
    if($balanceDetails)$mismatchDetails[]=implode('ØŒ ',$balanceDetails);
  }
  $duplicate=(bool)array_filter($checkins,static fn($count)=>$count>1);
  if((bool)array_filter($segmentAttendanceCounts,static fn($count)=>$count>1))$duplicate=true;
  if($segmentCount>0&&count($punches)>$segmentCount)$duplicate=true;
  $day['effective_shift_title']=$shift['title']??$shift['name']??null;
  $day['effective_shift_type']=$shift['type']??null;
  $day['shift_segments']=array_values(array_map(static fn($segment)=>[
    's'=>$segment['s']??null,'e'=>$segment['e']??null,
    'es'=>$segment['es']??null,'ls'=>$segment['ls']??null,
    'ee'=>$segment['ee']??null,'le'=>$segment['le']??null,
  ],$segments));
  $day['attendance_session_count']=count($punches);
  $day['duplicate_attendance']=$duplicate;
  $day['shift_mismatch']=(bool)$mismatchDetails;
  $day['shift_mismatch_details']=$mismatchDetails;
  return $day;
}

function _attendance_finding_day_metadata(int $userId,array $day): array {
  $jdate=ShiftCalc::normJdate($day['jdate']??$day['date']??'');
  if(!$jdate)return $day;
  $shift=_active_user_shift_assignment($userId,$jdate);
  $dayRow=$shift&&($shift['type']??'')==='advanced'?_shift_day_row($shift['shift_id']??$shift['id']??0,$jdate):null;
  return _attendance_finding_day_metadata_for_shift($day,$shift,$dayRow);
}

function _final_work_month($y,$m){
  static $ready=false;
  if(!$ready){
    // Existing production tables are often readable even when CREATE permission
    // is restricted. A read-only work-report path must not fail on redundant DDL.
    try {
      Db::run("CREATE TABLE IF NOT EXISTS finalized_work_months (jy SMALLINT NOT NULL,jm TINYINT NOT NULL,monthly_json LONGTEXT NOT NULL,daily_json LONGTEXT NOT NULL,finalized_by BIGINT NULL,finalized_at DATETIME DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(jy,jm)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
    } catch (Throwable $ddlFailure) {
      try {
        Db::one("SELECT jy FROM finalized_work_months LIMIT 1");
      } catch (Throwable $readFailure) {
        throw $ddlFailure;
      }
      error_log('finalized_work_months: existing table readable; skipped unavailable CREATE permission');
    }
    $ready=true;
  }
  return Db::one("SELECT * FROM finalized_work_months WHERE jy=? AND jm=?",[$y,$m]);
}
function _work_snapshot_decode($json){
  $data=json_decode((string)$json,true,512,JSON_THROW_ON_ERROR);
  if(!is_array($data))throw new RuntimeException('Invalid work month snapshot');
  return $data;
}
function _work_only_active_users($rows){
  if(!$rows)return [];
  $active=Db::all("SELECT id FROM users WHERE is_active=1");
  $allowed=array_fill_keys(array_map('intval',array_column($active,'id')),true);
  return array_values(array_filter($rows,static fn($r)=>isset($allowed[(int)($r['user_id']??0)])));
}
function _work_month_rows($y,$m){
  $final=_final_work_month($y,$m);
  return _work_only_active_users($final?_work_snapshot_decode($final['monthly_json']):_shift_month_report($y,$m));
}
function _work_month_people($includeEmploymentWindows=true){
  $people=Db::all("SELECT u.id,u.first_name,u.last_name,u.username,u.national_code,u.personnel_code,u.zone_id,z.name AS zone_name FROM users u LEFT JOIN zones z ON z.id=u.zone_id WHERE u.is_active=1");
  // The finalization test intentionally evaluates this helper on its own.
  $windows=$includeEmploymentWindows&&function_exists('_work_employment_windows')?_work_employment_windows():[];
  $byId=[];foreach($people as $person){
    if(isset($windows[(int)$person['id']]['start'])&&$windows[(int)$person['id']]['start']!=='')$person['employment_start_date']=$windows[(int)$person['id']]['start'];
    $byId[(int)$person['id']]=$person;
  }
  return $byId;
}
function _work_organization_person($row,$livePeople,$daily){
  if(isset($row['organization_person'])&&is_array($row['organization_person']))return $row['organization_person'];
  $uid=(int)$row['user_id'];
  if($livePeople!==null)return $livePeople[$uid]??[];
  $person=$daily[$uid]['user']??[];
  return ['id'=>$uid,'first_name'=>$person['name']??$row['name']??'','last_name'=>'','personnel_code'=>$person['pcode']??'','zone_name'=>''];
}
function _frozen_attendance_report($userId,$from,$to){
  $from=ShiftCalc::normJdate($from);$to=ShiftCalc::normJdate($to);
  if(!$from||!$to||$from>$to)return null;
  [$year,$month]=array_map('intval',explode('-',substr($from,0,7)));
  $parts=[];$hasFrozen=false;
  while(sprintf('%04d-%02d-01',$year,$month)<=$to){
    $first=sprintf('%04d-%02d-01',$year,$month);
    $last=sprintf('%04d-%02d-%02d',$year,$month,ShiftCalc::jMonthDays($year,$month));
    $final=_final_work_month($year,$month);
    $parts[]=['from'=>max($from,$first),'to'=>min($to,$last),'final'=>$final];
    $hasFrozen=$hasFrozen||(bool)$final;
    if(++$month>12){$month=1;$year++;}
  }
  if(!$hasFrozen)return null;
  if(!function_exists('attendance_report_owned_by_entry_date')){
    $reportFile=dirname(__DIR__).'/khat-yar.ir/api/admin-attendance-report-owned.php';
    if(!is_file($reportFile))$reportFile=dirname(__DIR__).'/app/api/admin-attendance-report-owned.php';
    require_once $reportFile;
  }
  $result=null;$days=[];$missing=false;
  foreach($parts as $part){
    if($part['final']){
      $daily=_work_snapshot_decode($part['final']['daily_json']);
      $report=$daily[(int)$userId]??null;
      if(!$report){
        $missing=true;
        $report=['user'=>['id'=>(int)$userId,'name'=>'','pcode'=>''],'shift'=>null,'days'=>[]];
      }
    }else $report=attendance_report_owned_by_entry_date($userId,$part['from'],$part['to'],true);
    if($result===null)$result=$report;
    foreach($report['days']??[] as $day){
      $date=ShiftCalc::normJdate($day['jdate']??$day['date']??'');
      if($date&&$date>=$part['from']&&$date<=$part['to'])$days[$date]=$day;
    }
  }
  ksort($days);
  $result['from']=$from;$result['to']=$to;$result['days']=array_values($days);
  $result['contains_finalized_month']=true;
  if($missing)$result['missing_frozen_person']=true;
  return $result;
}
function _finalize_work_month($year,$month,$userId){
  if($year<1300||$year>1500||$month<1||$month>12)Http::error('ØªØ§Ø±ÛŒØ® Ù†Ø§Ù…Ø¹ØªØ¨Ø±',422);
  $from=sprintf('%04d-%02d-01',$year,$month);
  $to=sprintf('%04d-%02d-%02d',$year,$month,ShiftCalc::jMonthDays($year,$month));
  $today=gregorian_to_jalali((int)date('Y'),(int)date('n'),(int)date('j'));
  if($to>=sprintf('%04d-%02d-%02d',...$today))Http::error('Ù…Ø§Ù‡ Ø¬Ø§Ø±ÛŒ ÛŒØ§ Ø¢ÛŒÙ†Ø¯Ù‡ Ù‚Ø§Ø¨Ù„ Ù†Ù‡Ø§ÛŒÛŒâ€ŒØ³Ø§Ø²ÛŒ Ù†ÛŒØ³Øª',422);
  $lock='khatyar-work-final-'.$year.'-'.$month;
  if((int)(Db::one("SELECT GET_LOCK(?,0) locked",[$lock])['locked']??0)!==1)Http::error('Ù†Ù‡Ø§ÛŒÛŒâ€ŒØ³Ø§Ø²ÛŒ Ø§ÛŒÙ† Ù…Ø§Ù‡ Ø¯Ø± Ø­Ø§Ù„ Ø§Ø¬Ø±Ø§ Ø§Ø³Øª',409);
  try{
    if(_final_work_month($year,$month))Http::error('Ø§ÛŒÙ† Ù…Ø§Ù‡ Ù‚Ø¨Ù„Ø§Ù‹ Ù†Ù‡Ø§ÛŒÛŒ Ø´Ø¯Ù‡ Ø§Ø³Øª',409);
    require_once (is_file(__DIR__.'/../app/api/admin-attendance-report-owned.php')?__DIR__.'/../app/api/admin-attendance-report-owned.php':__DIR__.'/../khat-yar.ir/api/admin-attendance-report-owned.php');
    $rows=_shift_month_report($year,$month);
    $people=_work_month_people();
    foreach($rows as &$row){
      $row['organization_person']=$people[(int)$row['user_id']]??[];
      if(preg_match('/^(?:Ø§Ù¾Ø±Ø§ØªÙˆØ±|Ù†Ø§Ø¸Ø± Ø®Ø·|Ø¨Ø§Ø²Ø±Ø³ Ù…Ù‚ÛŒÙ…)(?:\s|$)/u',trim((string)($row['role']??''))))$row['organization_rotation']=_work_operator_month_rotation((int)$row['user_id'],_work_organization_period($year,$month));
    }
    unset($row);
    $daily=[];
    foreach($people as $uid=>$person){
      $daily[$uid]=attendance_report_owned_by_entry_date($uid,$from,$to,true);
      $daily[$uid]['rotation_person']=$person;
    }
    Db::run("INSERT INTO finalized_work_months(jy,jm,monthly_json,daily_json,finalized_by) VALUES(?,?,?,?,?)",[$year,$month,json_encode($rows,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),json_encode($daily,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),(int)$userId]);
    return ['ok'=>true,'count'=>count($rows)];
  }finally{Db::one("SELECT RELEASE_LOCK(?) released",[$lock]);}
}
route('GET','/api/admin/shift-report/finalization',function($p,$b,$u){
  _monthly_work_report_need($u);$year=(int)($_GET['year']??0);$month=(int)($_GET['month']??0);
  if($year<1300||$year>1500||$month<1||$month>12)Http::error('ØªØ§Ø±ÛŒØ® Ù†Ø§Ù…Ø¹ØªØ¨Ø±',422);
  $final=_final_work_month($year,$month);
  return ['finalized'=>(bool)$final,'finalized_at'=>$final['finalized_at']??null];
},false,ADMIN);
route('POST','/api/admin/shift-report/finalization',function($p,$b,$u){
  _monthly_work_report_need($u);
  return _finalize_work_month((int)($b['year']??0),(int)($b['month']??0),(int)($u['id']??0));
},false,ADMIN);
// Progress is scoped to the authenticated administrator and an unpredictable operation ID.
function _work_report_reuse_path($uid,$y,$m){
  return sys_get_temp_dir().'/khatyar-work-reuse-'.hash('sha256',__DIR__.'|'.(int)$uid.'|'.(int)$y.'|'.(int)$m).'.json';
}
function _work_report_reuse_save($u,$y,$m,$rows){
  // Reuse only complete reconciled results, and only on explicit request.
  foreach($rows as $r)if(!array_key_exists('device_off_union_minutes',$r))return null;
  try{
    $token=bin2hex(random_bytes(16));
    $path=_work_report_reuse_path($u['id'],$y,$m);
    $tmp=tempnam(dirname($path),'khwork-');
    if($tmp===false)return null;
    try{chmod($tmp,0600);$payload=json_encode(['token'=>$token,'at'=>time(),'rows'=>$rows],JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);
      if(file_put_contents($tmp,$payload)===false||!rename($tmp,$path))return null;
    }finally{if(is_file($tmp))@unlink($tmp);}
    return $token;
  }catch(Throwable $e){error_log('work report reuse unavailable: '.$e->getMessage());return null;}
}
function _work_report_reuse_load($u,$y,$m,$token){
  if(!is_string($token)||!preg_match('/^[a-f0-9]{32}$/D',$token))return null;
  $path=_work_report_reuse_path($u['id'],$y,$m);
  if(!is_file($path)||filemtime($path)<time()-300)return null;
  $v=json_decode((string)@file_get_contents($path),true);
  if(!is_array($v)||!is_string($v['token']??null)||!hash_equals($v['token'],$token)||($v['at']??0)<time()-300||!is_array($v['rows']??null))return null;
  return _work_only_active_users($v['rows']);
}
function _work_progress_path($uid,$id){
  if(!is_string($id)||!preg_match('/^[a-f0-9]{32}$/D',$id))return null;
  return sys_get_temp_dir().'/khatyar-work-'.hash('sha256',__DIR__.'|'.(int)$uid.'|'.$id).'.json';
}
function _work_progress_start($u,$mode){
  $path=_work_progress_path($u['id'],$_GET['progress_id']??null);
  if(!$path)return;
  $GLOBALS['kh_work_progress']=['path'=>$path,'mode'=>$mode];
  if(session_status()===PHP_SESSION_ACTIVE)session_write_close();
  if(mt_rand(1,20)===1){foreach(glob(sys_get_temp_dir().'/khatyar-work-*.json')?:[] as $old){if(is_file($old)&&filemtime($old)<time()-3600)@unlink($old);}}
  _work_progress_tick(1,'Ø¢Ù…Ø§Ø¯Ù‡â€ŒØ³Ø§Ø²ÛŒ Ø§Ø·Ù„Ø§Ø¹Ø§Øª');
  register_shutdown_function(static function()use($path){$v=json_decode((string)@file_get_contents($path),true);if(is_array($v)&&($v['percent']??0)<100){$v['ended']=true;@file_put_contents($path,json_encode($v,JSON_UNESCAPED_UNICODE),LOCK_EX);}});
}
function _work_progress_tick($percent,$stage,$done=null,$total=null){
  $ctx=$GLOBALS['kh_work_progress']??null;if(!$ctx)return;
  $path=$ctx['path'];
  if(isset($ctx['batch'])){[$offset,$size,$all]=$ctx['batch'];$percent=min(95,5+(int)floor(90*($offset+$size*max(0,min(100,$percent))/100)/max(1,$all)));$done=$offset;$total=$all;}
  $data=['percent'=>(int)$percent,'stage'=>$stage,'done'=>$done,'total'=>$total];
  // Hundreds of staff can advance the counter within a single second.
  // Coalesce short-lived progress changes to avoid filesystem churn during
  // the expensive payroll calculation. Final completion is never throttled.
  $now=microtime(true);
  $last=$GLOBALS['kh_work_progress_last'][$path]??null;
  if($percent<100 && is_array($last) && $now-($last['at']??0)<0.35 &&
     (int)($last['percent']??-1)>=(int)$percent-1 &&
     (string)($last['stage']??'')===(string)$stage)return;
  $tmp=@tempnam(dirname($path),'khwp-');if(!$tmp)return;
  @chmod($tmp,0600);
  if(@file_put_contents($tmp,json_encode($data,JSON_UNESCAPED_UNICODE))!==false){
    if(@rename($tmp,$path))$GLOBALS['kh_work_progress_last'][$path]=['at'=>$now,'percent'=>$percent,'stage'=>$stage];
  }
  if(is_file($tmp))@unlink($tmp);
}
route('GET','/api/admin/shift-report/progress',function($p,$b,$u){
  _monthly_work_report_need($u);header('Cache-Control: no-store');
  $path=_work_progress_path($u['id'],$_GET['progress_id']??null);
  if(!$path)Http::error('Ø´Ù†Ø§Ø³Ù‡ Ø¹Ù…Ù„ÛŒØ§Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  if(!is_file($path)||filemtime($path)<time()-3600)return ['percent'=>0,'stage'=>'Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ø´Ø±ÙˆØ¹ Ù¾Ø±Ø¯Ø§Ø²Ø´'];
  return json_decode((string)@file_get_contents($path),true)?:['percent'=>0,'stage'=>'Ø¯Ø± Ø§Ù†ØªØ¸Ø§Ø± Ø´Ø±ÙˆØ¹ Ù¾Ø±Ø¯Ø§Ø²Ø´'];
},false,ADMIN);
route('GET', '/api/admin/shift-report', function($p,$b,$u){
  _monthly_work_report_need($u);
  $jy=(int)($_GET['year']??0); $jm=(int)($_GET['month']??0);
  if (!$jy||!$jm) Http::error('Ø³Ø§Ù„ Ùˆ Ù…Ø§Ù‡ Ø´Ù…Ø³ÛŒ Ø±Ø§ Ù…Ø´Ø®Øµ Ú©Ù†ÛŒØ¯',400);
  _work_progress_start($u,'monthly');
  $started=microtime(true);
  $rows=_work_monthly_display_rows($jy,$jm,($_GET['forecast_remaining']??'1')==='1');
  header('Server-Timing: monthly-work;dur='.max(0,round((microtime(true)-$started)*1000)));
  _work_progress_tick(100,'Ù…Ø­Ø§Ø³Ø¨Ù‡ ØªÚ©Ù…ÛŒÙ„ Ø´Ø¯');
  return ['year'=>$jy,'month'=>$jm,'rows'=>$rows,'reuse_token'=>null];
}, false, ADMIN);

// Group only canonical absence findings; keep all underlying daily rows for review.
function _absence_report_parse_role_ids($value): ?array {
  if($value===null||$value==='')return [];
  if(!is_string($value)||strlen($value)>2048)return null;
  $ids=[];
  foreach(explode(',',$value) as $part){
    $id=filter_var(trim($part),FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
    if($id===false)return null;
    $ids[(int)$id]=(int)$id;
    if(count($ids)>100)return null;
  }
  return array_values($ids);
}
function _absence_report_role_matches(int $personRoleId,int $legacyRoleId,array $roleIds): bool {
  if($legacyRoleId>0&&$personRoleId!==$legacyRoleId)return false;
  return !$roleIds||in_array($personRoleId,$roleIds,true);
}
/** Batch-load only authorized attendance rows that can appear in a live incomplete report. */
function _absence_report_candidate_attendance(array $allowed,string $from,string $to): array {
  if(!$allowed||$from===''||$to===''||strcmp($from,$to)>=0)return [];
  $userIds=array_values(array_filter(array_map('intval',array_keys($allowed)),static fn($id)=>$id>0));
  if(!$userIds)return [];
  $attendance=[];
  // Keep the indexed (user_id, check_in) lookup bounded and reuse its rows in the report calculation.
  foreach(array_chunk($userIds,500) as $chunk){
    $marks=implode(',',array_fill(0,count($chunk),'?'));
    foreach(Db::all("SELECT id,user_id,check_in,check_out,method,in_lat,in_lng,out_lat,out_lng,in_station,out_station FROM staff_attendance WHERE user_id IN ($marks) AND check_in>=? AND check_in<? ORDER BY user_id,check_in,id",array_merge($chunk,[$from,$to])) as $row){
      $userId=(int)($row['user_id']??0);
      $checkIn=(string)($row['check_in']??'');
      if($userId>0&&isset($allowed[$userId])&&preg_match('/^\d{4}-\d{2}-\d{2}/',$checkIn))$attendance[$userId][substr($checkIn,0,10)][]=$row;
    }
  }
  return $attendance;
}
function _absence_report_finding_reasons(array $day,bool $includeLateEarly): array {
  $punches=is_array($day['punches']??null)?$day['punches']:[];
  $segments=is_array($day['shift_segments']??null)?$day['shift_segments']:[];
  $reasons=[];
  foreach($punches as $punch)if(empty($punch['out_full'])){$reasons[]='Ø®Ø±ÙˆØ¬ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡';break;}
  if(!empty($day['duplicate_attendance'])||(count($punches)>1&&$segments&&count($punches)>count($segments)))$reasons[]='ØªØ±Ø¯Ø¯ ØªÚ©Ø±Ø§Ø±ÛŒ';
  $details=is_array($day['shift_mismatch_details']??null)?array_values(array_filter(array_map('strval',$day['shift_mismatch_details']))):[];
  $lateDetail='Ø¯ÛŒØ±Ú©Ø±Ø¯ ÙˆØ±ÙˆØ¯ ÙØ±Ø§ØªØ± Ø§Ø² Ù…Ù‡Ù„Øª Ù…Ø¬Ø§Ø²';$earlyDetail='ØªØ¹Ø¬ÛŒÙ„ Ø®Ø±ÙˆØ¬ ÙØ±Ø§ØªØ± Ø§Ø² Ù…Ù‡Ù„Øª Ù…Ø¬Ø§Ø²';
  $minutes=static function($value){
    if(is_numeric($value))return max(0,(int)$value);
    if(preg_match('/^(\d+):(\d{2})$/',(string)$value,$m))return (int)$m[1]*60+(int)$m[2];
    return 0;
  };
  $shiftMismatch=!empty($day['shift_mismatch']);
  $late=in_array($lateDetail,$details,true)||$minutes($day['late_in']??0)>0;
  $early=in_array($earlyDetail,$details,true)||$minutes($day['early_out']??0)>0;
  $structuralMismatch=(bool)array_filter($details,static fn($detail)=>!in_array($detail,[$lateDetail,$earlyDetail],true));
  if($shiftMismatch&&!$details&&!$late&&!$early)$structuralMismatch=true;
  if($structuralMismatch)$reasons[]='Ø¹Ø¯Ù… Ø§Ù†Ø·Ø¨Ø§Ù‚ Ø¨Ø§ Ø´ÛŒÙØª';
  if($includeLateEarly&&$late)$reasons[]='ØªØ£Ø®ÛŒØ± Ø¯Ø± ÙˆØ±ÙˆØ¯';
  if($includeLateEarly&&$early)$reasons[]='ØªØ¹Ø¬ÛŒÙ„ Ø¯Ø± Ø®Ø±ÙˆØ¬';
  return $reasons;
}

function _absence_report_groups(array $rows,array $people,array $filters): array {
  $groups=[];
  $incomplete=($filters['kind']??'absent')==='incomplete';
  $normalize=static fn($v)=>mb_strtolower(trim(str_replace(['ÙŠ','Ùƒ'],['ÛŒ','Ú©'],_app_en_digits((string)$v))),'UTF-8');
  $contains=static fn($value,$query)=>$query===''||mb_strpos($normalize($value),$normalize($query))!==false;
  foreach($rows as $person){
    $id=(int)($person['user_id']??0);
    if(!$id||!isset($people[$id]))continue;
    $meta=$people[$id];
    $group=['user_id'=>$id,'name'=>(string)($person['name']??''),'role'=>(string)($person['role']??''),'shift'=>(string)($person['shift']??''),'personnel_code'=>(string)($meta['personnel_code']??''),'zone_name'=>(string)($meta['zone_name']??''),'line'=>(string)($meta['line']??''),'location'=>(string)($meta['location']??''),'attendance_details'=>[]];
    foreach(['name','personnel_code','line','location'] as $key)if(!$contains($group[$key],$filters[$key]??''))continue 2;
    $dates=[];
    foreach($person['attendance_details']??[] as $day){
      if($incomplete){
        $reasons=_absence_report_finding_reasons($day,!empty($filters['include_late_early']));
        if(!$reasons)continue;
        if(!empty($filters['reason'])&&!in_array($filters['reason'],$reasons,true))continue;
        $day['finding_reasons']=$reasons;
        if(empty($filters['include_late_early'])&&is_array($day['shift_mismatch_details']??null))
          $day['shift_mismatch_details']=array_values(array_filter($day['shift_mismatch_details'],static fn($detail)=>!in_array((string)$detail,['Ø¯ÛŒØ±Ú©Ø±Ø¯ ÙˆØ±ÙˆØ¯ ÙØ±Ø§ØªØ± Ø§Ø² Ù…Ù‡Ù„Øª Ù…Ø¬Ø§Ø²','ØªØ¹Ø¬ÛŒÙ„ Ø®Ø±ÙˆØ¬ ÙØ±Ø§ØªØ± Ø§Ø² Ù…Ù‡Ù„Øª Ù…Ø¬Ø§Ø²'],true)));
      }elseif((int)($day['absent']??0)<=0)continue;
      $date=ShiftCalc::normJdate($day['jdate']??$day['date']??'');
      if(!$date||!$contains($day['effective_shift_title']??$group['shift'],$filters['shift']??''))continue;
      $day['jdate']=str_replace('-','/',$date);
      $group['attendance_details'][]=$day;$dates[$date]=true;
    }
    $count=count($dates);
    if(!$count||$count<($filters['min_days']??0)||$count>($filters['max_days']??PHP_INT_MAX))continue;
    $days=array_keys($dates);sort($days,SORT_STRING);
    $group['absence_days']=$count;$group['first_absence']=str_replace('-','/',$days[0]);$group['last_absence']=str_replace('-','/',$days[$count-1]);
    usort($group['attendance_details'],static fn($a,$b)=>strcmp($a['jdate'],$b['jdate']));
    $groups[]=$group;
  }
  $asc=($filters['sort']??'desc')==='asc';
  usort($groups,static fn($a,$b)=>($asc?1:-1)*($a['absence_days']<=>$b['absence_days'])?:($a['user_id']<=>$b['user_id']));
  $stats=['people'=>count($groups),'days'=>0,'single'=>0,'multiple'=>0,'max'=>0];
  foreach($groups as $g){$n=$g['absence_days'];$stats['days']+=$n;$stats[$n===1?'single':'multiple']++;$stats['max']=max($stats['max'],$n);}
  return ['groups'=>$groups,'stats'=>$stats];
}
function _absence_report_response(array $rows,array $allowed,string $from,string $to,string $kind='absent',array $roleIds=[]): array {
  $filters=['kind'=>$kind,'role_ids'=>$roleIds];
  if($kind==='incomplete'){
    $reason=$_GET['reason']??'';
    if(!in_array($reason,['','Ø®Ø±ÙˆØ¬ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡','ØªØ±Ø¯Ø¯ ØªÚ©Ø±Ø§Ø±ÛŒ','Ø¹Ø¯Ù… Ø§Ù†Ø·Ø¨Ø§Ù‚ Ø¨Ø§ Ø´ÛŒÙØª','ØªØ£Ø®ÛŒØ± Ø¯Ø± ÙˆØ±ÙˆØ¯','ØªØ¹Ø¬ÛŒÙ„ Ø¯Ø± Ø®Ø±ÙˆØ¬'],true))Http::error('Ù†ÙˆØ¹ Ù†Ù‚Øµ ØªØ±Ø¯Ø¯ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
    $includeLateEarly=$_GET['include_late_early']??'0';
    if(!is_string($includeLateEarly)||!in_array($includeLateEarly,['0','1'],true))Http::error('ØªÙ†Ø¸ÛŒÙ… Ù†Ù…Ø§ÛŒØ´ ØªØ£Ø®ÛŒØ± Ùˆ ØªØ¹Ø¬ÛŒÙ„ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
    if($includeLateEarly!=='1'&&in_array($reason,['ØªØ£Ø®ÛŒØ± Ø¯Ø± ÙˆØ±ÙˆØ¯','ØªØ¹Ø¬ÛŒÙ„ Ø¯Ø± Ø®Ø±ÙˆØ¬'],true))Http::error('Ø¨Ø±Ø§ÛŒ ÙÛŒÙ„ØªØ± ØªØ£Ø®ÛŒØ± ÛŒØ§ ØªØ¹Ø¬ÛŒÙ„ØŒ Ú¯Ø²ÛŒÙ†Ù‡Ù” Ù†Ù…Ø§ÛŒØ´ Ø¢Ù†â€ŒÙ‡Ø§ Ø±Ø§ ÙØ¹Ø§Ù„ Ú©Ù†ÛŒØ¯',422);
    $filters['reason']=$reason;
    $filters['include_late_early']=$includeLateEarly==='1';
  }
  foreach(['name','personnel_code','line','location','shift'] as $key){
    $value=$_GET[$key]??'';
    if(!is_string($value)||mb_strlen($value)>150)Http::error('ÙÛŒÙ„ØªØ± Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
    $filters[$key]=trim($value);
  }
  foreach(['min_days'=>0,'max_days'=>366,'page'=>1,'page_size'=>25] as $key=>$default){
    $value=filter_var($_GET[$key]??$default,FILTER_VALIDATE_INT);
    if($value===false||$value<($key==='page'||$key==='page_size'?1:0)||$value>($key==='page'?1000000:($key==='page_size'?100:366)))Http::error('ÙÛŒÙ„ØªØ± Ø¹Ø¯Ø¯ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
    $filters[$key]=$value;
  }
  if($filters['min_days']>$filters['max_days'])Http::error('Ø­Ø¯Ø§Ù‚Ù„ Ø±ÙˆØ² Ø§Ø² Ø­Ø¯Ø§Ú©Ø«Ø± Ø¨ÛŒØ´ØªØ± Ø§Ø³Øª',422);
  $filters['sort']=$_GET['sort']??'desc';
  if(!in_array($filters['sort'],['asc','desc'],true))Http::error('ØªØ±ØªÛŒØ¨ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  $people=[];
  if($allowed){
    foreach(_work_month_people(false) as $id=>$person)if(isset($allowed[$id]))$people[$id]=$person;
    if(_db_table_exists_safe('user_lines')&&_db_table_exists_safe('lines')){
      $station=_db_col_exists_safe('lines','station_name')?',l.station_name':'';
      $lineMeta=[];
      foreach(Db::all("SELECT ul.user_id,l.code".$station." FROM user_lines ul JOIN `lines` l ON l.id=ul.line_id ORDER BY l.code") as $line){
        $id=(int)$line['user_id'];if(!isset($people[$id]))continue;
        if(!empty($line['code']))$lineMeta[$id]['line'][(string)$line['code']]=true;
        if(!empty($line['station_name']))$lineMeta[$id]['location'][(string)$line['station_name']]=true;
      }
      foreach($lineMeta as $id=>$meta)foreach($meta as $key=>$values)$people[$id][$key]=implode('ØŒ ',array_keys($values));
    }
  }
  $report=_absence_report_groups($rows,$people,$filters);
  if(($_GET['export']??'')==='1')_absence_report_export($report,$from,$to,$filters);
  $page=min($filters['page'],max(1,(int)ceil($report['stats']['people']/$filters['page_size'])));
  return ['from'=>$from,'to'=>$to,'rows'=>array_slice($report['groups'],($page-1)*$filters['page_size'],$filters['page_size']),'stats'=>$report['stats'],'page'=>$page,'page_size'=>$filters['page_size'],'total'=>$report['stats']['people']];
}
function _absence_report_workbook(array $report,string $from,string $to,array $filters): array {
  $incomplete=($filters['kind']??'absent')==='incomplete';
  $summary=new XlsxWriter(['Ø±Ø¯ÛŒÙ','Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ','Ú©Ø¯ Ù¾Ø±Ø³Ù†Ù„ÛŒ','Ø³Ù…Øª','Ù…Ù†Ø·Ù‚Ù‡','Ø®Ø·','Ù…Ø­Ù„ Ø®Ø¯Ù…Øª','Ø´ÛŒÙØªâ€ŒÙ‡Ø§ÛŒ Ù…Ø¤Ø«Ø± Ø¯ÙˆØ±Ù‡',$incomplete?'Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø¯Ø§Ø±Ø§ÛŒ Ù…ØºØ§ÛŒØ±Øª':'Ø±ÙˆØ²Ù‡Ø§ÛŒ ØºÛŒØ¨Øª',$incomplete?'Ø§ÙˆÙ„ÛŒÙ† Ù…ØºØ§ÛŒØ±Øª':'Ø§ÙˆÙ„ÛŒÙ† ØºÛŒØ¨Øª',$incomplete?'Ø¢Ø®Ø±ÛŒÙ† Ù…ØºØ§ÛŒØ±Øª':'Ø¢Ø®Ø±ÛŒÙ† ØºÛŒØ¨Øª']);
  $detail=new XlsxWriter(['Ø±Ø¯ÛŒÙ','Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ','Ú©Ø¯ Ù¾Ø±Ø³Ù†Ù„ÛŒ','Ø³Ù…Øª','Ù…Ù†Ø·Ù‚Ù‡','Ø®Ø·','Ù…Ø­Ù„ Ø®Ø¯Ù…Øª','ØªØ§Ø±ÛŒØ®','Ø´ÛŒÙØª Ù…Ø¤Ø«Ø± Ú©Ø§Ø±Ø¨Ø±','Ø¨Ø§Ø²Ù‡Ù” Ú©Ø§Ø±ÛŒ Ø´ÛŒÙØª','Ù…ÙˆØ¸ÙÛŒ Ø±ÙˆØ²Ø§Ù†Ù‡','ØªØ¹Ø¯Ø§Ø¯ Ø¬Ù„Ø³Ø§Øª','Ø¬Ø²Ø¦ÛŒØ§Øª ÙˆØ±ÙˆØ¯ Ùˆ Ø®Ø±ÙˆØ¬','Ù†ÙˆØ¹ Ù…ÙˆØ±Ø¯ Ú¯Ø²Ø§Ø±Ø´â€ŒØ´Ø¯Ù‡','Ø´Ø±Ø­ Ø¯Ù‚ÛŒÙ‚ Ø§ÛŒØ±Ø§Ø¯ ØªØ±Ø¯Ø¯','Ú©Ø³Ø±ÛŒ Ú©Ø§Ø± / ØºÛŒØ¨Øª','Ù…Ø§Ø²Ø§Ø¯ Ø­Ø¶ÙˆØ±','Ú©Ø§Ø±Ú©Ø±Ø¯ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡']);
  $fa=static fn($value)=>strtr((string)$value,['0'=>'Û°','1'=>'Û±','2'=>'Û²','3'=>'Û³','4'=>'Û´','5'=>'Ûµ','6'=>'Û¶','7'=>'Û·','8'=>'Û¸','9'=>'Û¹']);
  $formatDate=static function($value)use($fa){
    $normalized=ShiftCalc::normJdate(str_replace('-','/',_app_en_digits((string)$value)));
    return $normalized?$fa($normalized):($value!==''?$fa((string)$value):'â€”');
  };
  $formatClock=static function($value)use($fa){
    $value=trim(_app_en_digits((string)$value));
    if(preg_match('/^(\d{1,2}):(\d{1,2})$/',$value,$m))return $fa(sprintf('%02d:%02d',(int)$m[1],(int)$m[2]));
    return $value!==''?$fa($value):'â€”';
  };
  $formatDuration=static function($value)use($fa){
    $value=trim(_app_en_digits((string)$value));
    if($value===''||$value==='â€”')return 'â€”';
    if(is_numeric($value))$minutes=max(0,(int)$value);
    elseif(preg_match('/^(\d+):(\d{1,2})$/',$value,$m))$minutes=max(0,(int)$m[1]*60+(int)$m[2]);
    else return $fa($value);
    return $fa(sprintf('%02d:%02d',intdiv($minutes,60),$minutes%60));
  };
  $formatTimestamp=static function($value)use($fa){
    $value=trim(_app_en_digits((string)$value));
    $timestamp=$value!==''?strtotime($value):false;
    if($timestamp===false)return 'Ø²Ù…Ø§Ù† Ù†Ø§Ù…Ø¹ØªØ¨Ø±';
    return $fa(_app_jdate_from_time(date('Y-m-d H:i:s',$timestamp)).' '.date('H:i',$timestamp));
  };
  $attendanceText=static function(array $punches)use($formatTimestamp,$fa){
    if(!$punches)return 'Ù‡ÛŒÚ† ÙˆØ±ÙˆØ¯ ÛŒØ§ Ø®Ø±ÙˆØ¬ÛŒ Ø¨Ø±Ø§ÛŒ Ø§ÛŒÙ† Ø±ÙˆØ² Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª';
    $items=[];
    foreach(array_values($punches) as $index=>$punch){
      $in=!empty($punch['in_full'])?$formatTimestamp($punch['in_full']):'ÙˆØ±ÙˆØ¯ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡';
      $out=!empty($punch['out_full'])?$formatTimestamp($punch['out_full']):'Ø®Ø±ÙˆØ¬ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡';
      $items[]='Ø¬Ù„Ø³Ù‡ '.$fa((string)($index+1)).': ÙˆØ±ÙˆØ¯ '.$in.'Ø› Ø®Ø±ÙˆØ¬ '.$out;
    }
    return implode("\n",$items);
  };
  $segmentsText=static function(array $segments)use($formatClock,$fa){
    if(!$segments)return 'Ø¨Ø§Ø²Ù‡Ù” Ø³Ø§Ø¹ØªÛŒ Ø«Ø§Ø¨Øª Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª';
    $items=[];
    foreach(array_values($segments) as $index=>$segment){
      $start=$formatClock($segment['s']??'');$end=$formatClock($segment['e']??'');
      $items[]='Ø¨Ø§Ø²Ù‡Ù” '.$fa((string)($index+1)).': '.$start.' ØªØ§ '.$end;
    }
    return implode("\n",$items);
  };
  $findingExplanation=static function(array $day,array $reasons,bool $incomplete,string $expected,string $shortage,string $surplus)use($attendanceText,$formatTimestamp,$formatDuration,$fa){
    if(!$incomplete){
      $punches=is_array($day['punches']??null)?array_values($day['punches']):[];
      return 'Ø§ÛŒÙ† Ø±ÙˆØ² Ø¯Ø± Ú¯Ø²Ø§Ø±Ø´ Ú©Ø§Ø±Ú©Ø±Ø¯ Ø¨Ù‡â€ŒØ¹Ù†ÙˆØ§Ù† ØºÛŒØ¨Øª Ø«Ø¨Øª Ø´Ø¯Ù‡ Ø§Ø³ØªØ› ØªØ±Ø¯Ø¯Ù‡Ø§ÛŒ Ø±ÙˆØ²Ø§Ù†Ù‡: '.$attendanceText($punches).'. Ù…ÙˆØ¸ÙÛŒ: '.$expected.'Ø› Ú©Ø³Ø±ÛŒ Ø±ÙˆØ²Ø§Ù†Ù‡ Ù¾Ø³ Ø§Ø² ØªØ¹Ø¯ÛŒÙ„Ø§Øª Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡: '.$shortage.'.';
    }
    $punches=is_array($day['punches']??null)?array_values($day['punches']):[];
    $punchCount=max(0,(int)($day['attendance_session_count']??count($punches)));
    $segments=is_array($day['shift_segments']??null)?array_values($day['shift_segments']):[];
    $parts=[];
    if(in_array('Ø®Ø±ÙˆØ¬ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡',$reasons,true)){
      foreach($punches as $index=>$punch)if(empty($punch['out_full'])){
        $in=!empty($punch['in_full'])?'ÙˆØ±ÙˆØ¯ Ø¬Ù„Ø³Ù‡Ù” '.$fa((string)($index+1)).' Ø¯Ø± '.$formatTimestamp($punch['in_full']):'Ø¨Ø±Ø§ÛŒ Ø¬Ù„Ø³Ù‡Ù” '.$fa((string)($index+1));
        $parts[]=$in.' Ø®Ø±ÙˆØ¬ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡ Ø§Ø³Øª.';
      }
      if(!$parts)$parts[]='Ø¯Ø§Ø¯Ù‡Ù” Ú¯Ø²Ø§Ø±Ø´ØŒ Ø®Ø±ÙˆØ¬ Ø«Ø¨Øªâ€ŒÙ†Ø´Ø¯Ù‡ Ø±Ø§ Ù†Ø´Ø§Ù† Ù…ÛŒâ€ŒØ¯Ù‡Ø¯ Ø§Ù…Ø§ Ø¬Ø²Ø¦ÛŒØ§Øª Ø¬Ù„Ø³Ù‡ Ø¯Ø± Ø¯Ø³ØªØ±Ø³ Ù†ÛŒØ³Øª.';
    }
    if(in_array('ØªØ±Ø¯Ø¯ ØªÚ©Ø±Ø§Ø±ÛŒ',$reasons,true)){
      $entryCounts=[];
      foreach($punches as $punch)if(!empty($punch['in_full'])){$entry=trim(_app_en_digits((string)$punch['in_full']));$entryCounts[$entry]=($entryCounts[$entry]??0)+1;}
      $repeatedEntries=[];
      foreach($entryCounts as $entry=>$count)if($count>1)$repeatedEntries[]=$formatTimestamp($entry).' ('.$fa((string)$count).' Ø¨Ø§Ø±)';
      $repeatedText=$repeatedEntries?' Ø²Ù…Ø§Ù† ÙˆØ±ÙˆØ¯ ØªÚ©Ø±Ø§Ø±Ø´Ø¯Ù‡: '.implode('ØŒ ',$repeatedEntries).'.':'';
      $parts[]='Ø³Ø§Ù…Ø§Ù†Ù‡ ØªØ±Ø¯Ø¯ ØªÚ©Ø±Ø§Ø±ÛŒ Ø±Ø§ Ø¹Ù„Ø§Ù…Øªâ€ŒÚ¯Ø°Ø§Ø±ÛŒ Ú©Ø±Ø¯Ù‡ Ø§Ø³Øª: '.$fa((string)$punchCount).' Ø¬Ù„Ø³Ù‡Ù” Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡ Ø¯Ø± Ø¨Ø±Ø§Ø¨Ø± '.$fa((string)count($segments)).' Ø¨Ø§Ø²Ù‡Ù” ØªØ¹Ø±ÛŒÙâ€ŒØ´Ø¯Ù‡Ù” Ø´ÛŒÙØª.'.$repeatedText;
    }
    if(in_array('Ø¹Ø¯Ù… Ø§Ù†Ø·Ø¨Ø§Ù‚ Ø¨Ø§ Ø´ÛŒÙØª',$reasons,true)){
      $details=is_array($day['shift_mismatch_details']??null)?array_values(array_filter(array_map('strval',$day['shift_mismatch_details']))):[];
      $details=array_map($fa,$details);
      $parts[]=$details?'Ø¹Ù„Øª Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡Ù” Ø¹Ø¯Ù… Ø§Ù†Ø·Ø¨Ø§Ù‚ Ø¨Ø§ Ø´ÛŒÙØª: '.implode('Ø› ',$details).'.':'Ø¹Ø¯Ù… Ø§Ù†Ø·Ø¨Ø§Ù‚ Ø¨Ø§ Ø´ÛŒÙØª Ø«Ø¨Øª Ø´Ø¯Ù‡ØŒ Ø§Ù…Ø§ Ø´Ø±Ø­ Ø¹Ù„Øª Ø¯Ø± Ø¯Ø§Ø¯Ù‡Ù” Ø±ÙˆØ²Ø§Ù†Ù‡ Ù…ÙˆØ¬ÙˆØ¯ Ù†ÛŒØ³Øª.';
    }
    if(in_array('ØªØ£Ø®ÛŒØ± Ø¯Ø± ÙˆØ±ÙˆØ¯',$reasons,true))$parts[]='ØªØ£Ø®ÛŒØ± ÙˆØ±ÙˆØ¯ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡: '.$formatDuration($day['late_in']??0).'.';
    if(in_array('ØªØ¹Ø¬ÛŒÙ„ Ø¯Ø± Ø®Ø±ÙˆØ¬',$reasons,true))$parts[]='ØªØ¹Ø¬ÛŒÙ„ Ø®Ø±ÙˆØ¬ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡: '.$formatDuration($day['early_out']??0).'.';
    if(!$parts)$parts[]='Ù…ÙˆØ±Ø¯ Ú¯Ø²Ø§Ø±Ø´â€ŒØ´Ø¯Ù‡ Ø¯Ø± Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ø±ÙˆØ²Ø§Ù†Ù‡ Ø´Ø±Ø­ ØªÙØµÛŒÙ„ÛŒ Ù†Ø¯Ø§Ø±Ø¯Ø› Ø²Ù…Ø§Ù†â€ŒÙ‡Ø§ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡: '.$attendanceText($punches).'.';
    if(in_array('Ø®Ø±ÙˆØ¬ Ø«Ø¨Øª Ù†Ø´Ø¯Ù‡',$reasons,true)||in_array('ØªØ±Ø¯Ø¯ ØªÚ©Ø±Ø§Ø±ÛŒ',$reasons,true))$parts[]='Ø¬Ø²Ø¦ÛŒØ§Øª Ù‡Ù…Ù‡Ù” Ø¬Ù„Ø³Ø§Øª: '.$attendanceText($punches).'.';
    $parts[]='Ù…ÙˆØ¸ÙÛŒ Ø±ÙˆØ²Ø§Ù†Ù‡: '.$expected.'Ø› Ú©Ø³Ø±ÛŒ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡: '.$shortage.'Ø› Ù…Ø§Ø²Ø§Ø¯ Ø­Ø¶ÙˆØ±: '.$surplus.'.';
    return implode(' ',$parts);
  };
  $filterLabels=['name'=>'Ù†Ø§Ù…','personnel_code'=>'Ú©Ø¯ Ù¾Ø±Ø³Ù†Ù„ÛŒ','line'=>'Ø®Ø·','location'=>'Ù…Ø­Ù„ Ø®Ø¯Ù…Øª','shift'=>'Ø´ÛŒÙØª','min_days'=>'Ø­Ø¯Ø§Ù‚Ù„ Ø±ÙˆØ²','max_days'=>'Ø­Ø¯Ø§Ú©Ø«Ø± Ø±ÙˆØ²'];
  if($incomplete)$filterLabels['reason']='Ù†ÙˆØ¹ Ù†Ù‚Øµ ØªØ±Ø¯Ø¯';
  $descriptions=[];
  foreach($filterLabels as $key=>$label)if((string)($filters[$key]??'')!=='')$descriptions[]=$label.': '.$fa((string)$filters[$key]);
  if($incomplete)$descriptions[]=!empty($filters['include_late_early'])?'Ù†Ù…Ø§ÛŒØ´ ØªØ£Ø®ÛŒØ± ÙˆØ±ÙˆØ¯ Ùˆ ØªØ¹Ø¬ÛŒÙ„ Ø®Ø±ÙˆØ¬: ÙØ¹Ø§Ù„':'Ù†Ù…Ø§ÛŒØ´ ØªØ£Ø®ÛŒØ± ÙˆØ±ÙˆØ¯ Ùˆ ØªØ¹Ø¬ÛŒÙ„ Ø®Ø±ÙˆØ¬: ØºÛŒØ±ÙØ¹Ø§Ù„';
  $zoneId=(int)($_GET['zone_id']??0);if($zoneId)$descriptions[]='Ø´Ù†Ø§Ø³Ù‡Ù” Ù…Ù†Ø·Ù‚Ù‡: '.$fa((string)$zoneId);
  $roleId=(int)($_GET['role_id']??0);if($roleId)$descriptions[]='Ø´Ù†Ø§Ø³Ù‡Ù” Ø³Ù…Øª: '.$fa((string)$roleId);
  if(!empty($filters['role_ids']))$descriptions[]='ØªØ¹Ø¯Ø§Ø¯ Ø³Ù…Øªâ€ŒÙ‡Ø§ÛŒ Ø§Ù†ØªØ®Ø§Ø¨â€ŒØ´Ø¯Ù‡: '.$fa((string)count($filters['role_ids']));
  if(!$descriptions)$descriptions[]='ÙÛŒÙ„ØªØ±Ù‡Ø§ÛŒ Ø§Ø®ØªØµØ§ØµÛŒ: Ù†Ø¯Ø§Ø±Ø¯';
  $organization='Ø³Ø§Ø²Ù…Ø§Ù† Ù…Ø¯ÛŒØ±ÛŒØª Ùˆ Ù†Ø¸Ø§Ø±Øª Ø¨Ø± ØªØ§Ú©Ø³ÛŒØ±Ø§Ù†ÛŒ Ø´Ù‡Ø±Ø¯Ø§Ø±ÛŒ Ù…Ø´Ù‡Ø¯';
  $subtitle='Ø¨Ø§Ø²Ù‡Ù” Ú¯Ø²Ø§Ø±Ø´: '.$formatDate($from).' ØªØ§ '.$formatDate($to).' | Ø²Ù…Ø§Ù† ØªÙ‡ÛŒÙ‡: '.$fa(_app_jdate_from_time('now').' '.date('H:i'));
  $totals=($incomplete?'Ø§ÙØ±Ø§Ø¯ Ø¯Ø§Ø±Ø§ÛŒ Ù…ØºØ§ÛŒØ±Øª: ':'Ø§ÙØ±Ø§Ø¯ ØºØ§Ø¦Ø¨: ').$fa((string)$report['stats']['people']).($incomplete?' | Ø±ÙˆØ²Ù‡Ø§ÛŒ Ø¯Ø§Ø±Ø§ÛŒ Ø§ÛŒØ±Ø§Ø¯: ':' | Ø±ÙˆØ²Ù‡Ø§ÛŒ ØºÛŒØ¨Øª: ').$fa((string)$report['stats']['days']);
  $heading=$organization.' | '.($incomplete?'Ú¯Ø²Ø§Ø±Ø´ ØªØ±Ø¯Ø¯Ù‡Ø§ÛŒ Ù†Ø§Ù‚Øµ':'Ú¯Ø²Ø§Ø±Ø´ ØºØ§ÛŒØ¨ÛŒÙ†');
  $summary->setProfessionalStyle();$summary->setFontName('Tahoma');$summary->setTextCol(2);$summary->setTextCol(5);
  $summary->setReportHeading($heading,$subtitle,$totals.' | '.implode('Ø› ',$descriptions));
  $summary->setHeaderGroup(0,6,'Ù…Ø´Ø®ØµØ§Øª Ù¾Ø±Ø³Ù†Ù„');$summary->setHeaderGroup(7,10,'Ø®Ù„Ø§ØµÙ‡Ù” Ø¯ÙˆØ±Ù‡');
  foreach([7,24,14,18,16,12,22,30,19,16,16] as $i=>$width)$summary->setColWidth($i,$width);
  $detail->setProfessionalStyle();$detail->setFontName('Tahoma');$detail->setTextCol(2);$detail->setTextCol(5);
  $detail->setReportHeading($heading,$subtitle,$totals.' | '.implode('Ø› ',$descriptions));
  $detail->setHeaderGroup(0,6,'Ù…Ø´Ø®ØµØ§Øª Ù¾Ø±Ø³Ù†Ù„');$detail->setHeaderGroup(7,10,'ØªØ§Ø±ÛŒØ® Ùˆ Ø¨Ø±Ù†Ø§Ù…Ù‡Ù” Ø´ÛŒÙØª');$detail->setHeaderGroup(11,13,'Ø«Ø¨Øª ØªØ±Ø¯Ø¯ Ùˆ Ù†ÙˆØ¹ Ù…ØºØ§ÛŒØ±Øª');$detail->setHeaderGroup(14,17,'Ø´Ø±Ø­ Ùˆ Ú©Ø§Ø±Ú©Ø±Ø¯ Ø±ÙˆØ²');
  foreach([7,22,14,18,16,12,22,14,18,24,13,12,54,30,58,14,14,14] as $i=>$width)$detail->setColWidth($i,$width);
  $n=0;$d=0;
  foreach($report['groups'] as $group){
    $common=[$group['name'],$group['personnel_code'],$group['role'],$group['zone_name'],$group['line'],$group['location']];
    $shifts=[];
    foreach($group['attendance_details'] as $shiftDay){$shiftName=trim((string)($shiftDay['effective_shift_title']??$group['shift']??''));$shifts[$shiftName!==''?$shiftName:'Ø¨Ø¯ÙˆÙ† Ø´ÛŒÙØª Ù…Ø¤Ø«Ø±']=true;}
    $summary->addRow(array_merge([++$n],$common,[implode('ØŒ',array_keys($shifts))?:'Ø¨Ø¯ÙˆÙ† Ø´ÛŒÙØª Ù…Ø¤Ø«Ø±',(int)$group['absence_days'],$formatDate($group['first_absence']),$formatDate($group['last_absence'])]));
    foreach($group['attendance_details'] as $day){
      $punches=is_array($day['punches']??null)?array_values($day['punches']):[];
      $segments=is_array($day['shift_segments']??null)?array_values($day['shift_segments']):[];
      $reasons=$incomplete?array_values(array_unique(array_map('strval',$day['finding_reasons']??[]))):['ØºÛŒØ¨Øª Ø±ÙˆØ²Ø§Ù†Ù‡'];
      $expected=$formatDuration($day['expected']??'00:00');
      $shortage=$formatDuration($incomplete?($day['shortage']??'00:00'):($day['absence_shortage']??$day['shortage']??'00:00'));
      $surplus=$formatDuration($day['surplus']??'00:00');
      $worked=$formatDuration($day['worked']??'00:00');
      $shiftName=trim((string)($day['effective_shift_title']??$group['shift']??''))?:'Ø¨Ø¯ÙˆÙ† Ø´ÛŒÙØª Ù…Ø¤Ø«Ø±';
      $reasonText=$reasons?implode('ØŒ',$reasons):'Ù…ÙˆØ±Ø¯ Ù†ÛŒØ§Ø²Ù…Ù†Ø¯ Ø¨Ø±Ø±Ø³ÛŒ';
      $explanation=$findingExplanation($day,$reasons,$incomplete,$expected,$shortage,$surplus);
      $row=$detail->addRow(array_merge([++$d],$common,[
        $formatDate($day['jdate']??$day['date']??''),$shiftName,$segmentsText($segments),$expected,
        (int)($day['attendance_session_count']??count($punches)),$attendanceText($punches),$reasonText,$explanation,
        $shortage,$surplus,$worked,
      ]));
      $detail->setRowHeight($row,min(120,30+12*max(0,(int)ceil(mb_strlen($explanation,'UTF-8')/90))));
    }
  }
  $summary->addRow(['','Ø¬Ù…Ø¹ Ø§ÙØ±Ø§Ø¯: '.$fa((string)$n),'','','','', '', '',(int)$report['stats']['days'],'','']);
  return [$summary,$detail];
}
function _absence_report_export(array $report,string $from,string $to,array $filters): void {
  require_once __DIR__.'/XlsxWriter.php';
  [$summary,$detail]=_absence_report_workbook($report,$from,$to,$filters);
  $incomplete=($filters['kind']??'absent')==='incomplete';
  XlsxWriter::outputTwoSheets($summary,$detail,($incomplete?'incomplete_':'absence_').$from.'_'.$to.'.xlsx',$incomplete?'Ø®Ù„Ø§ØµÙ‡ ØªØ±Ø¯Ø¯Ù‡Ø§ÛŒ Ù†Ø§Ù‚Øµ':'Ø®Ù„Ø§ØµÙ‡ ØºÛŒØ¨Øª Ù¾Ø±Ø³Ù†Ù„',$incomplete?'Ø¬Ø²Ø¦ÛŒØ§Øª Ù…ØºØ§ÛŒØ±Øª ØªØ±Ø¯Ø¯':'Ø¬Ø²Ø¦ÛŒØ§Øª Ø±ÙˆØ²Ù‡Ø§ÛŒ ØºÛŒØ¨Øª');
}

// Ø¨Ø±Ø±Ø³ÛŒ Ú©Ø§Ø±Ú©Ø±Ø¯ Ø¯Ø± Ú¯Ø²Ø§Ø±Ø´ ØªØ±Ø¯Ø¯: Ø§Ø² Ù‡Ù…Ø§Ù† Ù…ÙˆØªÙˆØ± Ù…Ø§Ù‡Ø§Ù†Ù‡ Ùˆ snapshot Ù…Ø§Ù‡ Ù†Ù‡Ø§ÛŒÛŒâ€ŒØ´Ø¯Ù‡ Ø§Ø³ØªÙØ§Ø¯Ù‡ Ù…ÛŒâ€ŒÚ©Ù†Ø¯.
route('GET', '/api/admin/shift-report/range', function($p,$b,$u){
  _attendance_work_review_need($u);
  $from=ShiftCalc::normJdate($_GET['from']??'');
  $to=ShiftCalc::normJdate($_GET['to']??'');
  if(!$from||!$to||$from>$to)Http::error('Ø¨Ø§Ø²Ù‡ ØªØ§Ø±ÛŒØ® Ø´Ù…Ø³ÛŒ Ù…Ø¹ØªØ¨Ø± Ù†ÛŒØ³Øª',422);
  [$fy,$fm]=array_map('intval',explode('-',substr($from,0,7)));
  [$ty,$tm]=array_map('intval',explode('-',substr($to,0,7)));
  if($fy<1300||$ty>1500||($ty-$fy)*12+$tm-$fm>11)Http::error('Ø­Ø¯Ø§Ú©Ø«Ø± Ø¨Ø§Ø²Ù‡ Ú¯Ø²Ø§Ø±Ø´ Û±Û² Ù…Ø§Ù‡ Ø§Ø³Øª',422);
  $zoneId=filter_var($_GET['zone_id']??0,FILTER_VALIDATE_INT);
  $roleId=filter_var($_GET['role_id']??0,FILTER_VALIDATE_INT);
  $roleIds=_absence_report_parse_role_ids($_GET['role_ids']??'');
  $view=$_GET['finding_view']??'';
  $absenceGrouped=$view==='absence_grouped';
  $incompleteGrouped=$view==='incomplete_grouped';
  $grouped=$absenceGrouped||$incompleteGrouped;
  $findingKind=$incompleteGrouped?'incomplete':'absent';
  $includeAttendanceDetails=$grouped||($_GET['include_attendance_details']??'')==='1';
  if($grouped){
    foreach([$from,$to] as $date){[$y,$m,$d]=array_map('intval',explode('-',$date));if($m<1||$m>12||$d<1||$d>ShiftCalc::jMonthDays($y,$m))Http::error('ØªØ§Ø±ÛŒØ® Ø´Ù…Ø³ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);}
    $yesterday=ShiftCalc::normJdate(_app_jdate_from_time(date('Y-m-d H:i:s',strtotime('yesterday noon'))));
    $limit=$absenceGrouped?$yesterday:ShiftCalc::normJdate(_app_jdate_from_time('now'));
    if($to>$limit)Http::error($absenceGrouped?'ØªØ§Ø±ÛŒØ® Ù¾Ø§ÛŒØ§Ù† Ú¯Ø²Ø§Ø±Ø´ ØºÛŒØ¨Øª Ø¨Ø§ÛŒØ¯ Ø­Ø¯Ø§Ú©Ø«Ø± Ø¯ÛŒØ±ÙˆØ² Ø¨Ø§Ø´Ø¯':'ØªØ§Ø±ÛŒØ® Ù¾Ø§ÛŒØ§Ù† Ú¯Ø²Ø§Ø±Ø´ ØªØ±Ø¯Ø¯ Ù†Ø¨Ø§ÛŒØ¯ Ø¯Ø± Ø¢ÛŒÙ†Ø¯Ù‡ Ø¨Ø§Ø´Ø¯',422);
  }
  if($zoneId===false||$roleId===false||$zoneId<0||$roleId<0||$roleIds===null)Http::error('ÙÛŒÙ„ØªØ± Ù…Ù†Ø·Ù‚Ù‡ ÛŒØ§ Ø³Ù…Øª Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  $people=Db::all('SELECT id,zone_id,role_id FROM users WHERE is_active=1');
  $allowed=[];
  foreach($people as $person){
    if($zoneId&&((int)$person['zone_id']!==$zoneId))continue;
    if(!_absence_report_role_matches((int)$person['role_id'],(int)$roleId,$roleIds))continue;
    $allowed[(int)$person['id']]=true;
  }
  $preloadedAttendanceByUser=null;$staleAttendanceClosed=false;
  // Live incomplete reports can only contain findings for days with attendance rows.
  // Finalized snapshots remain authoritative, so only narrow a single live month.
  if($incompleteGrouped&&$fy===$ty&&$fm===$tm&&!_final_work_month($fy,$fm)&&$allowed){
    _shift_report_close_stale_attendance(null,$allowed);
    $staleAttendanceClosed=true;
    [$attendanceFrom]=_attendance_day_bounds($from);
    [,$attendanceTo]=_attendance_day_bounds($to);
    $preloadedAttendanceByUser=_absence_report_candidate_attendance($allowed,(string)$attendanceFrom,(string)$attendanceTo);
    $allowed=array_fill_keys(array_map('intval',array_keys($preloadedAttendanceByUser)),true);
  }
  if (!$allowed) return $grouped?_absence_report_response([],[],$from,$to,$findingKind,$roleIds):['from'=>$from,'to'=>$to,'rows'=>[]];
  $employmentWindows=$includeAttendanceDetails?_work_employment_windows():[];
  $rows=[];
  for($year=$fy,$month=$fm;$year<$ty||($year===$ty&&$month<=$tm);){
    $monthStart=sprintf('%04d-%02d-01',$year,$month);
    $monthEnd=sprintf('%04d-%02d-%02d',$year,$month,ShiftCalc::jMonthDays($year,$month));
    $partFrom=max($from,$monthStart);$partTo=min($to,$monthEnd);
    $complete=$partFrom===$monthStart&&$partTo===$monthEnd;
    $final=_final_work_month($year,$month);
    if(!$complete&&$final&&!$includeAttendanceDetails)Http::error('Ø¨Ø±Ø§ÛŒ Ø¨Ø§Ø²Ù‡Ù” Ø¬Ø²Ø¦ÛŒ Ø§Ø² Ù…Ø§Ù‡ Ù†Ù‡Ø§ÛŒÛŒâ€ŒØ´Ø¯Ù‡ØŒ Ú©Ø§Ø±Ú©Ø±Ø¯ Ù…Ø§Ù‡ Ú©Ø§Ù…Ù„ Ø±Ø§ Ø§Ù†ØªØ®Ø§Ø¨ Ú©Ù†ÛŒØ¯Ø› Ø¨Ø§Ø²â€ŒÙ…Ø­Ø§Ø³Ø¨Ù‡Ù” ØªØ§Ø±ÛŒØ®Ú†Ù‡ Ù…Ø¬Ø§Ø² Ù†ÛŒØ³Øª',422);
    if($final){
      $monthly=_work_only_active_users(_work_snapshot_decode($final['monthly_json']));
      if($includeAttendanceDetails){
        $daily=_work_snapshot_decode($final['daily_json']);
        foreach($monthly as &$person){
          $report=$daily[(int)($person['user_id']??0)]??[];
          $personId=(int)($person['user_id']??0);$employment=$employmentWindows[$personId]??[];
          $person['attendance_details']=array_values(array_filter($report['days']??[],static function($day)use($partFrom,$partTo,$employment){$date=ShiftCalc::normJdate($day['jdate']??$day['date']??'');return $date&&$date>=$partFrom&&$date<=$partTo&&_work_employment_contains($employment,$date);}));
        }
        unset($person);
      }
    }else{
      $monthly=_shift_month_report($year,$month,$complete?null:$partTo,null,$complete?null:$partFrom,$allowed,false,$includeAttendanceDetails,$preloadedAttendanceByUser,$staleAttendanceClosed);
      if($includeAttendanceDetails){
        foreach($monthly as &$person){
          $person['attendance_details']=array_values(array_filter($person['attendance_details']??[],static function($day)use($partFrom,$partTo){$date=ShiftCalc::normJdate($day['jdate']??$day['date']??'');return $date&&$date>=$partFrom&&$date<=$partTo;}));
        }
        unset($person);
      }
    }
    foreach($monthly as $person){
      $id=(int)($person['user_id']??0);
      if(!isset($allowed[$id]))continue;
      if(!isset($rows[$id])){$rows[$id]=$person;continue;}
      foreach($person as $key=>$value){
        if($includeAttendanceDetails&&$key==='attendance_details'){$rows[$id][$key]=array_merge($rows[$id][$key]??[],$value);continue;}
        if(is_numeric($value)&&!in_array($key,['user_id','monthly_ot_cap'],true))$rows[$id][$key]=(int)($rows[$id][$key]??0)+(int)$value;
      }
    }
    if(++$month>12){$month=1;$year++;}
  }
  $rows=array_values($rows);
  if($includeAttendanceDetails){
    $rows=WorkReportReadScope::run(static function()use($rows){
      foreach($rows as &$person){
        $uid=(int)($person['user_id']??0);
        if($uid<=0)continue;
        foreach(($person['attendance_details']??[]) as $index=>$day){
          if(!array_key_exists('shift_mismatch',$day)||!array_key_exists('duplicate_attendance',$day))
            $person['attendance_details'][$index]=_attendance_finding_day_metadata($uid,$day);
        }
      }
      unset($person);
      return $rows;
    });
  }
  if($grouped)return _absence_report_response($rows,$allowed,$from,$to,$findingKind,$roleIds);
  return ['from'=>$from,'to'=>$to,'rows'=>$rows];
}, false, ADMIN);

// Vehicle duty allowance: unique entry dates, including weekends and holidays.
function _vehicle_duty_role($value){
  $v=trim(preg_replace('/\s+/u',' ',str_replace(['ÙŠ','Ùƒ','â€Œ'],['ÛŒ','Ú©',' '],(string)$value)));
  $v=str_replace(' ','',$v);
  if(in_array($v,['Ú¯Ø´ØªØ®ÙˆØ¯Ø±ÙˆÛŒÛŒ','Ú¯Ø´ØªØ®ÙˆØ¯Ø±ÙˆØ¦ÛŒ','Ú¯Ø´ØªÙ‡Ø§ÛŒØ®ÙˆØ¯Ø±ÙˆÛŒÛŒ'],true))return 'Ú¯Ø´Øª Ø®ÙˆØ¯Ø±ÙˆÛŒÛŒ';
  if(in_array($v,['Ú¯Ø´ØªÙ…ÙˆØªÙˆØ±ÛŒ','Ú¯Ø´ØªÙ‡Ø§ÛŒÙ…ÙˆØªÙˆØ±ÛŒ'],true))return 'Ú¯Ø´Øª Ù…ÙˆØªÙˆØ±ÛŒ';
  if(in_array($v,['Ø³Ø±Ø¨Ø§Ø²Ø±Ø³','Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ÛŒÙ†','Ø³Ø±Ø¨Ø§Ø²Ø±Ø³Ø§Ù†'],true))return 'Ø³Ø±Ø¨Ø§Ø²Ø±Ø³';
  if(in_array($v,['Ø³Ø±Ø¨Ø§Ø²Ø±Ø³Ø§Ø±Ø´Ø¯','Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ÛŒÙ†Ø§Ø±Ø´Ø¯','Ø³Ø±Ø¨Ø§Ø²Ø±Ø³Ø§Ù†Ø§Ø±Ø´Ø¯'],true))return 'Ø³Ø±Ø¨Ø§Ø²Ø±Ø³ Ø§Ø±Ø´Ø¯';
  return null;
}
function _vehicle_duty_eligible_role($role,$assetType){
  $canonical=_vehicle_duty_role($role);
  if($canonical!==null)return $canonical;
  if(!in_array($assetType,['car','motorcycle'],true))return null;
  $title=trim((string)$role);
  return $title!==''?$title:'Ø¨Ø¯ÙˆÙ† Ø³Ù…Øª Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡';
}
function _vehicle_duty_add_day(array &$row,array &$seen,$date,$friday,$holiday){
  if(isset($seen[$date]))return;
  $seen[$date]=true;
  $row['days']++;
  if($friday)$row['fridays']++;
  elseif($holiday)$row['holidays']++;
  else $row['ordinary']++;
}
function _vehicle_duty_report($from,$to){
  $from=ShiftCalc::normJdate($from);$to=ShiftCalc::normJdate($to);
  foreach([$from,$to] as $date){
    if(!$date)Http::error('ØªØ§Ø±ÛŒØ® Ø´Ù…Ø³ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
    [$y,$m,$d]=array_map('intval',explode('-',$date));
    if($y<1300||$y>1500||$m<1||$m>12||$d<1||$d>ShiftCalc::jMonthDays($y,$m))Http::error('ØªØ§Ø±ÛŒØ® Ø´Ù…Ø³ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  }
  [$fy,$fm]=array_map('intval',explode('-',substr($from,0,7)));
  [$ty,$tm]=array_map('intval',explode('-',substr($to,0,7)));
  if($from>$to||($ty-$fy)*12+$tm-$fm>11)Http::error('Ø¨Ø§Ø²Ù‡ ØªØ§Ø±ÛŒØ® Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³ØªØ› Ø­Ø¯Ø§Ú©Ø«Ø± Û±Û² Ù…Ø§Ù‡',422);
  $today=sprintf('%04d-%02d-%02d',...gregorian_to_jalali((int)date('Y'),(int)date('n'),(int)date('j')));
  if($to>$today)Http::error('ØªØ§Ø±ÛŒØ® Ù¾Ø§ÛŒØ§Ù† Ù†Ø¨Ø§ÛŒØ¯ Ø¯Ø± Ø¢ÛŒÙ†Ø¯Ù‡ Ø¨Ø§Ø´Ø¯',422);
  $people=Db::all("SELECT u.id,CONCAT_WS(' ',u.first_name,u.last_name) name,r.title role FROM users u JOIN roles r ON r.id=u.role_id WHERE u.is_active=1");
  // Explicit machinery assignments are authoritative; stale vehicle dossiers alone do not qualify.
  $assets=[];
  if(Db::one("SHOW TABLES LIKE 'personnel_vehicle_assignments'")){
    foreach(Db::all("SELECT user_id,asset_type FROM personnel_vehicle_assignments WHERE asset_type IN ('car','motorcycle')") as $asset)$assets[(int)$asset['user_id']]=$asset['asset_type'];
  }
  $live=[];foreach($people as $person){$id=(int)$person['id'];$role=_vehicle_duty_eligible_role($person['role'],$assets[$id]??null);if($role!==null){$person['role']=$role;$live[$id]=$person;}}
  $rows=[];$seen=[];$unknown=0;$calendar=[];
  $ensure=static function($id,$name,$role)use(&$rows,&$seen){
    $key=$id.'|'.$role;
    if(!isset($rows[$key])){$rows[$key]=['user_id'=>$id,'name'=>$name,'role'=>$role,'days'=>0,'ordinary'=>0,'fridays'=>0,'holidays'=>0,'missing_source'=>false];$seen[$key]=[];}
    return $key;
  };
  for($y=$fy,$m=$fm;$y<$ty||($y===$ty&&$m<=$tm);){
    $a=max($from,sprintf('%04d-%02d-01',$y,$m));$b=min($to,sprintf('%04d-%02d-%02d',$y,$m,ShiftCalc::jMonthDays($y,$m)));
    $final=_final_work_month($y,$m);
    if($final){
      $monthly=_work_snapshot_decode($final['monthly_json']);$daily=_work_snapshot_decode($final['daily_json']);
      foreach($monthly as $person){
        $id=(int)($person['user_id']??0);$role=_vehicle_duty_eligible_role($person['role']??'', $assets[$id]??null);
        if($role===null){if(empty($person['role']))$unknown++;continue;}
        $key=$ensure($id,$person['name']??'',$role);
        $days=$daily[$id]['days']??null;
        if(!is_array($days)||!$days){$rows[$key]['missing_source']=true;continue;}
        foreach($days as $day){
          $date=ShiftCalc::normJdate($day['jdate']??$day['date']??'');
          if(!$date||$date<$a||$date>$b)continue;
          if(!array_key_exists('punches',$day)){$rows[$key]['missing_source']=true;continue;}
          foreach($day['punches'] as $punch){
            $entry=_shift_rotation_stamp($punch['in_full']??null);
            if(!$entry){$rows[$key]['missing_source']=true;continue;}
            $owned=sprintf('%04d-%02d-%02d',...gregorian_to_jalali((int)$entry->format('Y'),(int)$entry->format('n'),(int)$entry->format('j')));
            if($owned!==$date)continue;
            _vehicle_duty_add_day($rows[$key],$seen[$key],$date,ShiftCalc::isFriday($date),!empty($day['is_holiday']));break;
          }
        }
      }
    }else{
      foreach($live as $id=>$person)$ensure($id,$person['name'],$person['role']);
      if($live){
        $ids=array_keys($live);$marks=implode(',',array_fill(0,count($ids),'?'));
        $start=date('Y-m-d 00:00:00',ShiftCalc::jdateToTs($a));
        $end=date('Y-m-d 00:00:00',ShiftCalc::jdateToTs(ShiftCalc::jdateAddDays($b,1)));
        $punches=Db::all("SELECT DISTINCT user_id,DATE(check_in) entry_date FROM staff_attendance WHERE user_id IN ($marks) AND check_in>=? AND check_in<? AND check_in<=NOW()",array_merge($ids,[$start,$end]));
        foreach($punches as $punch){
          $id=(int)$punch['user_id'];if(!isset($live[$id]))continue;
          $entry=DateTimeImmutable::createFromFormat('!Y-m-d',$punch['entry_date'],new DateTimeZone('Asia/Tehran'));if(!$entry)continue;
          $date=sprintf('%04d-%02d-%02d',...gregorian_to_jalali((int)$entry->format('Y'),(int)$entry->format('n'),(int)$entry->format('j')));
          if($date<$a||$date>$b)continue;
          $key=$id.'|'.$live[$id]['role'];
          if(!isset($calendar[$date]))$calendar[$date]=ShiftCalc::effectiveHoliday($date);
          _vehicle_duty_add_day($rows[$key],$seen[$key],$date,ShiftCalc::isFriday($date),$calendar[$date]);
        }
      }
    }
    if(++$m>12){$m=1;$y++;}
  }
  $rows=array_values($rows);usort($rows,static fn($a,$b)=>strcmp($a['role'],$b['role'])?:strcmp($a['name'],$b['name']));
  $totals=['days'=>0,'ordinary'=>0,'fridays'=>0,'holidays'=>0];foreach($rows as $row)foreach($totals as $key=>$unused)$totals[$key]+=$row[$key];
  return ['from'=>$from,'to'=>$to,'rows'=>$rows,'totals'=>$totals,'unknown_role_count'=>$unknown];
}
route('GET','/api/admin/shift-report/vehicle-duty',function($p,$b,$u){
  _attendance_work_review_need($u);header('Cache-Control: no-store');
  $report=_vehicle_duty_report($_GET['from']??'',$_GET['to']??'');
  if(($_GET['export']??'')==='1'){
    $xw=new XlsxWriter(['Ø±Ø¯ÛŒÙ','Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ','Ø³Ù…Øª','Ø±ÙˆØ² Ø¹Ø§Ø¯ÛŒ','Ø¬Ù…Ø¹Ù‡','ØªØ¹Ø·ÛŒÙ„ ØºÛŒØ±Ø¬Ù…Ø¹Ù‡','Ø¬Ù…Ø¹ Ø±ÙˆØ² Ø­Ø¶ÙˆØ±','ÙˆØ¶Ø¹ÛŒØª Ø¯Ø§Ø¯Ù‡']);
    $xw->setProfessionalStyle();
    $xw->setReportHeading('Ú¯Ø²Ø§Ø±Ø´ Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø®ÙˆØ¯Ø±ÙˆÛŒÛŒ Ùˆ Ù…ÙˆØªÙˆØ±ÛŒ','Ø§Ø² '.$report['from'].' ØªØ§ '.$report['to'],'Ù‡Ø± ØªØ§Ø±ÛŒØ® ÙˆØ±ÙˆØ¯ ÛŒÚ© Ø±ÙˆØ²Ø› Ø¬Ù…Ø¹Ù‡ Ùˆ ØªØ¹Ø·ÛŒÙ„ Ù‡Ù…â€ŒØ²Ù…Ø§Ù† ÙÙ‚Ø· ÛŒÚ© Ø¨Ø§Ø± Ø´Ù…Ø±Ø¯Ù‡ Ù…ÛŒâ€ŒØ´ÙˆØ¯. Ø³Ù…Øªâ€ŒÙ‡Ø§ÛŒ Ù…Ø´Ù…ÙˆÙ„ ÛŒØ§ ØªØ®ØµÛŒØµ ÙØ¹Ù„ÛŒ Ù…Ø§Ø´ÛŒÙ†â€ŒØ¢Ù„Ø§Øª Ù…Ù„Ø§Ú© Ø´Ù…ÙˆÙ„ Ø§Ø³Øª.');
    foreach([8,30,24,15,15,20,20,24] as $col=>$width)$xw->setColWidth($col,$width);
    foreach($report['rows'] as $i=>$r)$xw->addRow([$i+1,$r['name'],$r['role'],$r['ordinary'],$r['fridays'],$r['holidays'],$r['days'],$r['missing_source']?'Ù†Ø§Ù‚ØµØ› Ø­Ø¯Ø§Ù‚Ù„ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡':'Ú©Ø§Ù…Ù„']);
    $t=$report['totals'];$xw->addRow(['','Ø¬Ù…Ø¹ Ø¯Ø§Ø¯Ù‡â€ŒÙ‡Ø§ÛŒ Ù…ÙˆØ¬ÙˆØ¯','',$t['ordinary'],$t['fridays'],$t['holidays'],$t['days'],'']);
    $xw->output('Ú¯Ø²Ø§Ø±Ø´_Ù…Ø­Ø§Ø³Ø¨Ù‡_Ø®ÙˆØ¯Ø±ÙˆÛŒÛŒ_Ùˆ_Ù…ÙˆØªÙˆØ±ÛŒ_'.$report['from'].'_'.$report['to'].'.xlsx','Ù…Ø­Ø§Ø³Ø¨Ù‡ Ø®ÙˆØ¯Ø±ÙˆÛŒÛŒ Ùˆ Ù…ÙˆØªÙˆØ±ÛŒ');
  }
  return $report;
},false,ADMIN);

// Shift rotation is an entry-time classification, independent of assigned/payable shifts.
function _shift_rotation_stamp($value){
  if(!$value)return null;
  $date=DateTimeImmutable::createFromFormat('!Y-m-d H:i:s',(string)$value,new DateTimeZone('Asia/Tehran'));
  $errors=DateTimeImmutable::getLastErrors();
  return $date&&(!$errors||(!$errors['warning_count']&&!$errors['error_count']))?$date:null;
}
function _shift_rotation_rows(array $people,array $punches,$start,$end){
  $rows=[];$days=[];$seen=[];
  foreach($people as $person){
    $uid=(int)$person['id'];
    $rows[$uid]=['user_id'=>$uid,'name'=>trim(($person['first_name']??'').' '.($person['last_name']??'')),
      'national_code'=>(string)(($person['national_code']??'')?:($person['username']??'')),
      'personnel_code'=>(string)($person['personnel_code']??''),
      'morning'=>0,'afternoon'=>0,'night'=>0,'matched_days'=>0,'outside_days'=>0,'open_sessions'=>0,
      'missing_source'=>!empty($person['missing_source'])];
  }
  foreach($punches as $punch){
    $uid=(int)($punch['user_id']??0);
    if(!isset($rows[$uid]))continue;
    $id=$punch['attendance_id']??null;
    if($id!==null&&isset($seen[$uid][$id]))continue;
    if($id!==null)$seen[$uid][$id]=true;
    $entry=_shift_rotation_stamp($punch['check_in']??null);
    if(!$entry||$entry<$start||$entry>=$end)continue;
    $exit=_shift_rotation_stamp($punch['check_out']??null);
    if(!$exit||$exit<=$entry)$rows[$uid]['open_sessions']++;
    $minute=(int)$entry->format('G')*60+(int)$entry->format('i');
    $kind=$minute>=300&&$minute<=660?'morning':($minute>=840&&$minute<=1080?'afternoon':($minute>=1260&&$minute<=1380?'night':'outside'));
    $days[$uid][$entry->format('Y-m-d')][$kind]=true;
  }
  foreach($rows as $uid=>&$row){
    $units=['morning'=>0,'afternoon'=>0,'night'=>0];
    foreach($days[$uid]??[] as $kinds){
      if(isset($kinds['outside']))$row['outside_days']++;
      unset($kinds['outside']);$count=count($kinds);
      if(!$count)continue;
      $row['matched_days']++;
      foreach($kinds as $kind=>$unused)$units[$kind]+=6/$count;
    }
    foreach($units as $kind=>$value)$row[$kind]=$row['missing_source']?null:$value/6;
    if($row['missing_source'])foreach(['matched_days','outside_days','open_sessions'] as $key)$row[$key]=null;
  }
  unset($row);
  return array_values($rows);
}
function _shift_rotation_report($year,$month){
  if($year<1300||$year>1500||$month<1||$month>12)Http::error('Ù…Ø§Ù‡ Ùˆ Ø³Ø§Ù„ Ø´Ù…Ø³ÛŒ Ù†Ø§Ù…Ø¹ØªØ¨Ø± Ø§Ø³Øª',422);
  $rotationStage='period_dates';
  try {
  require_once __DIR__.'/IranCalendar.php';
  [$gy,$gm,$gd]=IranCalendar::toGregorian($year,$month,1);
  $start=new DateTimeImmutable(sprintf('%04d-%02d-%02d 00:00:00',$gy,$gm,$gd),new DateTimeZone('Asia/Tehran'));
  $end=$start->modify('+'.IranCalendar::monthLength($year,$month).' days');
  $rotationStage='finalization_lookup';
  $final=_final_work_month($year,$month);$people=[];$punches=[];
  if($final){
    $rotationStage='frozen_month_decode';
    $daily=_work_snapshot_decode($final['daily_json']);
    $monthly=_work_snapshot_decode($final['monthly_json']);$metadata=[];
    foreach($monthly as $person){
      $uid=(int)$person['user_id'];
      $metadata[$uid]=$person['organization_person']??['first_name'=>$person['name']??''];
      if(!isset($daily[$uid]))$daily[$uid]=['user'=>['name'=>$person['name']??''],'days'=>[]];
    }
    $activePeople=_work_month_people(false);
    foreach($daily as $uid=>$report){
      if(!isset($activePeople[(int)$uid]))continue;
      $person=$report['rotation_person']??($metadata[(int)$uid]??[]);
      $person['id']=(int)$uid;
      if(empty($person['first_name'])&&empty($person['last_name']))$person['first_name']=$report['user']['name']??'';
      if(empty($person['personnel_code']))$person['personnel_code']=$report['user']['pcode']??'';
      $person['missing_source']=empty($report['days']);
      foreach($report['days']??[] as $day){
        if(!array_key_exists('punches',$day))$person['missing_source']=true;
        foreach($day['punches']??[] as $punch){
          if(empty($punch['in_full'])){$person['missing_source']=true;continue;}
          $punches[]=['user_id'=>(int)$uid,'attendance_id'=>$punch['id']??null,'check_in'=>$punch['in_full'],'check_out'=>$punch['out_full']??null];
        }
      }
      $people[]=$person;
    }
  }else{
    $rotationStage='active_personnel';
    // Rotation only needs identity and punch dates; avoid optional employment
    // metadata queries that can fail on legacy hosting schemas.
    $people=array_values(_work_month_people(false));
    $rotationStage='attendance_punches';
    $punches=Db::all("SELECT a.id attendance_id,a.user_id,a.check_in,a.check_out
      FROM staff_attendance a JOIN users u ON u.id=a.user_id
      WHERE u.is_active=1 AND a.check_in>=? AND a.check_in<? ORDER BY a.check_in,a.id",[$start->format('Y-m-d H:i:s'),$end->format('Y-m-d H:i:s')]);
  }
  $rotationStage='rotation_classification';
  $rows=_shift_rotation_rows($people,$punches,$start,$end);
  $totals=array_fill_keys(['morning','afternoon','night','matched_days','outside_days','open_sessions'],0);
  $missing=0;$missingIdentity=0;
  foreach($rows as $row){foreach($totals as $key=>$unused)$totals[$key]+=$row[$key]??0;if($row['missing_source'])$missing++;if($row['national_code']==='')$missingIdentity++;}
  return ['year'=>$year,'month'=>$month,'source'=>$final?'finalized':'live','rows'=>$rows,'totals'=>$totals,'missing_source_count'=>$missing,'missing_identity_count'=>$missingIdentity];
  } catch (Throwable $error) {
    error_log(sprintf('shift_rotation_failure stage=%s period=%04d/%02d exception=%s detail=%s',
      $rotationStage,$year,$month,get_class($error),str_replace(["\\r","\\n"],' ',substr($error->getMessage(),0,300))));
    throw $error;
  }
}
function _shift_rotation_xlsx(array $report){
  $xw=new XlsxWriter(['Ø±Ø¯ÛŒÙ','Ù†Ø§Ù… Ùˆ Ù†Ø§Ù… Ø®Ø§Ù†ÙˆØ§Ø¯Ú¯ÛŒ','Ú©Ø¯ Ù…Ù„ÛŒ','Ø´Ù…Ø§Ø±Ù‡ Ù¾Ø±Ø³Ù†Ù„ÛŒ','ØµØ¨Ø­','Ø¹ØµØ±','Ø´Ø¨','Ø¬Ù…Ø¹ Ø±ÙˆØ² Ø·Ø¨Ù‚Ù‡â€ŒØ¨Ù†Ø¯ÛŒâ€ŒØ´Ø¯Ù‡','Ø±ÙˆØ² Ø¯Ø§Ø±Ø§ÛŒ ÙˆØ±ÙˆØ¯ Ø®Ø§Ø±Ø¬ Ø§Ø² Ø¨Ø§Ø²Ù‡','ÙˆØ±ÙˆØ¯ Ø¨Ø¯ÙˆÙ† Ø®Ø±ÙˆØ¬ Ù…Ø¹ØªØ¨Ø±']);
  $xw->setProfessionalStyle();
  $xw->setReportHeading('Ù…Ø­Ø§Ø³Ø¨Ù‡ Ú†Ø±Ø®Ø´ Ø´ÛŒÙØª Ù†ÛŒØ±ÙˆÙ‡Ø§',sprintf('Ø¯ÙˆØ±Ù‡: %04d/%02d | ØªØ¹Ø¯Ø§Ø¯ Ù†ÛŒØ±Ùˆ: %d | Ù…Ù†Ø¨Ø¹: %s | Ù†Ù‚Øµ ØªØ±Ø¯Ø¯: %d | Ú©Ø¯ Ù…Ù„ÛŒ Ù†Ø§Ù…ÙˆØ¬ÙˆØ¯: %d',$report['year'],$report['month'],count($report['rows']),$report['source']==='finalized'?'Ù…Ø§Ù‡ Ù†Ù‡Ø§ÛŒÛŒâ€ŒØ´Ø¯Ù‡':'ØªØ±Ø¯Ø¯ Ø«Ø¨Øªâ€ŒØ´Ø¯Ù‡',$report['missing_source_count'],$report['missing_identity_count']),
    'ØµØ¨Ø­ Û°Ûµ:Û°Û°â€“Û±Û±:Û°Û° | Ø¹ØµØ± Û±Û´:Û°Û°â€“Û±Û¸:Û°Û° | Ø´Ø¨ Û²Û±:Û°Û°â€“Û²Û³:Û°Û° | Ø³Ù‡Ù… Ø±ÙˆØ² Ø¨ÛŒÙ† Ø´ÛŒÙØªâ€ŒÙ‡Ø§ÛŒ Ù…ØªÙ…Ø§ÛŒØ² ØªÙ‚Ø³ÛŒÙ… Ù…ÛŒâ€ŒØ´ÙˆØ¯');
  $xw->setHeaderGroup(4,6,'Ú†Ø±Ø®Ø´ Ø´ÛŒÙØª (Ø±ÙˆØ²)');
  foreach([8,30,18,18,12,12,12,20,24,24] as $col=>$width)$xw->setColWidth($col,$width);
  $xw->setTextCol(2);$xw->setTextCol(3);
  foreach([4,5,6] as $col)$xw->setDecimalCol($col);
  foreach($report['rows'] as $index=>$row){
    $xw->addRow([$index+1,$row['name'],$row['national_code'],$row['personnel_code'],$row['morning'],$row['afternoon'],$row['night'],$row['matched_days'],$row['outside_days'],$row['open_sessions']]);
    $xw->setComment($index,4,'Ù…Ø¨Ù†Ø§Û×Mü×¯Ê×¬¢h­µçX^
KZ[ŠŒ
[
I[Z]
JNÂˆ	[Ý™YLÂˆžHÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕ
ˆ”“ÓH[]™\žWÜ]Y]YHÒT‘HÝ]\ÏIÙ˜Z[Y	ÈS‘][\Ï[X^Ø][\ÈÔ‘Tˆ–HYTÐÈSRU	[Z]ŠNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	ŠHÂˆŽŽœ[Š’S”ÑT•S•È[]™\žWÙXYÛ]\œÊÜšYÚ[˜[Ü]Y]YWÚYÚ[›™[\™Ù]Ý\K\™Ù]ÚY×Ý˜[YK]K›ÙK^[ØY][\Ë\ÝÙ\œ›ÜŠHSQTÊËËËËËËËËËÊH‹É–ÉÚY	×K	–ÉØÚ[›™[	×K	–ÉÝ\™Ù]Ý\I×K	–ÉÝ\™Ù]ÚY	×K	–ÉÝ×Ý˜[YI×K	–ÉÝ]I×K	–ÉØ›ÙI×K	–ÉÜ^[ØY	×K	–ÉØ][\É×K	–ÉÛ\ÝÙ\œ›Ü‰×WJNÂˆŽŽœ[Š•TUH[]™\žWÜ]Y]YHÑUÝ]\ÏIØØ[˜Ù[Y	Ë\]YØ]S“ÕÊ
HÒT‘HYOÈ‹É–ÉÚY	×WJNÂˆ	[Ý™Y
ÊÎÂˆBˆHØ]Ú
›ÝØX›H	JHÈÜ\ÙM—ÛÙÊ	ÝØ\›š[™ÉË	Ù[]™\žK\ÝÙY\	Ë	KO™Ù]Y\ÜØYÙJ
JNÈBˆ™]\›ˆ	[Ý™YÂŸB™[˜Ý[ÛˆÜ\ÙM—Ü›Ú™XÝÜÝ]\Ê
^Âˆ	˜\ÙHH[˜Ý[Û—Ù^\ÝÊ	×Ü\ÙMWÜ›Ú™XÝÜÝ]\ÉÊHÈÜ\ÙMWÜ›Ú™XÝÜÝ]\Ê
HˆÉØÛÛ\]Y	ÏO–×K	Ü™[XZ[š[™ÉÏO–×K	Ý™\œÚ[Û‰ÏO–×WNÂˆ	˜\ÙVÉÝ™\œÚ[Û‰×HHÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰×NÂˆ	˜\ÙVÉØÛÛ\]Y	×V×HHÉÚÙ^IÏO‰ÚÛY^WØYZ[—Ú[\Ü	Ë	Ý]IÏO‰öav+öã6,vã6*ˆ6b6)öã6avo¶b6,v*ˆ6*¶.v-öã6a6)ö*ˆ6,v,öavã6+ö,H\Ü˜YKœ6bTH6av+öã6,vã6*¶ã	Ë	ÜÝ]\ÉÏO‰ÙÛ™I×NÂˆ	˜\ÙVÉØÛÛ\]Y	×V×HHÉÚÙ^IÏO‰Ù[]™\žWÙXYÛ]\‰Ë	Ý]IÏO‰ÑXY[]\ˆ6*6,v)öã6o¶ã6)öax #6aö)öã6a¶)öavb6`v`ˆ6b6o¶)öªv,ö)ö,¶ã6-v`H6)ö,v,ö)öa	Ë	ÜÝ]\ÉÏO‰ÙÛ™I×NÂˆ	˜\ÙVÉØÛÛ\]Y	×V×HHÉÚÙ^IÏO‰Û[Øš[WÙXYÛ›ÜÝXÜÉË	Ý]IÏO‰ö*ö*6*ˆ6+¶-ö)öaö)öã6)öoˆ6avb6*6)öã6a6b6«ö,¶)ö,v-6*¶-6+¶ã6-vã6+ö,ö*¶«ö)öaÉË	ÜÝ]\ÉÏO‰ÙÛ™I×NÂˆ	˜\ÙVÉØÛÛ\]Y	×V×HHÉÚÙ^IÏO‰ÝÛÜš×Ü[WØØ[Ý[]Ü—Ø\IË	Ý]IÏO‰ÐTH6av+v)ö,ö*6aÈ6(¶,¶av)öã6-6ã6`¶b6)öa¶ã6aˆ6ªv)ö,vªv,v+È6*6,v)öã6aö,H6,öav*‰Ë	ÜÝ]\ÉÏO‰ÙÛ™I×NÂˆ	˜\ÙVÉØÛÛ\]Y	×V×HHÉÚÙ^IÏO‰ÚX[ØÚXÚÜ×ÝŒ‰Ë	Ý]IÏO‰ö¡¶ªH6,öa6)öav*ˆ6a¶,ö+¶aÈ6ìˆ6*6,v)öã6+öã6*¶)ö*6ã6,ö#6-v`H6o¶ã6)öaH6b6+¶-ö)öaö)öã6)ö+¶ã6,IË	ÜÝ]\ÉÏO‰ÙÛ™I×NÂˆ	˜\ÙVÉØÛÛ\]Y	×V×HHÉÚÙ^IÏO‰Ø][™[˜ÙWÛÝ™\›šYÚÜÜ]ÝŒ‰Ë	Ý]IÏO‰ö*¶`¶,öã6aH6+ö`¶ã6`ˆ6*¶,v+ö+öaö)öã6.v*6b6,vã6)ö,ˆ6a¶ã6avaø #6-6*6+ö,H6«ö,¶)ö,v-6,vb6,¶)öa¶aÈ6b6av)öaö)öa¶aÉË	ÜÝ]\ÉÏO‰ÙÛ™I×NÂˆ	˜\ÙVÉØÛÛ\]Y	×V×HHÉÚÙ^IÏO‰ÜÝ\œ\×ÛX[˜YÙ[Y[Ü[™[	Ë	Ý]IÏO‰ö,v)ö*6-È6av+öã6,vã6*¶ã6*¶*6+öã6a6av)ö,¶)ö+È6+v-¶b6,H6*6aÈ6)ö-¶)ö`vaø #6ªv)ö,H6b6a6.¶b6*¶*6+öã6a	Ë	ÜÝ]\ÉÏO‰ÙÛ™I×NÂˆ	˜\ÙVÉØÛÛ\]Y	×V×HHÉÚÙ^IÏO‰ÙœšY^WÚÛY^WØØ[×Ùš^	Ë	Ý]IÏO‰ö)ö-va6)ö+H6av+v)ö,ö*6aÈ6+6av.vaø #6ªv)ö,vã6b6*¶.v-öã6a8 #6ªv)ö,vã6+ö,HTH6av+v)ö,ö*6aÈ6`¶b6)öa¶ã6a‰Ë	ÜÝ]\ÉÏO‰ÙÛ™I×NÂˆ	˜\ÙVÉÜ™[XZ[š[™É×HHÂˆÉÚÙ^IÏO‰Û˜]]™WÙšY[Ý\Ý	Ë	Ý]IÏO‰ö*¶,ö*ˆ6avã6+ö)öa¶ã6a¶,ö+¶aÈTÈ6,vb6ã6¡¶a¶+È6«öb6-6ã6b6)ö`¶.vã6*6,v)öãÔö#6(¶a6)ö,vaH6b\Ú	Ë	Üš[Üš]IÏO‰ÚYÚ	×KˆÉÚÙ^IÏO‰Ü[™[Ü™X[ØZ[	Ë	Ý]IÏO‰ÐZ[6b6)ö`¶.vã6o¶a¶a6*6)È6)ö*6,¶)ö,H›ÙKÕš]H6+ö,H6av+vã6-È6*¶b6,ö.vaÈ6,ö)ö,¶av)öaˆ6b6+v,6`H6ªv)öava˜X™[6av,vb6,v«ö,IË	Üš[Üš]IÏO‰ÚYÚ	×KˆÉÚÙ^IÏO‰ÛØYÝ\Ý	Ë	Ý]IÏO‰ö*¶,ö*ˆ6*6)ö,v«ö,6)ö,vã6aöav,¶av)öaˆ6ªv)ö,v*6,v)öaˆ6b6,v)öa¶a¶+ö«ö)öaˆ6+ö,H6,ö,vb6,H6a¶aö)öã6ã	Ë	Üš[Üš]IÏO‰ÛYY][I×KˆNÂˆ™]\›ˆ	˜\ÙNÂŸB‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙM‹ÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^ÈÜ\ÙM—Ù[œÝ\™WÝX›\Ê
NÈ™]\›ˆÜ\ÙM—Ü›Ú™XÝÜÝ]\Ê
NÈK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]‰Ë[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰×NÈKYJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÉË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒ‹	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰×NÈKYJNÂ‚‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ÚÛY^\ËÚ[\Ü	Ë[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙM—Ù[œÝ\™WÝX›\Ê
NÂˆ	][\ÈH	–ÉÚ][\É×HÏÈ×NÂˆYˆ
\×ÜÝš[™Ê	][\ÊJHÂˆ	›ÝÜÏV×NÈ›Ü™XXÚ
™Y×ÜÜ]
	Ë××‹ÉË	][\ÊH\È	[™JHÈ	[™O]š[J	[™JNÈYŠI[™JHÛÛ[YNÈ	\Ï\™Y×ÜÜ]
	ËÖË×KÉË	[™KŠNÈ	›ÝÜÖ×OVÉÚ™]IÏOš[J	\ÖÌOÏÉÉÊK	Ý]IÏOš[J	\ÖÌWOÏÉö*¶.v-öã6a6,v,öavã	ÊWNÈH	][\ÏI›ÝÜÎÂˆBˆYˆ
Z\×Ø\œ˜^J	][\ÊJHŽ™\œ›ÜŠ	ö`v,vav*ˆ6*¶.v-öã6a6)ö*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰Ë
NÂˆ	ÚÏLÈ	˜YLÂˆ›Ü™XXÚ
	][\È\È	]
HÂˆ	™HÝ—Ü™\XÙJÉËIË	Ë‰×K	ËÉËš[J
Ýš[™ÊJ	]ÉÚ™]I×HÏÈ	]ÉÙ]I×HÏÈ	ÉÊJJNÂˆYˆ
\™Y×ÛX]Ú
	Ë×ŒVÌÍWÌŸW×ÌKŸW×ÌKŸIÉË	™
JHÈ	˜Y
ÊÎÈÛÛ[YNÈBˆÉK	K	OX\œ˜^WÛX\
	Ú[˜[	Ë^ÙJ	ËÉË	™
JNÈ	™\Üš[Š	ÉLÉL™ÉL™	Ë	K	K	
NÂˆŽŽœ[Š’S”ÑT•S•ÈÛY^\Ê™]K]KÛÝ\˜ÙJHSQTÊËËÊHÓˆTPÐUHÑVHTUH]OUSQTÊ]JKÛÝ\˜ÙOUSQTÊÛÝ\˜ÙJH‹É™
Ýš[™ÊJ	]ÉÝ]I×HÏÈ	ö*¶.v-öã6a6,v,öavã	ÊK	ØYZ[‹Z[\Ü	×JNÈ	ÚÊÊÎÂˆBˆÜ\ÙM—ÛÙÊ	Ú[™›ÉË	ÚÛY^\ÉË	ÚÛY^\È[\ÜY	ËÉÛÚÉÏO‰ÚË	Ø˜Y	ÏO‰˜Y	ØžIÏO‰VÉÚY	×OÏÛ[JNÂˆ™]\›ˆÉÛÚÉÏOYK	Ú[\ÜY	ÏO‰ÚË	Ú[˜[Y	ÏO‰˜YNÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹Ü[KY[™Ú[™KØØ[Ý[]IË[˜Ý[ÛŠ		‹	J^Âˆ	›ÛHH™Y×Ü™\XÙJ	ËÖ×˜K^KVŒNW×WKÉË	ÉË
Ýš[™ÊJ	–ÉÜ›ÛWÚÙ^I×HÏÈ	ÙY˜][	ÊJNÂˆ™]\›ˆÜ\ÙM—ÝÛÜš×ØØ[Ê	›ÛK
Ýš[™ÊJ	–ÉØÚXÚÚ[‰×HÏÈ	ÉÊK
Ýš[™ÊJ	–ÉØÚXÚÛÝ]	×HÏÈ	ÉÊK	–ÉÚ™]I×HÏÈ[
NÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KÛ[Øš[KÙ\œ›Ü‹[ÙÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙM—Ù[œÝ\™WÝX›\Ê
NÂˆŽŽœ[Š’S”ÑT•S•È[Øš[WÙ\œ›Ü—ÛÙÜÊ\Ù\—ÚY]šXÙWÚY\Ý™\œÚ[Û‹ØÜ™Y[‹Y\ÜØYÙKÝXÚË^˜JHSQTÊËËËËËËÊH‹ÉVÉÚY	×OÏÛ[	VÉÙ]šXÙWÚY	×OÏÊ	–ÉÙ]šXÙWÚY	×OÏÛ[
KÝXœÝŠ
Ýš[™ÊJ	–ÉØ\Ý™\œÚ[Û‰×OÏÐTÕ‘T”ÒSÓŠK
KÝXœÝŠ
Ýš[™ÊJ	–ÉÜØÜ™Y[‰×OÏÉÉÊK
KÝXœÝŠ
Ýš[™ÊJ	–ÉÛY\ÜØYÙI×OÏÉÉÊKL
KÝXœÝŠ
Ýš[™ÊJ	–ÉÜÝXÚÉ×OÏÉÉÊKL
KœÛÛ—Ù[˜ÛÙJ	–ÉÙ^˜I×OÏÖ×K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÜ›Û‹Ù[]™\žK\]Y]YKÜ›ØÙ\ÜÉË[˜Ý[ÛŠ		‹	J^Âˆ	Ù^HH	ÉÚÙ^I×HÏÈ	–ÉÚÙ^I×HÏÈ	ÉÎÂˆ	^XÝYHÜ\ÙM—ÜÙ][™Ê	ØÜ›Û—ÚÙ^IËÙ][Š	ÐÔ“Ó—ÒÑVIÊHÎˆ	ÉÊNÂˆYˆ
Z\×ÜÝš[™Ê	^XÝY
H	^XÝYOOIÉÈZ\×ÜÝš[™Ê	Ù^JHZ\ÚÙ\]X[Ê	^XÝY	Ù^JJHŽ™\œ›ÜŠ	öªva6ã6+È6ªv,vb6aˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËÊNÂˆËÈ]Y]YH›ØÙ\ÜÚ[™È]\Ý›ÝØZ]›Üˆ[œ™[]Y\ÙK\Ú^ØÚ[XH\Ü˜Y\Ë‚ˆ	›ØÙ\ÜÙYHÛ\Ü×Ù^\ÝÊ	Ñ[]™\žT]Y]YIÊHÈ[]™\žT]Y]YNŽœ›ØÙ\ÜÊ
[
J	–ÉÛ[Z]	×HÏÈL
JHˆÉÛÚÉÏO™˜[ÙK	Ù\œ›Ü‰ÏO‰Ñ[]™\žT]Y]YHZ\ÜÚ[™É×NÂˆ	XYHÜ\ÙM—Ù[]™\žWÜÝÙY\
L
NÂˆ™]\›ˆÉÛÚÉÏOˆY[\J	›ØÙ\ÜÙYÉÛÚÉ×JK	Ü›ØÙ\ÜÙY	ÏO‰›ØÙ\ÜÙY	ÙXYÛ]\œ×Û[Ý™Y	ÏO‰XYNÂŸKYJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ù[]™\žKYXY[]\œÉË[˜Ý[ÛŠ		‹	J^ÈÜ\ÙM—Ù[œÝ\™WÝX›\Ê
NÈ™]\›ˆŽŽ˜[
”ÑSPÕ
ˆ”“ÓH[]™\žWÙXYÛ]\œÈÔ‘Tˆ–HYTÐÈSRUÌŠNÈK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÜÞ\Ý[KZX[]Œ‰Ë[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙM—Ù[œÝ\™WÝX›\Ê
NÂˆ	X[HÉÜÝ]\ÉÏO‰ÛÚÉË	Ý[YIÏO™]J	ÖK[KYšNœÉÊK	ÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ—NÂˆžHÈŽŽ›Û™J	ÔÑSPÕIÊNÈ	X[ÉÙ]X˜\ÙI×OIÛÚÉÎÈHØ]Ú
›ÝØX›H	JHÈ	X[ÉÜÝ]\É×OIÙ\œ›Ü‰ÎÈ	X[ÉÙ]X˜\ÙI×OIÙ˜Z[	ÎÈBˆ	X[ÉÙ[]™\žWÜ]Y]YI×HHŽŽ˜[
”ÑSPÕÝ]\ËÓÕS•

ŠHÛÝ[”“ÓH[]™\žWÜ]Y]YHÔ“ÕT–HÝ]\ÈŠNÂˆ	X[ÉÙXYÛ]\œ×ØÛÝ[	×HH
[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH[]™\žWÙXYÛ]\œÈŠVÉÛ‰×HÏÈ
NÂˆ	X[ÉÛ[Øš[WÙ\œ›Üœ×Ì	×HH
[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH[Øš[WÙ\œ›Ü—ÛÙÜÈÒT‘HÜ™X]YØ]‘UWÔÕPŠ“ÕÊ
KS•T•SHVJHŠVÉÛ‰×HÏÈ
NÂˆ	X[ÉÜ™XÙ[Ù\œ›ÜœÉ×HHŽŽ˜[
”ÑSPÕ
ˆ”“ÓHÞ\Ý[WÚX[ÛÙÜÈÒT‘H]™[Sˆ
	Ù\œ›Ü‰Ë	ÝØ\›š[™ÉÊHÔ‘Tˆ–HYTÐÈSRUÌŠNÂˆ™]\›ˆ	X[ÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ØØXÚKØÛX\‰Ë[˜Ý[ÛŠ		‹	J^ÈÜ\ÙM—Ù[œÝ\™WÝX›\Ê
NÈžHÈŽŽœ[Š‘SUH”“ÓH\WØØXÚHŠNÈHØ]Ú
›ÝØX›H	JHßHÜ\ÙM—ÛÙÊ	Ú[™›ÉË	ØØXÚIË	Ø\HØXÚHÛX\™Y	ËÉØžIÏO‰VÉÚY	×OÏÛ[JNÈ™]\›ˆÉÛÚÉÏOYWNÈK˜[ÙKQRSŠNÂ‚‚‹ÊˆOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOBˆ
ˆ\ÙHËŒÈ8 %]]ÈÚY[\ÈRKÚXÚÚ[ˆ™Z™XÝ[ÛˆXYÛ›ÜÝXÜÂˆ
ˆ™\œÚ[ÛŽˆÚ]HMHÈ\KŒÂˆ
ˆOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÜ\ÙMÜ×Ù[œÝ\™J
^ÂˆYˆ
[˜Ý[Û—Ù^\ÝÊ	×Ü\ÙMWÙ[œÝ\™WØÛÜ™WÝX›\ÉÊJHÜ\ÙMWÙ[œÝ\™WØÛÜ™WÝX›\Ê
NÂˆžHÈŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ][™[˜ÙWÜ™Z™XÝÛÙÜÈ
Y’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVK\Ù\—ÚY’QÒS•“Õ•S[™WÚY’QÒS••SY]ÙTÒTŠÌ
H•S]PÒSPS
LÊH•S™ÈPÒSPS
LÊH•SXØÝ\˜XÞWÛHPÒSPS
LŠH•S™X\ÛÛˆV•SY]H”ÓÓˆ•SÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTS‘VYØ\›Ý\Ù\—Ý[YJ\Ù\—ÚYÜ™X]YØ]
KS‘VYØ\›Û[™WÝ[YJ[™WÚYÜ™X]YØ]
KS‘VYØ\›ØÜ™X]Y
Ü™X]YØ]
JHS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÈHØ]Ú
›ÝØX›H	JHßBŸBœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ø][™[˜ÙK\™Z™XÝ[ÙÜÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÂˆ	œ›ÛHHš[J
Ýš[™ÊJ	ÉÙœ›ÛI×HÏÈ	ÉÊJNÂˆ	ÈHš[J
Ýš[™ÊJ	ÉÝÉ×HÏÈ	ÉÊJNÂˆ	\Ù\’YH
[
J	ÉÝ\Ù\—ÚY	×HÏÈ
NÂˆ	Ú\™HH	ÌOLIÎÈ	\™ÜÏV×NÂˆYˆ
	œ›ÛHOOH	ÉÊHÈ	Ú\™HH	ÈS‘\‹˜Ü™X]YØ]HÉÎÈ	\™ÜÖ×HH	œ›ÛK‰ÈŒŒ	ÎÈBˆYˆ
	ÈOOH	ÉÊHÈ	Ú\™HH	ÈS‘\‹˜Ü™X]YØ]HÉÎÈ	\™ÜÖ×HH	Ë‰ÈŒÎNNNIÎÈBˆYˆ
	\Ù\’Yˆ
HÈ	Ú\™HH	ÈS‘\‹\Ù\—ÚYOÉÎÈ	\™ÜÖ×HH	\Ù\’YÈBˆ™]\›ˆŽŽ˜[
”ÑSPÕ\‹Š‹ÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YK˜ÛÙH[™WØÛÙKÓÓÐU
›ÜšYÚ[‹	ÈH	Ë™\Ý[˜][ÛŠH[™WÝ]Bˆ”“ÓH][™[˜ÙWÜ™Z™XÝÛÙÜÈ\‚ˆ“ÒSˆ\Ù\œÈHÓˆKšYX\‹\Ù\—ÚYS‘Kš\×ØXÝ]™OLBˆQ•“ÒSˆ[™\ØÓˆšYX\‹›[™WÚYˆÒT‘H	Ú\™HÔ‘Tˆ–H\‹šYTÐÈSRUL‹	\™ÜÊNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\ËÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^Âˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒË	ØÛÛ\]Y	ÏO–Âˆ	Ø]]×ÜÚYÜ[\×ØYZ[‰Ë	Ø][™[˜ÙWÜ™Z™XÝÛÙÜÉË	Ø]]×ÜÚYØÚXÚÚ[—ÝÚ[™ÝÉË	Ý™\œÚ[Û—ÌWÌÍ‰Ë	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆK	Ü™[XZ[š[™ÉÏO–Âˆ	Ü›ÙXÝ[Û—Ø[™WÝÚ]Ý]Øœ›ÝÜÙ\—Ø˜X™[	Ë	Ù[Ù]šXÙWÙšY[Ý\Ý	Ë	Ø]]ÛX]YØ\WÝ\ÝÜÝZ]IË	Ù^\›˜[ÛÙ™šXÚX[ÚÛY^WÜ›ÝšY\—ÝÚ[—Ø]˜Z[X›IÂˆWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜÉË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒË	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰×NÈKYJNÂ‚‚‹ÊˆOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOBˆ
ˆ\ÙHË8 %Ù™›[™HÞ[˜È›ØÙ\ÜÚ[™È[™][™[˜ÙH™[XXš[]Bˆ
ˆ™\œÚ[ÛŽˆÚ]HMHÈ\KŒÂˆ
ˆOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÜ\ÙMÜÙ[œÝ\™J
^ÂˆYˆ
[˜Ý[Û—Ù^\ÝÊ	×Ü\ÙM—Ù[œÝ\™WÝX›\ÉÊJHÜ\ÙM—Ù[œÝ\™WÝX›\Ê
NÂˆžHÈŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈÙ™›[™WÜÞ[˜×ÛÙÜÈ
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ\Ù\—ÚY’QÒS••Sˆ]šXÙWÚYTÒTŠLŒ
H•Sˆ][WÝ\HTÒTŠ
H•SˆÛY[Ý]ZYTÒTŠLŒ
H“Õ•SˆÛÝ\˜ÙWÜ]TÒTŠNLJH•Sˆ^[ØY”ÓÓˆ•SˆÝ]\ÈTÒTŠÌ
H“Õ•SQUS	Ü™XÙZ]™Y	Ëˆ\œ›ÜˆV•SˆÙ\™\—Ü™\Ý[”ÓÓˆ•Sˆ›ØÙ\ÜÙYØ]UUSQH•SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÛÙ™›[™WÚ][H
\Ù\—ÚYÛY[Ý]ZY
KˆS‘VYÛÙ™›[™WÝ\Ù\—Ý[YJ\Ù\—ÚYÜ™X]YØ]
KˆS‘VYÛÙ™›[™WÜÝ]\×Ý[YJÝ]\ËÜ™X]YØ]
KˆS‘VYÛÙ™›[™WÜ]Ý[YJÛÝ\˜ÙWÜ]Ü™X]YØ]
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÈHØ]Ú
›ÝØX›H	JHßBˆ›Ü™XXÚ
ÂˆÉÛÙ™›[™WÜÞ[˜×ÛÙÜÉË	ÜÛÝ\˜ÙWÜ]	Ë•TÒTŠNLJH•S—KÉÛÙ™›[™WÜÞ[˜×ÛÙÜÉË	Ù\œ›Ü‰Ë•V•S—KÉÛÙ™›[™WÜÞ[˜×ÛÙÜÉË	ÜÙ\™\—Ü™\Ý[	Ë’”ÓÓˆ•S—KÉÛÙ™›[™WÜÞ[˜×ÛÙÜÉË	Ü›ØÙ\ÜÙYØ]	Ë‘UUSQH•S—KˆÉÜÝY™—Ø][™[˜ÙIË	ØÛY[Ý]ZY	Ë•TÒTŠLŒ
H•S—KÉÜÝY™—Ø][™[˜ÙIË	ÛÙ™›[™WÜÞ[˜ÙY	Ë•S–RS•
JH“Õ•SQUS—KÉÜÝY™—Ø][™[˜ÙIË	ØÛY[ØÚXÚ×Ú[‰Ë‘UUSQH•S—KÉÜÝY™—Ø][™[˜ÙIË	ØÛY[ØÚXÚ×ÛÝ]	Ë‘UUSQH•S—BˆH\È	ÊHÈžHÈYˆ
ŽŽ›Û™J”ÒÕÈP“TÈRÑHÈ‹ÉÖÌWJH	‰ˆQŽŽ›Û™J”ÒÕÈÓÓSS”È”“ÓHÉÖÌ_HÒT‘HšY[OÈ‹ÉÖÌWWJJHŽŽœ[ŠSTˆP“HÉÖÌ_HQÓÓSSˆÉÖÌW_HÉÖÌ—_HŠNÈHØ]Ú
›ÝØX›H	JHßHBˆžHÈŽŽœ[ŠÔ‘PUHS‘VYÜÝY™—Ø]ØÛY[Ý]ZYÓˆÝY™—Ø][™[˜ÙJÛY[Ý]ZY
HŠNÈHØ]Ú
›ÝØX›H	JHßBˆžHÈŽŽœ[ŠÔ‘PUHS‘VYÜÝY™—Ø]ÛÙ™›[™HÓˆÝY™—Ø][™[˜ÙJÙ™›[™WÜÞ[˜ÙYÚXÚ×Ú[ŠHŠNÈHØ]Ú
›ÝØX›H	JHßBˆÜ\ÙM—ÜÙ]
	ÜÚ]WÝ™\œÚ[Û‰ËÒUWÕ‘T”ÒSÓŠNÈÜ\ÙM—ÜÙ]
	Ø\Ý™\œÚ[Û‰ËTÕ‘T”ÒSÓŠNÈÜ\ÙM—ÜÙ]
	Ù—Ý\Ü˜YWÝ™\œÚ[Û‰Ë	Ü\ÙMË\\LKŒÉÊNÂŸB™[˜Ý[ÛˆÜ\ÙMÜØÛY[Ý[YJ	Š^ÂˆYˆ
	ˆOOH[	ˆOOH	ÉÊH™]\›ˆ]J	ÖK[KYšNœÉÊNÂˆYˆ
\×Û[Y\šXÊ	ŠJHÈ	J›Ø]
IŽÈYˆ
	ˆˆŒ
H	ˆH	‹ÌLÈ	ÏJ[
IŽÈBˆ[ÙHÈ	ÈHÝÝ[YJ
Ýš[™ÊIŠNÈBˆYˆ
IÊH™]\›ˆ]J	ÖK[KYšNœÉÊNÂˆ	Z[ˆH[YJ
HHÊŽÈ	X^H[YJ
H
ÈŒÂˆYˆ
	È	Z[ŠH	ÈH	Z[ŽÈYˆ
	Èˆ	X^
H	ÈH[YJ
NÂˆ™]\›ˆ]J	ÖK[KYšNœÉË	ÊNÂŸB™[˜Ý[ÛˆÜ\ÙMÜÚ][WØ›ÙJ	]
^Âˆ	ˆH	]ÉØ›ÙI×HÏÈ	]ÉÜ^[ØY	×HÏÈ	]Âˆ™]\›ˆ\×Ø\œ˜^J	ŠHÈ	ˆˆ×NÂŸB™[˜Ý[ÛˆÜ\ÙMÜÜ›ØÙ\Ü×ÛÙ™›[™WÚ][J	]	K	]ZY
^Âˆ	]H
Ýš[™ÊJ	]ÉÜ]	×HÏÈ	]ÉÝ\I×HÏÈ	ÉÊNÂˆ	›ÙHHÜ\ÙMÜÚ][WØ›ÙJ	]
NÂˆ	]H™Y×Ü™\XÙJ	È×‹Ø\HÉË	ÉË	]
NÂˆYˆ
	]OOH	ËÛ^KØÚXÚÚ[‰ÊH™]\›ˆÜ\ÙMÜÛÙ™›[™WØÚXÚÚ[Š	›ÙK	K	]ZY	]
NÂˆYˆ
	]OOH	ËÛ^KØÚXÚÛÝ]	ÊH™]\›ˆÜ\ÙMÜÛÙ™›[™WØÚXÚÛÝ]
	›ÙK	K	]ZY	]
NÂˆYˆ
	]OOH	ËÛØØ][ÛœÉÊH™]\›ˆÜ\ÙMÜÛÙ™›[™WÛØØ][ÛœÊ	›ÙK	K	]ZY	]
NÂˆYˆ
	]OOH	ËØXÝ]š]IÊH™]\›ˆÜ\ÙMÜÛÙ™›[™WØXÝ]š]J	›ÙK	K	]ZY	]
NÂˆYˆ
	]OOH	ËÛÙ™šXÚX[]š\Ú]ÉÊH™]\›ˆÜ\ÙMÜÛÙ™›[™WÛÙ™šXÚX[Ýš\Ú]
	›ÙK	K	]ZY	]
NÂˆYˆ
	]OOH	ËÛ^KÝÙ[˜\™KYÜ˜[ÉÊH™]\›ˆÜ\ÙMÜÛÙ™›[™WÝÙ[˜\™WÙÜ˜[
	›ÙK	K	]ZY	]
NÂˆYˆ
	]OOH	ËÛ^KØÝ[\˜[XXÝ]š]Y\ÉÊH™]\›ˆÜ\ÙMÜÛÙ™›[™WØÝ[\˜[ØXÝ]š]J	›ÙK	K	]ZY	]
NÂˆYˆ
	]OOH	ËÜ™\ÜÉÊH™]\›ˆÜ\ÙMÜÛÙ™›[™WÜ™\Ü
	›ÙK	K	]ZY	]
NÂˆ›ÝÈ™]È^Ù\[ÛŠ	ö)öã6aˆ6a¶b6.H6+ö,v+¶b6)ö,ö*ˆ6(¶`va6)öã6aˆ6aöa¶b6,ˆ6o¶,v+ö)ö,¶-8 #6o¶,6ã6,H6a¶ã6,ö*Žˆ	Ë‰]
NÂŸB™[˜Ý[ÛˆÜ\ÙMÜÛÙ™›[™WØÚXÚÚ[Š	‹	K	]ZY	]
^ÂˆYˆ
ŽŽ›Û™J”ÑSPÕY”“ÓHÝY™—Ø][™[˜ÙHÒT‘H\Ù\—ÚYOÈS‘ÛY[Ý]ZYOÈSRUH‹Ê[
IVÉÚY	×K	]ZYJJH™]\›ˆÉÛÚÉÏOYK	Ù\XØ]IÏOYK	ÚÚ[™	ÏO‰ØÚXÚÚ[‰×NÂˆ	Y]ÙHÝÛÝÙ\Š
Ýš[™ÊJ	–ÉÛY]Ù	×HÏÈ	ÙÜÉÊJNÂˆYˆ
[—Ø\œ˜^J	Y]ÙÉÜ\‰Ë	Û™˜ÉË	Ü™šY	Ë	Ø	Ë	Ø›Y]ÛÝ	×KYJJH›ÝÈ™]È^Ù\[ÛŠ	ö)öã6aˆ6,vb6-6*ö*6*ˆ6+v-¶b6,H6o¶-6*¶ã6*6)öa¶ã6a¶avã8 #6-6b6+Ëˆ6)ö,ˆÔö#ÚKQšH6ã6)ÈÔÓH6)ö,ö*¶`v)ö+öaÈ6ªva¶ã6+Ë‰ÊNÂˆÉ]	™×HH˜[YÙ[Ê	–ÉÛ]	×HÏÈ[	–ÉÛ™É×HÏÈ[
NÂˆYˆ

	]OOH[	™ÈOOH[
H	‰ˆ	Y]ÙOOH	ÝÚYšIÊH›ÝÈ™]È^Ù\[ÛŠ	öavb6`¶.vã6*ˆ6*ö*6*ˆ6b6,vb6+È6(¶`va6)öã6aˆ6b6+6b6+È6a¶+ö)ö,v+ÉÊNÂˆ	[™RYH
[
J	–ÉÛ[™WÚY	×HÏÈ
NÂˆ	[™RYÈH\Ù\—ØÚXÚÚ[—Û[™WÚYÊ	JNÂˆYˆ
	[™RYÈOOH[
H	[™RYÈH\œ˜^WÛX\
	Ú[˜[	Ë\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕY”“ÓH[™\ØŠK	ÚY	ÊJNÂˆYˆ
	[™RY	‰ˆ
Z\×Ø\œ˜^J	[™RYÊHZ[—Ø\œ˜^J	[™RY\œ˜^WÛX\
	Ú[˜[	Ë	[™RYÊKYJJJH	[™RYHÂˆ	XØÈH\ÜÙ]
	–ÉØXØÝ\˜XÞI×JHÈX^
Z[ŠML
›Ø]
I–ÉØXØÝ\˜XÞI×JJHˆÂˆ	^˜TˆHX^

[
WÜ™\WÜÙ][™Ê	ØÚXÚÚ[—Ù\œ›Ü—Ü˜Y]\×ÛIË
JH
È
[
XÙZ[
Z[Š	XØÈ
ˆÍJJNÂˆ	ÝH[ÂˆYˆ
	Y]ÙOOH	ÙÜÉÊHÂˆ	ÙX\˜ÚH	[™RYÈÉ[™RYHˆ	[™RYÎÂˆ	ÝHÝ][Û—Ø]ÜÚ[
	]	™Ë	ÙX\˜Ú	^˜TŠNÂˆYˆ
IÝ	‰ˆ	[™RY	‰ˆ\×Ø\œ˜^J	[™RYÊJH	ÝHÝ][Û—Ø]ÜÚ[
	]	™Ë	[™RYË	^˜TŠNÂˆYˆ
IÝ
HÂˆ	™X\ˆHÛ™X\™\ÝÜÝ][ÛŠ	]	™Ë\×Ø\œ˜^J	[™RYÊOÉ[™RYÎŠ	[™RYÖÉ[™RYN–×JJNÂˆ	™X\ÛÛˆH	™X\ˆÈ
	ö+¶)ö,v+6)ö,ˆ6av+v+öb6+öaö&È6a¶,¶+öã6ªx #6*¶,vã6aˆ6)öã6,ö*¶«ö)öaÈ	Ë‰™X\–ÉÛ˜[YI×K‰È6+ö,H	Ëœ›Ý[™
	™X\–ÉÙ\Ý[˜ÙWÛI×JK‰È6av*¶,IÊHˆ	ö+¶)ö,v+6)ö,ˆ6av+v+öb6+öaÉÎÂˆØ][™[˜ÙWÜ™Z™XÝÛÙÊ
[
IVÉÚY	×K	[™RY	Y]Ù	]	™Ë	XØË	™X\ÛÛ‹ÉÛÙ™›[™IÏOYK	ØÛY[Ý]ZY	ÏO‰]ZYJNÂˆ›ÝÈ™]È^Ù\[ÛŠ	™X\ÛÛŠNÂˆBˆ	[™RYH
[
J	ÝÉÛ[™WÚY	×HÏÈ	[™RY
NÂˆBˆYˆ
	Y]ÙOOH	ÝÚYšIÊHÂˆËÈ[Ø^\È˜[Y]HÚKQšH›ÛÙˆYØZ[œÝ]™\žH\ÜÚYÛ™Y[™NÈ™]™\ˆ\ÝÛY[[™WÚY[Û™K‚ˆ	›ÛÙˆHš[J
Ýš[™ÊJ	–ÉÜ›ÛÙ‰×HÏÈ	ÉÊJNÂˆYˆ
	›ÛÙˆOOH	ÉÈZ\×Ø\œ˜^J	[™RYÊHI[™RYÊH›ÝÈ™]È^Ù\[ÛŠ	ö-6a¶)ö,öaöeÚKQšH6*6,v)öã6*ö*6*ˆ6(¶`va6)öã6aˆ6avb6+6b6+È6a¶ã6,ö*‰ÊNÂˆ	›Ü›HHØ][™[˜ÙWÛ›Ü›X[^™WØœÜÚY
	›ÛÙŠNÂˆYˆ
	›Ü›HOOH	ÉÊH›ÝÈ™]È^Ù\[ÛŠ	ö`¶)öa6*”ÔÒQ6)ö,v,ö)öa6ã6av.v*¶*6,H6a¶ã6,ö*‰ÊNÂˆ	ÛÛ™H›[™WÚYSˆ
‹š[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	[™RYÊK	ÏÉÊJKˆŠHŽÂˆ	Ø[™ÈHŽŽ˜[
”ÑSPÕ[™WÚY˜[YH”“ÓH[™WÚY[ÈÒT‘HÚ[™IÝÚYšIÈS‘
	ÛÛ™
H‹	[™RYÊNÂˆ	X]ÚY[™RYHÂˆ›Ü™XXÚ
	Ø[™È\È	ÊHÈYˆ
Ø][™[˜ÙWÛ›Ü›X[^™WØœÜÚY
	ÖÉÝ˜[YI×JHOOH	›Ü›JHÈ	X]ÚY[™RYH
[
IÖÉÛ[™WÚY	×NÈœ™XZÎÈHBˆYˆ
IX]ÚY[™RY
H›ÝÈ™]È^Ù\[ÛŠ	Ð”ÔÒQ6)ö,öªva¸ #6-6+öaÈ6*6)È6aöã6¡¸ #6ã6ªH6)ö,ˆ6+¶-öb6-È6av+6)ö,ˆ6-6av)È6av-ö)ö*6`¶*ˆ6a¶+ö)ö,v+ÉÊNÂˆ	[™RYH	X]ÚY[™RYÂˆBˆYˆ
I[™RY	‰ˆ	Y]ÙOOH	ÙÜÉÈ	‰ˆ	Y]ÙOOH	ÝÚYšIÊHÂˆ	›ÛÙˆHš[J
Ýš[™ÊJ	–ÉÜ›ÛÙ‰×HÏÈ	ÉÊJNÂˆYˆ
	›ÛÙˆOOH	ÉÈ	‰ˆ\×Ø\œ˜^J	[™RYÊH	‰ˆ	[™RYÊHÂˆ	›Ü›HHÝÛÝÙ\ŠÝ—Ü™\XÙJÉÈ	Ë	Î‰Ë	ËI×K	ÉË	›ÛÙŠJNÂˆ	ÛÛ™H›[™WÚYSˆ
‹š[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	[™RYÊK	ÏÉÊJKˆŠHŽÂˆ	Ø[™ÈHŽŽ˜[
”ÑSPÕ[™WÚYÚ[™˜[YH”“ÓH[™WÚY[ÈÒT‘HÚ[™OÈS‘
	ÛÛ™
H‹\œ˜^WÛY\™ÙJÉY]ÙK	[™RYÊJNÂˆ›Ü™XXÚ
	Ø[™È\È	ÊHÂˆYˆ
ÝÛÝÙ\ŠÝ—Ü™\XÙJÉÈ	Ë	Î‰Ë	ËI×K	ÉË	ÖÉÝ˜[YI×JJHOOH	›Ü›JHÈ	[™RYH
[
IÖÉÛ[™WÚY	×NÈœ™XZÎÈBˆBˆBˆBˆYˆ
I[™RY
H›ÝÈ™]È^Ù\[ÛŠ	ö+¶-È6*ö*6*ˆ6b6,vb6+È6(¶`va6)öã6aˆ6av-6+¶-H6a¶ã6,ö*‰ÊNÂˆËÈ6av+v+öb6+öã6*ˆ6,vb6-6*ö*6*ˆ6+v-¶b6,H6*6,v)öã6+¶-È6*¶-6+¶ã6-x #6+ö)ö+öaø #6-6+öaÈ6+ö,H6+v)öa6*ˆ6(¶`va6)öã6aˆ6a¶ã6,ˆ6,v.v)öã6*ˆ6avã8 #6-6b6+Ë‚ˆ	›ÝÈHŽŽ›Û™J”ÑSPÕÚXÚÚ[—ÛY]ÙÈ”“ÓH[™\ØÒT‘HYOÈ‹É[™RYJNÂˆYˆ
	›ÝÈ	‰ˆY[\J	›ÝÖÉØÚXÚÚ[—ÛY]ÙÉ×JJHÂˆ	[ÝÙYHœÛÛ—ÙXÛÙJ	›ÝÖÉØÚXÚÚ[—ÛY]ÙÉ×KYJNÂˆYˆ
\×Ø\œ˜^J	[ÝÙY
JH	[ÝÙYH\œ˜^WÝ˜[Y\Ê\œ˜^WÙš[\Š	[ÝÙY›Š	JOOˆZ[—Ø\œ˜^JÝÛÝÙ\Š
Ýš[™ÊIJKÉÜ\‰Ë	Û™˜ÉË	Ü™šY	Ë	Ø	Ë	Ø›Y]ÛÝ	×KYJJJNÂˆYˆ
\×Ø\œ˜^J	[ÝÙY
H	‰ˆ	[ÝÙY	‰ˆZ[—Ø\œ˜^J	Y]Ù	[ÝÙYYJJH›ÝÈ™]È^Ù\[ÛŠ	ö,vb6-6*ö*6*ˆ6+v-¶b6,H6*6,v)öã6+¶-È6*¶-6+¶ã6-x #6+ö)ö+öaø #6-6+öaÈ6av+6)ö,ˆ6a¶ã6,ö*‰ÊNÂˆBˆ	ÛY[[YHHÜ\ÙMÜØÛY[Ý[YJ	–ÉØÛY[Ý[YI×HÏÈ	]ÉÜ]Y]YYØ]	×HÏÈ[
NÂˆ	Ü[ˆHŽŽ›Û™J”ÑSPÕY”“ÓHÝY™—Ø][™[˜ÙHÒT‘H\Ù\—ÚYOÈS‘ÚXÚ×ÛÝ]TÈ•SÔ‘Tˆ–HYTÐÈSRUH‹ÉVÉÚY	×WJNÂˆYˆ
	Ü[ŠH™]\›ˆÉÛÚÉÏOYK	Ø[™XYWÛÜ[‰ÏOYK	Ø][™[˜ÙWÚY	ÏOŠ[
IÜ[–ÉÚY	×K	ÚÚ[™	ÏO‰ØÚXÚÚ[‰×NÂˆËÈ™Z™XÝÛ›H\È˜]Ú][NÈHYØXÞHÙ™›[™H[™[ÜH]\Ý™[XZ[ˆ[XÝ‚ˆØ][™[˜ÙWØÚXÚÚ[—Ý˜Y™šXÊ
[
IVÉÚY	×K	ÛY[[YKYJNÂˆ	Ý][ÛˆH	Y]ÙOOH	ÝÚYšIÈÈ[ˆ

	ÝÉÛ˜[YI×HÏÈ[
HÎˆÜÝ][Û—Û˜[YWØ]
	]	™Ë	[™RYÊJNÂˆ	YHŽŽš[œÙ\
’S”ÑT•S•ÈÝY™—Ø][™[˜ÙJ\Ù\—ÚY[™WÚYY]ÙÚXÚ×Ú[‹[—Û][—Û™Ë[—ÜÝ][Û‹ÛY[Ý]ZYÙ™›[™WÜÞ[˜ÙYÛY[ØÚXÚ×Ú[ŠHSQTÊËËËËËËËËKÊH‹ˆÉVÉÚY	×K	[™RY	Y]Ù	ÛY[[YK	]	™Ë	Ý][Û‹	]ZY	ÛY[[YWJNÂˆžHÈÛ›ÝYžWØ][™[˜ÙWØXÝ[ÛŠ	ØÚXÚÚ[‰Ë
[
IVÉÚY	×K	[™RY	Y]Ù	Ý][Û‹	ÛY[[YJNÈHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ÛÙ™›[™H][™[˜ÙHÚXÚÚ[ˆ[\˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆ™]\›ˆÉÛÚÉÏOYK	Ø][™[˜ÙWÚY	ÏO‰Y	ÚÚ[™	ÏO‰ØÚXÚÚ[‰Ë	ÛÙ™›[™WÜÞ[˜ÙY	ÏOYK	ØÚXÚ×Ú[‰ÏO‰ÛY[[YWNÂŸB™[˜Ý[ÛˆÜ\ÙMÜÛÙ™›[™WØÚXÚÛÝ]
	‹	K	]ZY	]
^ÂˆYˆ
ŽŽ›Û™J”ÑSPÕY”“ÓHÝY™—Ø][™[˜ÙHÒT‘H\Ù\—ÚYOÈS‘ÛY[Ý]ZYOÈS‘ÚXÚ×ÛÝ]TÈ“Õ•SSRUH‹Ê[
IVÉÚY	×K	]ZYJJH™]\›ˆÉÛÚÉÏOYK	Ù\XØ]IÏOYK	ÚÚ[™	ÏO‰ØÚXÚÛÝ]	×NÂˆÉ]	™×HH˜[YÙ[Ê	–ÉÛ]	×HÏÈ[	–ÉÛ™É×HÏÈ[
NÂˆ	ÛY[[YHHÜ\ÙMÜØÛY[Ý[YJ	–ÉØÛY[Ý[YI×HÏÈ	]ÉÜ]Y]YYØ]	×HÏÈ[
NÂˆ	Ü[ˆHŽŽ›Û™J”ÑSPÕYÚXÚ×Ú[‹[™WÚYY]Ù”“ÓHÝY™—Ø][™[˜ÙHÒT‘H\Ù\—ÚYOÈS‘ÚXÚ×ÛÝ]TÈ•SÔ‘Tˆ–HYTÐÈSRUH‹ÉVÉÚY	×WJNÂˆYˆ
IÜ[ŠH›ÝÈ™]È^Ù\[ÛŠ	ö*6,v)öã6+¶,vb6+6(¶`va6)öã6a¶#6b6,vb6+È6*6)ö,¶ã6+ö,H6,ö,vb6,H6b6+6b6+È6a¶+ö)ö,v+ÉÊNÂˆ	Ý][ÛˆHÜÝ][Û—Û˜[YWØ]
	]	™Ë\Ù\—Û[™WÚYÊ	JJNÂˆYˆ
ÝÝ[YJ	ÛY[[YJHHÝÝ[YJ	Ü[–ÉØÚXÚ×Ú[‰×JJH	ÛY[[YHH]J	ÖK[KYšNœÉËÝÝ[YJ	Ü[–ÉØÚXÚ×Ú[‰×JH
ÈŒ
NÂˆØ][™[˜ÙWØÚXÚÛÝ]Ý˜Y™šXÊ
[
IVÉÚY	×K	ÛY[[YK	Ü[–ÉØÚXÚ×Ú[‰×KYJNÂˆŽŽœ[Š•TUHÝY™—Ø][™[˜ÙHÑUÚXÚ×ÛÝ]OËÝ]Û]OËÝ]Û™ÏOËÝ]ÜÝ][ÛOËÙ™›[™WÜÞ[˜ÙYLKÛY[ØÚXÚ×ÛÝ]OÈÒT‘HYOÈ‹ÉÛY[[YK	]	™Ë	Ý][Û‹	ÛY[[YK	Ü[–ÉÚY	×WJNÂˆžHÈÛ›ÝYžWØ][™[˜ÙWØXÝ[ÛŠ	ØÚXÚÛÝ]	Ë
[
IVÉÚY	×K	Ü[–ÉÛ[™WÚY	×OÏÛ[	Ü[–ÉÛY]Ù	×OÏÉÙÜÉË	Ý][Û‹	ÛY[[YJNÈHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ÛÙ™›[™H][™[˜ÙHÚXÚÛÝ][\˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆ™]\›ˆÉÛÚÉÏOYK	Ø][™[˜ÙWÚY	ÏOŠ[
IÜ[–ÉÚY	×K	ÚÚ[™	ÏO‰ØÚXÚÛÝ]	Ë	ÛÙ™›[™WÜÞ[˜ÙY	ÏOYK	ØÚXÚ×ÛÝ]	ÏO‰ÛY[[YWNÂŸB™[˜Ý[ÛˆÜ\ÙMÜÛÙ™›[™WÛØØ][ÛœÊ	‹	K	]ZY	]
^Âˆ	[™ÜÈH	–ÉÜ[™ÜÉ×HÏÈ×NÂˆYˆ
Z\×Ø\œ˜^J	[™ÜÊHI[™ÜÊH™]\›ˆÉÛÚÉÏOYK	ÚÚ[™	ÏO‰ÛØØ][ÛœÉË	Ú[œÙ\Y	ÏOŒNÂˆ	LÂˆ›Ü™XXÚ
	[™ÜÈ\È	
HÂˆYˆ
Z\×Ø\œ˜^J	
JHÛÛ[YNÂˆ	]H\×Û[Y\šXÊ	ÉÛ]	×HÏÈ[
HÈ
›Ø]
IÉÛ]	×Hˆ[È	™ÈH\×Û[Y\šXÊ	ÉÛ™É×HÏÈ[
HÈ
›Ø]
IÉÛ™É×Hˆ[ÂˆYˆ
	]OO[[	™ÏOO[[
HÛÛ[YNÂˆ	˜]Õ[YOIÉØØ\\™YØ]	×HÏÈ	ÉÝÉ×HÏÈ	]ÉÜ]Y]YYØ]	×HÏÈ[YJ
NÂˆYŠY]ÙÙ^\ÝÊ	Ò	Ë	Ý[[Y]žQ^\žIÊJ^Âˆ	ÛXÞORŽ[[Y]žQ^\žJ	ËØ\KÛØØ][ÛœÉËÉØÛY[Ý]ZY	ÏO‰]ZY	Ü[™ÜÉÏO–ÖÉØØ\\™YØ]	ÏO‰˜]Õ[YWWWJNÂˆYŠ	ÛXÞVÉÚ[˜[Y	×_	ÛXÞVÉÜ™\ÜÛœÙI×HOO[[
XÛÛ[YNÂˆ	ÏIÛXÞVÉØ›ÙI×VÉÜ[™ÜÉ×VÌVÉØØ\\™YØ]	×NÂˆY[ÙH	ÏWÜ\ÙMÜØÛY[Ý[YJ	˜]Õ[YJNÂˆŽŽœ[Š’S”ÑT•S•ÈØØ][Û—Ü[™ÜÊ\Ù\—ÚY]™ËØ\\™YØ][ØÚÙY
HSQTÊËËËËÊH‹ÉVÉÚY	×K	]	™Ë	ËY[\J	ÉÛ[ØÚÙY	×JOÌNŒJNÈ	ŠÊÎÂˆBˆ™]\›ˆÉÛÚÉÏOYK	ÚÚ[™	ÏO‰ÛØØ][ÛœÉË	Ú[œÙ\Y	ÏO‰—NÂŸB™[˜Ý[ÛˆÜ\ÙMÜÛÙ™›[™WØXÝ]š]J	‹	K	]ZY	]
^Âˆ	]™[H™Y×Ü™\XÙJ	ËÖ×˜K^KVŒNW×WKÉË	ÉË
Ýš[™ÊJ	–ÉÚÚ[™	×HÏÈ	–ÉÙ]™[	×HÏÈ	ÛÙ™›[™WÙ]™[	ÊJNÂˆ	˜]Õ[YOI–ÉØ]	×HÏÈ	]ÉÜ]Y]YYØ]	×HÏÈ[YJ
NÂˆ	]™[[YOWÜ\ÙMÜØÛY[Ý[YJ	˜]Õ[YJNÂˆYŠY]ÙÙ^\ÝÊ	Ò	Ë	Ý[[Y]žQ^\žIÊI‰š[—Ø\œ˜^J	]™[ÉÛÛ›[™IË	ÛÙ™›[™IË	ÙÜ×ÛÛ‰Ë	ÙÜ×ÛÙ™‰Ë	Ú[\›™]ÛÙ™‰Ë	Ú[\›™]ÛÛ‰Ë	ÚX\™X]	Ë	ÜÙ\ÜÚ[Û—ÜÝ\	Ë	ÜÙ\ÜÚ[Û—Ù[™	Ë	Ø\Ù›Ü™YÜ›Ý[™	Ë	Ø\Ø˜XÚÙÜ›Ý[™	×KYJJ^Âˆ	ÛXÞORŽ[[Y]žQ^\žJ	ËØ\KØXÝ]š]KÝ[[Y]žIËÉØÛY[Ý]ZY	ÏO‰]ZY	ÚÚ[™	ÏO‰]™[	Ø]	ÏO‰˜]Õ[YWJNÂˆYŠ	ÛXÞVÉÚ[˜[Y	×_	ÛXÞVÉÜ™\ÜÛœÙI×HOO[[
\™]\›ˆÉÛÚÉÏOYK	ÚÚ[™	ÏO‰ØXÝ]š]IË	Ù^\™Y	ÏOYWNÂˆ	]™[[YOIÛXÞVÉØ›ÙI×VÉØ]	×NÂˆBˆŽŽœ[Š’S”ÑT•S•ÈXÝ]š]WÛÙÜÊ\Ù\—ÚY]™[Y]KÜ™X]YØ]
HSQTÊËËËÊH‹ÉVÉÚY	×K	]™[œÛÛ—Ù[˜ÛÙJÉÛÙ™›[™IÏOYK	ØÛY[Ý]ZY	ÏO‰]ZY	Ü^[ØY	ÏO‰—K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	]™[[YWJNÂˆ™]\›ˆÉÛÚÉÏOYK	ÚÚ[™	ÏO‰ØXÝ]š]I×NÂŸB‚™[˜Ý[ÛˆÜ\ÙMÜÛÙ™›[™WÛÙ™šXÚX[Ýš\Ú]
	‹	K	]ZY	]
^ÂˆYˆ
[\J	–ÉÛÙ™šXÚX[ÚY	×JJH›ÝÈ™]È^Ù\[ÛŠ	ö)öa¶*¶+¶)ö*6av,ö)¶b6a6)öa6,¶)öavã6)ö,ö*‰ÊNÂˆYˆ
[\Jš[J	–ÉÛ›ÝI×HÏÈ	ÉÊJJH›ÝÈ™]È^Ù\[ÛŠ	ö+ö,v+6*¶b6-¶ã6+v)ö*ˆ6)öa6,¶)öavã6)ö,ö*‰ÊNÂˆYˆ
ŽŽ›Û™J”ÑSPÕY”“ÓHÙ™šXÚX[Ýš\Ú]ÈÒT‘H™XÛÜ™YØžOOÈS‘›ÝOOÈS‘Ü™X]YØ]OÈSRUH‹ÉVÉÚY	×K	–ÉÛ›ÝI×HÏÈ	ÉËØ\ØÛY[Ý[YJ	‹	]ÉÜ]Y]YYØ]	×HÏÈ[
WJJH™]\›ˆÉÛÚÉÏOYK	Ù\XØ]IÏOYK	ÚÚ[™	ÏO‰ÛÙ™šXÚX[Ýš\Ú]	×NÂˆÉ]	™×HH˜[YÙ[Ê	–ÉÛ]	×HÏÈ[	–ÉÛ™É×HÏÈ[
NÂˆ	[™RYÈH\Ù\—Û[™WÚYÊ	JNÂˆ	™\T›ÝÈHŽŽ›Û™J”ÑSPÕ˜[YH”“ÓH\ÜÙ][™ÜÈÒT‘HÙ^XIÛÙ™šXÚX[Ýš\Ú]Ü™\]Z\™WÜÝ][Û‰ÈŠNÂˆ	™\]Z\™TÝ][ÛˆH	™\T›ÝÈÈ
›ÛÛ
ZœÛÛ—ÙXÛÙJ	™\T›ÝÖÉÝ˜[YI×KYJHˆYNÂˆ	ÝH[ÂˆYˆ
	™\]Z\™TÝ][ÛŠHÂˆYˆ
	]OOH[
H›ÝÈ™]È^Ù\[ÛŠ	öavb6`¶.vã6*ˆ6avªv)öa¶ã6*ö*6*ˆ6(¶`va6)öã6aˆ6b6+6b6+È6a¶+ö)ö,v+ÉÊNÂˆ	ÝHÝ][Û—Ø]ÜÚ[
	]	™Ë	[™RYÊNÂˆYˆ
IÝ
H›ÝÈ™]È^Ù\[ÛŠ	ö*ö*6*ˆ6(¶`va6)öã6aˆ6+v-¶b6,H6av,ö)¶b6a6+¶)ö,v+6)ö,ˆ6av+v+öb6+öaÈ6av+6)ö,ˆ6)ö,ö*‰ÊNÂˆBˆ	ÝÈH	–ÉÜÝ×Ù]I×HÏÈ[Âˆ	]™[]HØ\ØÛY[Ý[YJ	‹	]ÉÜ]Y]YYØ]	×HÏÈ[
NÂˆ	]HY[\J	ÝÊHÈYYXNŽœØ]™P˜\ÙM
	ÝË	Ýš\Ú]ÉËLŽÌ
Hˆ[ÂˆYˆ
Y[\J	ÝÊH	‰ˆI]
H›ÝÈ™]È[[YQ^Ù\[ÛŠ	ö,6+¶ã6,vaÈ6*¶-vb6ã6,H6+v-¶b6,H6(¶`va6)öã6aˆ6a¶)öavb6`v`ˆ6*6b6+ÉËLÊNÂˆžHÂˆ	YHŽŽš[œÙ\
’S”ÑT•S•ÈÙ™šXÚX[Ýš\Ú]ÊÙ™šXÚX[ÚY™XÛÜ™YØžK[™WÚY›ÝK]™ËÝ×Ü]Ü™X]YØ]
HSQTÊËËËËËËËÊH‹Ê[
I–ÉÛÙ™šXÚX[ÚY	×K	VÉÚY	×K	–ÉÛ[™WÚY	×HÏÈ
	ÝÉÛ[™WÚY	×HÏÈ[
K	–ÉÛ›ÝI×HÏÈ[	]	™Ë	]	]™[]JNÂˆHØ]Ú
›ÝØX›H	JHÂˆ›ÝÈ	NÂˆBˆ™]\›ˆÉÛÚÉÏOYK	ÚÚ[™	ÏO‰ÛÙ™šXÚX[Ýš\Ú]	Ë	ÚY	ÏO‰Y	ØÜ™X]YØ]	ÏO‰]™[]NÂŸB™[˜Ý[ÛˆÜ\ÙMÜÛÙ™›[™WÝÙ[˜\™WÙÜ˜[
	‹	K	]ZY	]
^ÂˆÙ[œÝ\™WÝÙ[˜\™WÝX›\Ê
NÂˆYˆ
WØØ[—ÝÙ[˜\™J	JJH›ÝÈ™]È^Ù\[ÛŠ	ö+ö,ö*¶,v,öã6*ö*6*ˆ6,v`v)öaöã6)ö*ˆ6a¶+ö)ö,vã6+ÉÊNÂˆ	][RYJ[
J	–ÉÚ][WÚY	×OÏÌ
NÈ	šY]š[J
Ýš[™ÊJ	–ÉÙš]™\—Û˜][Û˜[ÚY	×OÏÉÉÊJNÂˆYˆ
I][RY	šYOOIÉÊH›ÝÈ™]È^Ù\[ÛŠ	ö)ö-öa6)ö.v)ö*ˆ6,v`v)öaöã6)ö*ˆ6a¶)ö`¶-H6)ö,ö*‰ÊNÂˆ	QŽŽ›Û™J”ÑSPÕš\œÝÛ˜[YK\ÝÛ˜[YK[Øš[H”“ÓHš]™\œÈÒT‘H˜][Û˜[ÚYOÈ‹ÉšYJNÂˆYˆ
IŠH›ÝÈ™]È^Ù\[ÛŠ	ö,v)öa¶a¶+öaÈ6,v`v)öaöã6)ö*ˆ6ã6)ö`v*ˆ6a¶-6+ÉÊNÂˆ	]™[]WØ\ØÛY[Ý[YJ	‹	]ÉÜ]Y]YYØ]	×OÏÛ[
NÂˆ	™]OWØ\Û›Ü›X[^™WÚ™]J	–ÉÙÜ˜[YÚ™]I×OÏÛ[	]™[]
NÂˆ	˜[YO]š[J
	–ÉÙš\œÝÛ˜[YI×OÏÉÉÊK‰È	ËŠ	–ÉÛ\ÝÛ˜[YI×OÏÉÉÊJNÂˆ	YQŽŽš[œÙ\
’S”ÑT•S•ÈÙ[˜\™WÙÜ˜[Ê][WÚYXÙWÚYš]™\—Û˜][Û˜[ÚYš]™\—Û˜[YKš]™\—Û[Øš[KÛÝ[›ÝKÜ˜[YØžKÜ˜[YÚ™]KÜ™X]YØ]
HSQTÊËËËËËËËËËÊH‹É][RYY[\J	–ÉÜXÙWÚY	×JOÊ[
I–ÉÜXÙWÚY	×N›[	šY	˜[YK	–ÉÛ[Øš[I×OÏÛ[X^
K
[
J	–ÉØÛÝ[	×OÏÌJJKš[J	–ÉÛ›ÝI×OÏÉÉÊOÎ›[	VÉÚY	×K	™]K	]™[]JNÂˆ™]\›ˆÉÛÚÉÏOYK	ÚÚ[™	ÏO‰ÝÙ[˜\™WÙÜ˜[	Ë	ÚY	ÏO‰Y	ØÜ™X]YØ]	ÏO‰]™[]	ÙÜ˜[YÚ™]IÏO‰™]WNÂŸB™[˜Ý[ÛˆÜ\ÙMÜÛÙ™›[™WØÝ[\˜[ØXÝ]š]J	‹	K	]ZY	]
^ÂˆÙ[œÝ\™WØÝ[\˜[ÝX›\Ê
NÂˆYˆ
WØØ[—ØÝ[\˜[
	JJH›ÝÈ™]È^Ù\[ÛŠ	ö+ö,ö*¶,v,öã6*ö*6*ˆ6`v.v)öa6ã6*ˆ6`v,vaöa¶«öã6a¶+ö)ö,vã6+ÉÊNÂˆ	\RYJ[
J	–ÉÝ\WÚY	×OÏÌ
NÈ	šY]š[J
Ýš[™ÊJ	–ÉÙš]™\—Û˜][Û˜[ÚY	×OÏÉÉÊJNÂˆYˆ
I\RY	šYOOIÉÊH›ÝÈ™]È^Ù\[ÛŠ	ö)ö-öa6)ö.v)ö*ˆ6`v.v)öa6ã6*ˆ6`v,vaöa¶«öã6a¶)ö`¶-H6)ö,ö*‰ÊNÂˆ	QŽŽ›Û™J”ÑSPÕš\œÝÛ˜[YK\ÝÛ˜[YK[Øš[H”“ÓHš]™\œÈÒT‘H˜][Û˜[ÚYOÈ‹ÉšYJNÂˆYˆ
IŠH›ÝÈ™]È^Ù\[ÛŠ	ö,v)öa¶a¶+öaÈ6`v.v)öa6ã6*ˆ6`v,vaöa¶«öã6ã6)ö`v*ˆ6a¶-6+ÉÊNÂˆ	]™[]WØ\ØÛY[Ý[YJ	‹	]ÉÜ]Y]YYØ]	×OÏÛ[
NÂˆ	™]OWØ\Û›Ü›X[^™WÚ™]J	–ÉØXÝ]š]WÚ™]I×OÏÛ[	]™[]
NÂˆ	˜[YO]š[J
	–ÉÙš\œÝÛ˜[YI×OÏÉÉÊK‰È	ËŠ	–ÉÛ\ÝÛ˜[YI×OÏÉÉÊJNÂˆ	YQŽŽš[œÙ\
’S”ÑT•S•ÈÝ[\˜[ØXÝ]š]Y\Ê\WÚYXÙWÚYš]™\—Û˜][Û˜[ÚYš]™\—Û˜[YKš]™\—Û[Øš[KXÝ]š]WÚ™]KØØ][Û‹Ý\œË›ÝK™XÛÜ™YØžKÜ™X]YØ]
HSQTÊËËËËËËËËËËÊH‹É\RYY[\J	–ÉÜXÙWÚY	×JOÊ[
I–ÉÜXÙWÚY	×N›[	šY	˜[YK	–ÉÛ[Øš[I×OÏÛ[	™]Kš[J	–ÉÛØØ][Û‰×OÏÉÉÊOÎ›[
	–ÉÚÝ\œÉ×OÏÛ[
Kš[J	–ÉÛ›ÝI×OÏÉÉÊOÎ›[	VÉÚY	×K	]™[]JNÂˆ™]\›ˆÉÛÚÉÏOYK	ÚÚ[™	ÏO‰ØÝ[\˜[ØXÝ]š]IË	ÚY	ÏO‰Y	ØÜ™X]YØ]	ÏO‰]™[]	ØXÝ]š]WÚ™]IÏO‰™]WNÂŸB™[˜Ý[ÛˆÜ\ÙMÜÛÙ™›[™WÜ™\Ü
	‹	K	]ZY	]
^ÂˆÙ[œÝ\™WÜ™\Ü×Ú[™^

NÂˆYˆ
[\J	–ÉÜÝXš™XÝ	×JH[\J	–ÉØ›ÙI×JJH›ÝÈ™]È^Ù\[ÛŠ	ö«ö,¶)ö,v-6(¶`va6)öã6aˆ6a¶)ö`¶-H6)ö,ö*‰ÊNÂˆ	]™[]WØ\ØÛY[Ý[YJ	‹	]ÉÜ]Y]YYØ]	×OÏÛ[
NÂˆ	š[Üš]OZ[—Ø\œ˜^J
	–ÉÜš[Üš]I×OÏÉÛ›Ü›X[	ÊKÉÛ›Ü›X[	Ë	Ú[\Ü[	Ë	Ý\™Ù[	×KYJOÉ–ÉÜš[Üš]I×N‰Û›Ü›X[	ÎÂˆ	]][[ÈYˆ
Y[\J	–ÉØ]XÚY[Ù]I×JJH	]]SYYXNŽœØ]™P˜\ÙM
	–ÉØ]XÚY[Ù]I×K	Ü™\ÜÉËLŽÌ
NÂˆžHÈ	YQŽŽš[œÙ\
’S”ÑT•S•È™\ÜÊÙ[™\—ÚYÝXš™XÝ›ÙKš[Üš]K]XÚY[Û˜[YK]XÚY[Ü]Ü™X]YØ]
HSQTÊËËËËËËÊH‹ÉVÉÚY	×K	–ÉÜÝXš™XÝ	×K	–ÉØ›ÙI×K	š[Üš]K	–ÉØ]XÚY[Û˜[YI×OÏÛ[	]]	]™[]JNÈBˆØ]Ú
›ÝØX›H	JHÈ	YQŽŽš[œÙ\
’S”ÑT•S•È™\ÜÊÙ[™\—ÚYÝXš™XÝ›ÙKÜ™X]YØ]
HSQTÊËËËÊH‹ÉVÉÚY	×K	–ÉÜÝXš™XÝ	×K	–ÉØ›ÙI×K	]™[]JNÈBˆÜØ]™WÜ™\ÜØ]XÚY[Ê	Y	–ÉØ]XÚY[É×OÏÖ×JNÂˆÜ™\ÜØ]Y]
	Y	VÉÚY	×K	ØÜ™X]WÛÙ™›[™IË[ÉÜš[Üš]IÏO‰š[Üš]K	ØÛY[Ý]ZY	ÏO‰]ZYJNÂˆ™]\›ˆÉÛÚÉÏOYK	ÚÚ[™	ÏO‰Ü™\Ü	Ë	ÚY	ÏO‰Y	ØÜ™X]YØ]	ÏO‰]™[]NÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛÙ™›[™K\Þ[˜Ë[ÙÜÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜÙ[œÝ\™J
NÂˆ	Ý]\ÈHš[J
Ýš[™ÊJ	ÉÜÝ]\É×HÏÈ	ÉÊJNÂˆ	Ú\™OIÌOLIÎÈ	\™ÜÏV×NÂˆYˆ
	Ý]\ÈOOH	ÉÊHÈ	Ú\™KIÈS‘ÜÛœÝ]\ÏOÉÎÈ	\™ÜÖ×OIÝ]\ÎÈBˆ™]\›ˆŽŽ˜[
”ÑSPÕÜÛŠ‹ÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YH”“ÓHÙ™›[™WÜÞ[˜×ÛÙÜÈÜÛQ•“ÒSˆ\Ù\œÈHÓˆKšY[ÜÛ\Ù\—ÚYÒT‘H	Ú\™HÔ‘Tˆ–HÜÛšYTÐÈSRUL‹	\™ÜÊNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\ÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^Âˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏO	ØÛÛ\]Y	ÏO–Âˆ	ÛÙ™›[™WÜÞ[˜×Ü›ØÙ\ÜÚ[™ÉË	ÛÙ™›[™WØÚXÚÚ[—ØÚXÚÛÝ]Ü›ØÙ\ÜÚ[™ÉË	ÛÙ™›[™WÛØØ][Û—Ü›ØÙ\ÜÚ[™ÉË	ÛÙ™›[™WÜÞ[˜×ØYZ[—ÛÙÜÉË	Û[Øš[WÜÞ[˜×ØÛY[Ùš^	Ë	Ý™\œÚ[Û—ÌWÌÍÉË	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆK	Ü™[XZ[š[™ÉÏO–Âˆ	Ü›ÙXÝ[Û—Ø[™WÝÚ]Ý]Øœ›ÝÜÙ\—Ø˜X™[	Ë	Ù[Ù]šXÙWÙšY[Ý\Ý	Ë	Ø]]ÛX]YØ\WÝ\ÝÜÝZ]IË	ØY˜[˜ÙYÛÙ™›[™WØÛÛ™›XÝÜ™\ÛÛ][Û—ÝZIÂˆWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]Ü	Ë[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏO	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰×NÈKYJNÂ‚‚‹ÊˆOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOBˆ
ˆ\ÙHËH8 %Ù™›[™HÛÛ™›XÝ™\ÛÛ][Ûˆ[™Ü\˜][Û˜[PBˆ
ˆ™\œÚ[ÛŽˆÚ]HMˆÈ\KŒŽˆ
ˆOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÜ\ÙMÜWÙ[œÝ\™J
^ÂˆYˆ
[˜Ý[Û—Ù^\ÝÊ	×Ü\ÙMÜÙ[œÝ\™IÊJHÜ\ÙMÜÙ[œÝ\™J
NÂˆ›Ü™XXÚ
ÂˆÉÛÙ™›[™WÜÞ[˜×ÛÙÜÉË	Ü™\ÛÛ™YØžIË	Ð’QÒS••S	×KˆÉÛÙ™›[™WÜÞ[˜×ÛÙÜÉË	Ü™\ÛÛ™YØ]	Ë	ÑUUSQH•S	×KˆÉÛÙ™›[™WÜÞ[˜×ÛÙÜÉË	Ü™\ÛÛ][Û—Û›ÝIË	ÕV•S	×KˆÉÛÙ™›[™WÜÞ[˜×ÛÙÜÉË	ØÛÛ™›XÝÜ™X\ÛÛ‰Ë	ÕV•S	×BˆH\È	ÊHÂˆžHÈYˆ
ŽŽ›Û™J”ÒÕÈP“TÈRÑHÈ‹ÉÖÌWJH	‰ˆQŽŽ›Û™J”ÒÕÈÓÓSS”È”“ÓHÉÖÌ_HÒT‘HšY[OÈ‹ÉÖÌWWJJHŽŽœ[ŠSTˆP“HÉÖÌ_HQÓÓSSˆÉÖÌW_HÉÖÌ—_HŠNÈHØ]Ú
›ÝØX›H	JHßBˆBˆžHÈŽŽœ[ŠÔ‘PUHS‘VYÛÙ™›[™WÜ™\ÛÛ™YÓˆÙ™›[™WÜÞ[˜×ÛÙÜÊ™\ÛÛ™YØ]™\ÛÛ™YØžJHŠNÈHØ]Ú
›ÝØX›H	JHßBˆžHÈŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈÙ™›[™WÜÞ[˜×Ø]Y]
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆÙ™›[™WÜÞ[˜×ÚY’QÒS•“Õ•SˆXÝÜ—ÚY’QÒS••SˆXÝ[ÛˆTÒTŠ
H“Õ•Sˆ›ÝHV•Sˆ™Y›Ü™WÜÝ]\ÈTÒTŠÌ
H•SˆY\—ÜÝ]\ÈTÒTŠÌ
H•SˆY]H”ÓÓˆ•SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆS‘VYÛÜØWÜÞ[˜ÊÙ™›[™WÜÞ[˜×ÚYÜ™X]YØ]
KˆS‘VYÛÜØWØXÝÜŠXÝÜ—ÚYÜ™X]YØ]
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÈHØ]Ú
›ÝØX›H	JHßBˆYˆ
[˜Ý[Û—Ù^\ÝÊ	×Ü\ÙM—ÜÙ]	ÊJHÈÜ\ÙM—ÜÙ]
	ÜÚ]WÝ™\œÚ[Û‰ËÒUWÕ‘T”ÒSÓŠNÈÜ\ÙM—ÜÙ]
	Ø\Ý™\œÚ[Û‰ËTÕ‘T”ÒSÓŠNÈÜ\ÙM—ÜÙ]
	Ù—Ý\Ü˜YWÝ™\œÚ[Û‰Ë	Ü\ÙMË\\KLKŒŽ	ÊNÈBŸB™[˜Ý[ÛˆÜ\ÙMÜWØ]Y]
	Y	XÝÜ‹	XÝ[Û‹	›ÝK	™Y›Ü™K	Y\‹	Y]OV×J^ÂˆžHÈŽŽœ[Š’S”ÑT•S•ÈÙ™›[™WÜÞ[˜×Ø]Y]
Ù™›[™WÜÞ[˜×ÚYXÝÜ—ÚYXÝ[Û‹›ÝK™Y›Ü™WÜÝ]\ËY\—ÜÝ]\ËY]JHSQTÊËËËËËËÊH‹ÉY	XÝÜ‹	XÝ[Û‹	›ÝK	™Y›Ü™K	Y\‹œÛÛ—Ù[˜ÛÙJ	Y]K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÈHØ]Ú
›ÝØX›H	JHßBŸB™[˜Ý[ÛˆÜ\ÙMÜWÜ›ÝÊ	Y
^ÂˆÜ\ÙMÜWÙ[œÝ\™J
NÂˆ	›ÝÈHŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHÙ™›[™WÜÞ[˜×ÛÙÜÈÒT‘HYOÈ‹Ê[
IYJNÂˆYˆ
I›ÝÊHŽ™\œ›ÜŠ	ö,vªvb6,v+È6aöav«ö)öax #6,ö)ö,¶ã6(¶`va6)öã6aˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆ™]\›ˆ	›ÝÎÂŸB™[˜Ý[ÛˆÜ\ÙMÜWÙXÛÙWÜ^[ØY
	›ÝÊ^Âˆ	^[ØYH	›ÝÖÉÜ^[ØY	×HÏÈ[ÂˆYˆ
\×ÜÝš[™Ê	^[ØY
JH	^[ØYHœÛÛ—ÙXÛÙJ	^[ØYYJNÂˆ™]\›ˆ\×Ø\œ˜^J	^[ØY
HÈ	^[ØYˆ×NÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛÙ™›[™K\Þ[˜ËXÛÛ™›XÝÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜWÙ[œÝ\™J
NÂˆ	Ý]\ÈHš[J
Ýš[™ÊJ	ÉÜÝ]\É×HÏÈ	ÉÊJNÂˆ	Ú\™HH›ÜÛœÝ]\ÈSˆ
	Ù˜Z[Y	Ë	ØÛÛ™›XÝ	Ë	Ü™XÙZ]™Y	ÊHŽÈ	\™ÜÏV×NÂˆYˆ
	Ý]\ÈOOH	ÉÊHÈ	Ú\™HH	ÛÜÛœÝ]\ÏOÉÎÈ	\™ÜÖ×OIÝ]\ÎÈBˆ	\Ù\’YJ[
J	ÉÝ\Ù\—ÚY	×OÏÌ
NÈYŠ	\Ù\’YŒ
^ÉÚ\™KIÈS‘ÜÛ\Ù\—ÚYOÉÎÉ\™ÜÖ×OI\Ù\’YßBˆ	›ÝÜÈHŽŽ˜[
”ÑSPÕÜÛŠ‹ÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YK‹]H›ÛWÝ]Bˆ”“ÓHÙ™›[™WÜÞ[˜×ÛÙÜÈÜÛˆQ•“ÒSˆ\Ù\œÈHÓˆKšY[ÜÛ\Ù\—ÚYˆQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYˆÒT‘H	Ú\™HÔ‘Tˆ–HÜÛšYTÐÈSRUL‹	\™ÜÊNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	‰Š^ÂˆYˆ
[\J	–ÉØÛÛ™›XÝÜ™X\ÛÛ‰×JJH	–ÉØÛÛ™›XÝÜ™X\ÛÛ‰×HH	–ÉÙ\œ›Ü‰×HÎˆ
	–ÉÜÝ]\É×OOOIÜ™XÙZ]™Y	ÏÉö+ö,H6-v`H6*6,v,v,öã6ã6)È6o¶,v+ö)ö,¶-6a¶-6+öaÉÎ‰öa¶ã6)ö,¶ava¶+È6*6,v,v,öã	ÊNÂˆ	–ÉØ]Y]	×HHŽŽ˜[
”ÑSPÕKŠ‹ÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJHXÝÜ—Û˜[YH”“ÓHÙ™›[™WÜÞ[˜×Ø]Y]HQ•“ÒSˆ\Ù\œÈHÓˆKšYXK˜XÝÜ—ÚYÒT‘HK›Ù™›[™WÜÞ[˜×ÚYOÈÔ‘Tˆ–HKšYTÐÈSRUŒ‹É–ÉÚY	×WJNÂˆBˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜË	ØÛÝ[	ÏO˜ÛÝ[
	›ÝÜÊK	ÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ—NÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ÛÙ™›[™K\Þ[˜ËXÛÛ™›XÝËÞÚYKÜ™]žIË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜWÙ[œÝ\™J
NÈ	›ÝÏWÜ\ÙMÜWÜ›ÝÊ	ÉÚY	×JNÈ	™Y›Ü™OI›ÝÖÉÜÝ]\É×NÂˆ	^[ØYWÜ\ÙMÜWÙXÛÙWÜ^[ØY
	›ÝÊNÂˆ	\™Ù]\Ù\ˆHŽŽ›Û™J”ÑSPÕ
ˆ”“ÓH\Ù\œÈÒT‘HYOÈ‹Ê[
I›ÝÖÉÝ\Ù\—ÚY	×WJNÂˆYˆ
I\™Ù]\Ù\ŠHŽ™\œ›ÜŠ	öªv)ö,v*6,H6,vªvb6,v+È6(¶`va6)öã6aˆ6o¶ã6+ö)È6a¶-6+ÉË
NÂˆžHÂˆYˆ
Y[˜Ý[Û—Ù^\ÝÊ	×Ü\ÙMÜÜ›ØÙ\Ü×ÛÙ™›[™WÚ][IÊJH›ÝÈ™]È^Ù\[ÛŠ	öo¶,v+ö)ö,¶-6«ö,H6(¶`va6)öã6aˆ6`v.v)öa6a¶ã6,ö*‰ÊNÂˆ	™\ÈHÜ\ÙMÜÜ›ØÙ\Ü×ÛÙ™›[™WÚ][J	^[ØY	\™Ù]\Ù\‹
Ýš[™ÊI›ÝÖÉØÛY[Ý]ZY	×JNÂˆŽŽœ[Š•TUHÙ™›[™WÜÞ[˜×ÛÙÜÈÑUÝ]\ÏIÜ›ØÙ\ÜÙY	Ë\œ›ÜS•SÛÛ™›XÝÜ™X\ÛÛS•SÙ\™\—Ü™\Ý[OË›ØÙ\ÜÙYØ]S“ÕÊ
K™\ÛÛ™YØžOOË™\ÛÛ™YØ]S“ÕÊ
K™\ÛÛ][Û—Û›ÝOOÈÒT‘HYOÈ‹ÚœÛÛ—Ù[˜ÛÙJ	™\Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	VÉÚY	×OÏÛ[ÝXœÝŠ
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉöo¶,v+ö)ö,¶-6av+6+ö+È6+ö,ö*¶ã	ÊKL
K	›ÝÖÉÚY	×WJNÂˆÜ\ÙMÜWØ]Y]
	›ÝÖÉÚY	×K	VÉÚY	×OÏÛ[	Ü™]žIË	–ÉÛ›ÝI×OÏÉÉË	™Y›Ü™K	Ü›ØÙ\ÜÙY	ËÉÜ™\Ý[	ÏO‰™\×JNÂˆ™]\›ˆÉÛÚÉÏOYK	Ü™\Ý[	ÏO‰™\×NÂˆHØ]Ú
›ÝØX›H	JHÂˆŽŽœ[Š•TUHÙ™›[™WÜÞ[˜×ÛÙÜÈÑUÝ]\ÏIÙ˜Z[Y	Ë\œ›ÜOËÛÛ™›XÝÜ™X\ÛÛOÈÒT‘HYOÈ‹ÉKO™Ù]Y\ÜØYÙJ
K	KO™Ù]Y\ÜØYÙJ
K	›ÝÖÉÚY	×WJNÂˆÜ\ÙMÜWØ]Y]
	›ÝÖÉÚY	×K	VÉÚY	×OÏÛ[	Ü™]žWÙ˜Z[Y	Ë	–ÉÛ›ÝI×OÏÉÉË	™Y›Ü™K	Ù˜Z[Y	ËÉÙ\œ›Ü‰ÏO‰KO™Ù]Y\ÜØYÙJ
WJNÂˆŽ™\œ›ÜŠ	KO™Ù]Y\ÜØYÙJ
K
NÂˆBŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ÛÙ™›[™K\Þ[˜ËXÛÛ™›XÝËÞÚYKÚYÛ›Ü™IË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜWÙ[œÝ\™J
NÈ	›ÝÏWÜ\ÙMÜWÜ›ÝÊ	ÉÚY	×JNÈ	™Y›Ü™OI›ÝÖÉÜÝ]\É×NÂˆ	›ÝO\ÝXœÝŠ
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉöa¶)ö+öã6+öaÈ6«ö,v`v*¶aÈ6-6+ÉÊKL
NÂˆŽŽœ[Š•TUHÙ™›[™WÜÞ[˜×ÛÙÜÈÑUÝ]\ÏIÚYÛ›Ü™Y	Ë™\ÛÛ™YØžOOË™\ÛÛ™YØ]S“ÕÊ
K™\ÛÛ][Û—Û›ÝOOÈÒT‘HYOÈ‹ÉVÉÚY	×OÏÛ[	›ÝK	›ÝÖÉÚY	×WJNÂˆÜ\ÙMÜWØ]Y]
	›ÝÖÉÚY	×K	VÉÚY	×OÏÛ[	ÚYÛ›Ü™IË	›ÝK	™Y›Ü™K	ÚYÛ›Ü™Y	ÊNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ÛÙ™›[™K\Þ[˜ËXÛÛ™›XÝËÞÚYKÛX\šËXÛÛ™›XÝ	Ë[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜWÙ[œÝ\™J
NÈ	›ÝÏWÜ\ÙMÜWÜ›ÝÊ	ÉÚY	×JNÈ	™Y›Ü™OI›ÝÖÉÜÝ]\É×NÂˆ	™X\ÛÛ\ÝXœÝŠ
Ýš[™ÊJ	–ÉÜ™X\ÛÛ‰×OÏÉöa¶ã6)ö,¶ava¶+È6*6,v,v,öã6av+öã6,vã6*¶ã	ÊKŒ
NÂˆŽŽœ[Š•TUHÙ™›[™WÜÞ[˜×ÛÙÜÈÑUÝ]\ÏIØÛÛ™›XÝ	ËÛÛ™›XÝÜ™X\ÛÛOÈÒT‘HYOÈ‹É™X\ÛÛ‹	›ÝÖÉÚY	×WJNÂˆÜ\ÙMÜWØ]Y]
	›ÝÖÉÚY	×K	VÉÚY	×OÏÛ[	ÛX\š×ØÛÛ™›XÝ	Ë	™X\ÛÛ‹	™Y›Ü™K	ØÛÛ™›XÝ	ÊNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛÙ™›[™K\Þ[˜ËXÛÛ™›XÝËÞÚYKØ]Y]	Ë[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜWÙ[œÝ\™J
NÈÜ\ÙMÜWÜ›ÝÊ	ÉÚY	×JNÂˆ™]\›ˆŽŽ˜[
”ÑSPÕKŠ‹ÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJHXÝÜ—Û˜[YH”“ÓHÙ™›[™WÜÞ[˜×Ø]Y]HQ•“ÒSˆ\Ù\œÈHÓˆKšYXK˜XÝÜ—ÚYÒT‘HK›Ù™›[™WÜÞ[˜×ÚYOÈÔ‘Tˆ–HKšYTÐÈ‹Ê[
IÉÚY	×WJNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\KÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜWÙ[œÝ\™J
NÂˆ	ÛÝ[ÈHŽŽ˜[
”ÑSPÕÝ]\ËÓÕS•

ŠHÛÝ[”“ÓHÙ™›[™WÜÞ[˜×ÛÙÜÈÔ“ÕT–HÝ]\ÈŠNÂˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOK	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰Ë	ØÛÛ\]Y	ÏO–Âˆ	ÛÙ™›[™WØÛÛ™›XÝÛ\Ý	Ë	ÛX[X[Ü™]žWÙ˜Z[YÛÙ™›[™WÚ][\ÉË	ÚYÛ›Ü™WÚ[˜[YÛÙ™›[™WÚ][\ÉË	ÛÙ™›[™WÜÞ[˜×Ø]Y]Ý˜Z[	Ë	Ý™\œÚ[Û—ÌWÌÎ	Ë	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆK	Ü™[XZ[š[™ÉÏO–Âˆ	Ü›ÙXÝ[Û—Ø[™WÝÚ]Ý]Øœ›ÝÜÙ\—Ø˜X™[	Ë	Ù[Ù]šXÙWÙšY[Ý\Ý	Ë	Ø]]ÛX]YØ\WÝ\ÝÜÝZ]IË	ÛØYÝ\ÝÛÛ—Ùš[˜[ÜÙ\™\‰ÂˆK	ØÛÝ[ÉÏO‰ÛÝ[×NÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜIË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOK	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰×NÈKYJNÂ‚‚‹ËÈ\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][ÛˆÚ]Ý]X[X[[™HÙ[XÝ[Û‚œ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]Ü‰Ë[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏO‹	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰×NÈKYJNÂ‚‹ËÈ\ÙHËÈH™[XZ[š[™ÈÚYØÚY[[™È[™]]Ë\ÚY\™[š[™Â™[˜Ý[ÛˆÜ\ÙMÜ×Ù[œÝ\™J
^ÂˆÙ[œÝ\™WÜ›ÛWÝÛÜš×Ü[\Ê
NÂˆžHÈYˆ
[˜Ý[Û—Ù^\ÝÊ	×Ü\ÙM—ÜÙ]	ÊJHÈÜ\ÙM—ÜÙ]
	ÜÚ]WÝ™\œÚ[Û‰ËÒUWÕ‘T”ÒSÓŠNÈÜ\ÙM—ÜÙ]
	Ø\Ý™\œÚ[Û‰ËTÕ‘T”ÒSÓŠNÈÜ\ÙM—ÜÙ]
	Ù—Ý\Ü˜YWÝ™\œÚ[Û‰Ë	Ü\ÙMË\\ËLKŒŒL	ÊNÈHHØ]Ú
›ÝØX›H	JHßBŸB™[˜Ý[ÛˆÜ\ÙMÜ×ØÛX[—Ý[YJ	Š^È	]š[J
Ýš[™ÊIŠNÈ™]\›ˆ™Y×ÛX]Ú
	Ë×—ÌKŸN—ÌŸKÉË	ŠHÈÝXœÝŠ	‹JK‰ÎŒ	Èˆ[ÈB™[˜Ý[ÛˆÜ\ÙMÜ×Ú[ÛÜ—Û[
	Š^È™]\›ˆ
	ˆOOH	ÉÈ	ˆOOH[
HÈ[ˆX^

[
IŠNÈB™[˜Ý[ÛˆÜ\ÙMÜ×Ø›ÛÛÛÜ—Û[
	Š^È™]\›ˆ
	ˆOOH	ÉÈ	ˆOOH[
HÈ[ˆ
Y[\J	ŠHÈHˆ
NÈB™[˜Ý[ÛˆÜ\ÙMÜ×Ý\Ù\—Ü[WÜ^[ØY
	Š^Âˆ	ÛÛÈHÂˆ	Ý]IÏOš\ÜÙ]
	–ÉÝ]I×JOÜÝXœÝŠ
Ýš[™ÊI–ÉÝ]I×KMŒ
N›[ˆ	Ù]WÛZ[]\ÉÏO—Ü\ÙMÜ×Ú[ÛÜ—Û[
	–ÉÙ]WÛZ[]\É×OÏÛ[
Kˆ	ÛÝ™\[YWÛ[Z]ÛZ[]\ÉÏO—Ü\ÙMÜ×Ú[ÛÜ—Û[
	–ÉÛÝ™\[YWÛ[Z]ÛZ[]\É×OÏÛ[
Kˆ	ÜÝ\œ\×ØY\—ÛZ[]\ÉÏO—Ü\ÙMÜ×Ú[ÛÜ—Û[
	–ÉÜÝ\œ\×ØY\—ÛZ[]\É×OÏÛ[
Kˆ	ÛšYÚÜÝ\	ÏOš\ÜÙ]
	–ÉÛšYÚÜÝ\	×JO×Ü\ÙMÜ×ØÛX[—Ý[YJ	–ÉÛšYÚÜÝ\	×JN›[ˆ	ÛšYÚÙ[™	ÏOš\ÜÙ]
	–ÉÛšYÚÙ[™	×JO×Ü\ÙMÜ×ØÛX[—Ý[YJ	–ÉÛšYÚÙ[™	×JN›[ˆ	Ø]]×ÜÚYÙ[˜X›Y	ÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	Ø]]×ÜÚYÙ[˜X›Y	Ë	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉØ]]×ÜÚYÙ[˜X›Y	×JN›[ˆ	ØÚXÚÚ[—Ø[žWÝ[YIÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	ØÚXÚÚ[—Ø[žWÝ[YIË	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉØÚXÚÚ[—Ø[žWÝ[YI×JN›[ˆ	Ø[ÝÙYØÚXÚÚ[—Ùœ›ÛIÏOš\ÜÙ]
	–ÉØ[ÝÙYØÚXÚÚ[—Ùœ›ÛI×JO×Ü\ÙMÜ×ØÛX[—Ý[YJ	–ÉØ[ÝÙYØÚXÚÚ[—Ùœ›ÛI×JN›[ˆ	Ø[ÝÙYØÚXÚÚ[—ÝÉÏOš\ÜÙ]
	–ÉØ[ÝÙYØÚXÚÚ[—ÝÉ×JO×Ü\ÙMÜ×ØÛX[—Ý[YJ	–ÉØ[ÝÙYØÚXÚÚ[—ÝÉ×JN›[ˆ	ÝØ\›—Ø™Y›Ü™WÛÝ™\[YWØØ\ÛZ[]\ÉÏO—Ü\ÙMÜ×Ú[ÛÜ—Û[
	–ÉÝØ\›—Ø™Y›Ü™WÛÝ™\[YWØØ\ÛZ[]\É×OÏÛ[
Kˆ	Ü™\]Z\™WØÚXÚÛÝ]ØY\—ØØ\	ÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	Ü™\]Z\™WØÚXÚÛÝ]ØY\—ØØ\	Ë	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉÜ™\]Z\™WØÚXÚÛÝ]ØY\—ØØ\	×JN›[ˆ	ÛšYÚØØ[ÉÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	ÛšYÚØØ[ÉË	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉÛšYÚØØ[É×JN›[ˆ	ÙœšY^WØØ[ÉÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	ÙœšY^WØØ[ÉË	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉÙœšY^WØØ[É×JN›[ˆ	ÚÛY^WØØ[ÉÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	ÚÛY^WØØ[ÉË	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉÚÛY^WØØ[É×JN›[ˆ	Ú[˜ÛYWÙœšY^WÚ[—Ù]IÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	Ú[˜ÛYWÙœšY^WÚ[—Ù]IË	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉÚ[˜ÛYWÙœšY^WÚ[—Ù]I×JN›[ˆ	Ú[˜ÛYWÚÛY^WÚ[—Ù]IÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	Ú[˜ÛYWÚÛY^WÚ[—Ù]IË	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉÚ[˜ÛYWÚÛY^WÚ[—Ù]I×JN›[ˆ	ÛX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\ÉÏO—Ü\ÙMÜ×Ú[ÛÜ—Û[
	–ÉÛX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\É×OÏÛ[
Kˆ	Ø]]×ØÛÜÙWÙ[˜X›Y	ÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	Ø]]×ØÛÜÙWÙ[˜X›Y	Ë	ŠO×Ü\ÙMÜ×Ø›ÛÛÛÜ—Û[
	–ÉØ]]×ØÛÜÙWÙ[˜X›Y	×JN›[ˆ	Ø]]×ØÛÜÙWØY\—ÛZ[]\ÉÏO—Ü\ÙMÜ×Ú[ÛÜ—Û[
	–ÉØ]]×ØÛÜÙWØY\—ÛZ[]\É×OÏÛ[
Kˆ	ØÚXÚÛÝ]ÙÜ˜XÙWÛZ[]\ÉÏO—Ü\ÙMÜ×Ú[ÛÜ—Û[
	–ÉØÚXÚÛÝ]ÙÜ˜XÙWÛZ[]\É×OÏÛ[
Kˆ	Ú\×ØXÝ]™IÏO˜\œ˜^WÚÙ^WÙ^\ÝÊ	Ú\×ØXÝ]™IË	ŠOÊY[\J	–ÉÚ\×ØXÝ]™I×JOÌNŒ
NŒKˆNÂˆ™]\›ˆ	ÛÛÎÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü[KY[™Ú[™KÝ\Ù\‹[Ý™\œšY\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÂˆ	ZYJ[
J	ÑÑUÉÝ\Ù\—ÚY	×OÏÌ
NÈ	\™ÜÏV×NÈ	Ú\™OIÌOLIÎÂˆYŠ	ZYŒ
^ÉÚ\™OIÝKšYOÉÎÉ\™ÜÖ×OIZYßBˆ™]\›ˆŽŽ˜[
”ÑSPÕKšY\Ù\—ÚYÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YK‹]H›ÛWÝ]KËŠ‚ˆ”“ÓH\Ù\œÈHQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYQ•“ÒSˆ\Ù\—ÝÛÜš×Ü[WÛÝ™\œšY\ÈÈÓˆË\Ù\—ÚY]KšYˆÒT‘H	Ú\™HÔ‘Tˆ–HK›\ÝÛ˜[YKK™š\œÝÛ˜[YHSRUL‹	\™ÜÊNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔU	Ë	ËØ\KØYZ[‹Ü[KY[™Ú[™KÝ\Ù\‹[Ý™\œšY\ËÞÝ\Ù\—ÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÈ	ZYJ[
IÉÝ\Ù\—ÚY	×NÈYŠIZY
HŽ™\œ›ÜŠ	öªv)ö,v*6,H6a¶)öav.v*¶*6,H6)ö,ö*‰Ë
NÂˆYŠQŽŽ›Û™J”ÑSPÕY”“ÓH\Ù\œÈÒT‘HYOÈ‹ÉZYJJHŽ™\œ›ÜŠ	öªv)ö,v*6,H6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆ	ÏWÜ\ÙMÜ×Ý\Ù\—Ü[WÜ^[ØY
	ŠNÂˆŽŽœ[Š’S”ÑT•S•È\Ù\—ÝÛÜš×Ü[WÛÝ™\œšY\Ê\Ù\—ÚY]K]WÛZ[]\ËÝ™\[YWÛ[Z]ÛZ[]\ËÝ\œ\×ØY\—ÛZ[]\ËšYÚÜÝ\šYÚÙ[™]]×ÜÚYÙ[˜X›YÚXÚÚ[—Ø[žWÝ[YK[ÝÙYØÚXÚÚ[—Ùœ›ÛK[ÝÙYØÚXÚÚ[—ÝËØ\›—Ø™Y›Ü™WÛÝ™\[YWØØ\ÛZ[]\Ë™\]Z\™WØÚXÚÛÝ]ØY\—ØØ\šYÚØØ[ËœšY^WØØ[ËÛY^WØØ[Ë[˜ÛYWÙœšY^WÚ[—Ù]K[˜ÛYWÚÛY^WÚ[—Ù]KX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\Ë]]×ØÛÜÙWÙ[˜X›Y]]×ØÛÜÙWØY\—ÛZ[]\ËÚXÚÛÝ]ÙÜ˜XÙWÛZ[]\Ë\×ØXÝ]™JBˆSQTÊËËËËËËËËËËËËËËËËËËËËËËËÊBˆÓˆTPÐUHÑVHTUH]OUSQTÊ]JK]WÛZ[]\ÏUSQTÊ]WÛZ[]\ÊKÝ™\[YWÛ[Z]ÛZ[]\ÏUSQTÊÝ™\[YWÛ[Z]ÛZ[]\ÊKÝ\œ\×ØY\—ÛZ[]\ÏUSQTÊÝ\œ\×ØY\—ÛZ[]\ÊKšYÚÜÝ\USQTÊšYÚÜÝ\
KšYÚÙ[™USQTÊšYÚÙ[™
K]]×ÜÚYÙ[˜X›YUSQTÊ]]×ÜÚYÙ[˜X›Y
KÚXÚÚ[—Ø[žWÝ[YOUSQTÊÚXÚÚ[—Ø[žWÝ[YJK[ÝÙYØÚXÚÚ[—Ùœ›ÛOUSQTÊ[ÝÙYØÚXÚÚ[—Ùœ›ÛJK[ÝÙYØÚXÚÚ[—ÝÏUSQTÊ[ÝÙYØÚXÚÚ[—ÝÊKØ\›—Ø™Y›Ü™WÛÝ™\[YWØØ\ÛZ[]\ÏUSQTÊØ\›—Ø™Y›Ü™WÛÝ™\[YWØØ\ÛZ[]\ÊK™\]Z\™WØÚXÚÛÝ]ØY\—ØØ\USQTÊ™\]Z\™WØÚXÚÛÝ]ØY\—ØØ\
KšYÚØØ[ÏUSQTÊšYÚØØ[ÊKœšY^WØØ[ÏUSQTÊœšY^WØØ[ÊKÛY^WØØ[ÏUSQTÊÛY^WØØ[ÊK[˜ÛYWÙœšY^WÚ[—Ù]OUSQTÊ[˜ÛYWÙœšY^WÚ[—Ù]JK[˜ÛYWÚÛY^WÚ[—Ù]OUSQTÊ[˜ÛYWÚÛY^WÚ[—Ù]JKX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\ÏUSQTÊX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\ÊK]]×ØÛÜÙWÙ[˜X›YUSQTÊ]]×ØÛÜÙWÙ[˜X›Y
K]]×ØÛÜÙWØY\—ÛZ[]\ÏUSQTÊ]]×ØÛÜÙWØY\—ÛZ[]\ÊKÚXÚÛÝ]ÙÜ˜XÙWÛZ[]\ÏUSQTÊÚXÚÛÝ]ÙÜ˜XÙWÛZ[]\ÊK\×ØXÝ]™OUSQTÊ\×ØXÝ]™JH‹ˆÉZY	ÖÉÝ]I×K	ÖÉÙ]WÛZ[]\É×K	ÖÉÛÝ™\[YWÛ[Z]ÛZ[]\É×K	ÖÉÜÝ\œ\×ØY\—ÛZ[]\É×K	ÖÉÛšYÚÜÝ\	×K	ÖÉÛšYÚÙ[™	×K	ÖÉØ]]×ÜÚYÙ[˜X›Y	×K	ÖÉØÚXÚÚ[—Ø[žWÝ[YI×K	ÖÉØ[ÝÙYØÚXÚÚ[—Ùœ›ÛI×K	ÖÉØ[ÝÙYØÚXÚÚ[—ÝÉ×K	ÖÉÝØ\›—Ø™Y›Ü™WÛÝ™\[YWØØ\ÛZ[]\É×K	ÖÉÜ™\]Z\™WØÚXÚÛÝ]ØY\—ØØ\	×K	ÖÉÛšYÚØØ[É×K	ÖÉÙœšY^WØØ[É×K	ÖÉÚÛY^WØØ[É×K	ÖÉÚ[˜ÛYWÙœšY^WÚ[—Ù]I×K	ÖÉÚ[˜ÛYWÚÛY^WÚ[—Ù]I×K	ÖÉÛX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\É×K	ÖÉØ]]×ØÛÜÙWÙ[˜X›Y	×K	ÖÉØ]]×ØÛÜÙWØY\—ÛZ[]\É×K	ÖÉØÚXÚÛÝ]ÙÜ˜XÙWÛZ[]\É×K	ÖÉÚ\×ØXÝ]™I×WJNÂˆ™]\›ˆÉÛÚÉÏOYK	Ü›ÝÉÏO‘ŽŽ›Û™J”ÑSPÕ
ˆ”“ÓH\Ù\—ÝÛÜš×Ü[WÛÝ™\œšY\ÈÒT‘H\Ù\—ÚYOÈ‹ÉZYJWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑSUIË	ËØ\KØYZ[‹Ü[KY[™Ú[™KÝ\Ù\‹[Ý™\œšY\ËÞÝ\Ù\—ÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÈŽŽœ[Š‘SUH”“ÓH\Ù\—ÝÛÜš×Ü[WÛÝ™\œšY\ÈÒT‘H\Ù\—ÚYOÈ‹Ê[
IÉÝ\Ù\—ÚY	×WJNÈ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÜÚY\[›š[™ËÙXYÛ›ÜÝXÜÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÂˆ	Ý™\›\ÈHŽŽ˜[
”ÑSPÕK\Ù\—ÚYÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YKKœÚYÚYÚYØKØK]HÚYØWÝ]KK™œ›ÛWÚ™]HWÙœ›ÛKK×Ú™]HWÝË‹œÚYÚYÚYØ‹Ø‹]HÚYØ—Ý]K‹™œ›ÛWÚ™]H—Ùœ›ÛK‹×Ú™]H—ÝÂˆ”“ÓH\Ù\—ÜÚYÈH“ÒSˆ\Ù\—ÜÚYÈˆÓˆ‹\Ù\—ÚYXK\Ù\—ÚYS‘‹œÚYÚY˜KœÚYÚYˆQ•“ÒSˆ\Ù\œÈHÓˆKšYXK\Ù\—ÚYQ•“ÒSˆÚYÈØHÓˆØKšYXKœÚYÚYQ•“ÒSˆÚYÈØˆÓˆØ‹šYX‹œÚYÚYˆÒT‘HÓÐSTÐÑJK™œ›ÛWÚ™]K	ÌLL	ÊHHÓÐSTÐÑJ‹×Ú™]K	ÎNNNKLL‹LÌIÊHS‘ÓÐSTÐÑJK×Ú™]K	ÎNNNKLL‹LÌIÊHHÓÐSTÐÑJ‹™œ›ÛWÚ™]K	ÌLL	ÊBˆÔ‘Tˆ–HK\Ù\—ÚYSRUŒŠNÂˆ	˜Y›ÝHŽŽ˜[
”ÑSPÕY]H”“ÓHÚYÈÒT‘H\OIÜ›Ý][™ÉÈS‘
Y˜[˜ÙYTÈ•SÔˆ”ÓÓ—ÑVPÕ
Y˜[˜ÙY	Éœ›Ý][Û‹˜ÞXÛWÜÝ\Ú™]IÊHTÈ•S
HSRULŠNÂˆ	Ü[ˆHŽŽ˜[
”ÑSPÕØKšYØK\Ù\—ÚYÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YKØK˜ÚXÚ×Ú[‹SQTÕSTQ‘ŠRS•UKØK˜ÚXÚ×Ú[‹“ÕÊ
JHÜ[—ÛZ[]\Âˆ”“ÓHÝY™—Ø][™[˜ÙHØH“ÒSˆ\Ù\œÈHÓˆKšY\ØK\Ù\—ÚYÒT‘HØK˜ÚXÚ×ÛÝ]TÈ•SÔ‘Tˆ–HØK˜ÚXÚ×Ú[ˆSRUŒŠNÂˆ›Ü™XXÚ
	Ü[ˆ\È	‰Š^È	ÚWØ]]×ÜÚYÙ›Ü—Ý\Ù\Š
[
I–ÉÝ\Ù\—ÚY	×JNÈ	–ÉÛX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\É×OJ[
J	ÚÉÛX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\É×OÏÎMŒ
NÈ	–ÉÝÛ×ÛÛ™É×OJ
[
I–ÉÛÜ[—ÛZ[]\É×O‰–ÉÛX^ÛÜ[—ÜÙ\ÜÚ[Û—ÛZ[]\É×JOÌNŒÈBˆ	›Ô[\ÈHŽŽ˜[
”ÑSPÕKšY\Ù\—ÚYÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YK‹]H›ÛWÝ]H”“ÓH\Ù\œÈHQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYÒT‘HKš\×ØXÝ]™OLHS‘‹˜Ù^XTÈ“Õ•SS‘“ÕVTÕÊÑSPÕH”“ÓH›ÛWÝÛÜš×Ü[\ÈœˆÒT‘Hœ‹œ›ÛWÚÙ^O\‹˜Ù^X
HSRUŒŠNÂˆ™]\›ˆÉÛÝ™\›\ÉÏO‰Ý™\›\Ë	Ü›Ý][™×ÝÚ]Ý]ÜÝ\	ÏO‰˜Y›Ý	ÛÜ[—ÜÙ\ÜÚ[ÛœÉÏO‰Ü[‹	Ý\Ù\œ×ÝÚ]Ý]Ù^XÝÜ›ÛWÜ[IÏO‰›Ô[\Ë	ÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ—NÂŸK˜[ÙKQRSŠNÂ™[˜Ý[ÛˆÜ\ÙMÜ×ØØ[×Ù›Ü—Ø][™[˜ÙWÜ›ÝÊ	›ÝÊ^ÂˆYŠ[\J	›ÝÖÉØÚXÚ×Ú[‰×JJH™]\›ˆ[ÂˆÉÞK	ÛK	ÙOVÊ[
Y]J	ÖIËÝÝ[YJ	›ÝÖÉØÚXÚ×Ú[‰×JJK
[
Y]J	Û‰ËÝÝ[YJ	›ÝÖÉØÚXÚ×Ú[‰×JJK
[
Y]J	Ú‰ËÝÝ[YJ	›ÝÖÉØÚXÚ×Ú[‰×JJWNÂˆÉžK	›K	™OYÜ™YÛÜšX[—Ý×Ú˜[[J	ÞK	ÛK	Ù
NÈ	™]O\Üš[Š	ÉLIL™IL™	Ë	žK	›K	™
NÂˆ	ÚYWØXÝ]™WÝ\Ù\—ÜÚYØ\ÜÚYÛ›Y[

[
I›ÝÖÉÝ\Ù\—ÚY	×K	™]JNÂˆ	J	ÚY	‰ˆ

	ÚYÉÝ\I×OÏÉÉÊOOOIØY˜[˜ÙY	ÊJHÈÜÚYÙ^WÜ›ÝÊ	ÚYÉÜÚYÚY	×OÏÉÚYÉÚY	×K	™]JHˆ[Âˆ	ÛTÚYØ[ÎŽ™Y™™XÝ]™RÛY^J	™]JNÂˆ	Ù\ÜÒ[\ÝÝ[YJ	›ÝÖÉØÚXÚ×Ú[‰×JNÈ	Ù\ÜÓÝ]HY[\J	›ÝÖÉØÚXÚ×ÛÝ]	×JOÜÝÝ[YJ	›ÝÖÉØÚXÚ×ÛÝ]	×JN[YJ
NÂˆ	Ù\ÜÏVÖÉÚ[‰ÏO‰Ù\ÜÒ[‹	ÛÝ]	ÏO‰Ù\ÜÓÝ]	ÙÜ×Ú[˜[Y	ÏO—ÙÜ×ÝÛÜš×Ú[˜[YÚ[\˜[Ê
[
I›ÝÖÉÝ\Ù\—ÚY	×K	Ù\ÜÒ[‹	Ù\ÜÓÝ][\J	›ÝÖÉØÚXÚ×ÛÝ]	×JJWWNÂˆ™]\›ˆÚYØ[ÎŽ™^UÛÜšÊ	ÚY	™]K	‹	Ù\ÜË	Û
NÂŸBœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹Ø][™[˜ÙKÜ™XØ[Ý[]IË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÂˆ	ZYJ[
J	–ÉÝ\Ù\—ÚY	×OÏÌ
NÈ	œ›ÛO\Ý—Ü™\XÙJ	ËÉË	ËIËš[J
Ýš[™ÊJ	–ÉÙœ›ÛI×OÏÉÉÊJJNÈ	Ï\Ý—Ü™\XÙJ	ËÉË	ËIËš[J
Ýš[™ÊJ	–ÉÝÉ×OÏÉÉÊJJNÂˆYŠIœ›Û_IÊHŽ™\œ›ÜŠ	ö*6)ö,¶aÈ6*¶)ö,vã6+ˆ6av-6+¶-H6a¶ã6,ö*‰Ë
NÂˆÉÝ\OWØ][™[˜ÙWÙ^WØ›Ý[™Ê	œ›ÛJNÈË	[™OWØ][™[˜ÙWÙ^WØ›Ý[™Ê	ÊNÈYŠIÝ\I[™
HŽ™\œ›ÜŠ	ö*6)ö,¶aÈ6*¶)ö,vã6+ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆ	\™ÜÏVÉ[™	Ý\NÈ	Ú\™OH˜ÚXÚ×Ú[ˆÈS‘ÓÐSTÐÑJÚXÚ×ÛÝ]“ÕÊ
JHˆÈŽÂˆYŠ	ZYŒ
^ÉÚ\™KHˆS‘\Ù\—ÚYOÈŽÉ\™ÜÖ×OIZYßBˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕY\Ù\—ÚYÚXÚ×Ú[‹ÚXÚ×ÛÝ]”“ÓHÝY™—Ø][™[˜ÙHÒT‘H	Ú\™HÔ‘Tˆ–HY‹	\™ÜÊNÂˆ	LÂˆ›Ü™XXÚ
	›ÝÜÈ\È	Š^Èž^È	Ø[ÏWÜ\ÙMÜ×ØØ[×Ù›Ü—Ø][™[˜ÙWÜ›ÝÊ	ŠNÈŽŽœ[Š•TUHÝY™—Ø][™[˜ÙHÑUØ[×ÚœÛÛOÈÒT‘HYOÈ‹ÚœÛÛ—Ù[˜ÛÙJ	Ø[Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	–ÉÚY	×WJNÈ	ŠÊÎÈXØ]Ú
›ÝØX›H	J^ßHBˆž^ÑŽŽœ[Š’S”ÑT•S•È][™[˜ÙWÜ™XØ[Ý[]WÛÙÜÊ\Ù\—ÚYœ›ÛWÚ™]K×Ú™]K›ÝÜ×ØÛÝ[XÝÜ—ÚY
HSQTÊËËËËÊH‹ÉZYÎ›[	œ›ÛK	Ë	‹	VÉÚY	×OÏÛ[JNßXØ]Ú
›ÝØX›H	J^ßBˆ™]\›ˆÉÛÚÉÏOYK	Ü›ÝÜ×ØÛÝ[	ÏO‰‹	Ùœ›ÛIÏO‰œ›ÛK	ÝÉÏO‰×NÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹Ø][™[˜ÙKØ]]ËXÛÜÙK[Ü[‹\Ù\ÜÚ[ÛœÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÂˆ	žOHY[\J	–ÉÙžWÜ[‰×JNÈ	ÛÜÙYV×NÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕY\Ù\—ÚYÚXÚ×Ú[‹[™WÚY”“ÓHÝY™—Ø][™[˜ÙHÒT‘HÚXÚ×ÛÝ]TÈ•SÔ‘Tˆ–HÚXÚ×Ú[ˆSRULŠNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	Š^Âˆ	Y\WØ][™[˜ÙWÝ[Z[™×ÛZ[]\Ê	ÜÝY™—Ø]]×ØÛÜÙWÛZ[]\ÉËJNÂˆ	ÚXÚÒ[\ÝÝ[YJ	–ÉØÚXÚ×Ú[‰×JNÈYŠIÚXÚÒ[ˆ[YJ
KIÚXÚÒ[ˆ	Y\ŠŒ
HÛÛ[YNÂˆ	Ý]Y]J	ÖK[KYšNœÉË	ÚXÚÒ[ŠÉY\ŠŒ
NÂˆYŠIžJ^ÈŽŽœ[Š•TUHÝY™—Ø][™[˜ÙHÑUÚXÚ×ÛÝ]OËY]ÙPÓÓÐU
ÓÐSTÐÑJY]Ù	ÉÊK	ß]]×ØÛÜÙIÊHÒT‘HYOÈS‘ÚXÚ×ÛÝ]TÈ•S‹ÉÝ]	–ÉÚY	×WJNÈž^È	Ø[ÏWÜ\ÙMÜ×ØØ[×Ù›Ü—Ø][™[˜ÙWÜ›ÝÊÉÚY	ÏO‰–ÉÚY	×K	Ý\Ù\—ÚY	ÏO‰–ÉÝ\Ù\—ÚY	×K	ØÚXÚ×Ú[‰ÏO‰–ÉØÚXÚ×Ú[‰×K	ØÚXÚ×ÛÝ]	ÏO‰Ý]JNÈŽŽœ[Š•TUHÝY™—Ø][™[˜ÙHÑUØ[×ÚœÛÛOÈÒT‘HYOÈ‹ÚœÛÛ—Ù[˜ÛÙJ	Ø[Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	–ÉÚY	×WJNÈXØ]Ú
›ÝØX›H	J^ßHBˆ	ÛÜÙY×OVÉÚY	ÏO‰–ÉÚY	×K	Ý\Ù\—ÚY	ÏO‰–ÉÝ\Ù\—ÚY	×K	ØÚXÚ×Ú[‰ÏO‰–ÉØÚXÚ×Ú[‰×K	Ø]]×ØÚXÚ×ÛÝ]	ÏO‰Ý]NÂˆBˆ™]\›ˆÉÛÚÉÏOYK	ÙžWÜ[‰ÏO‰žK	ØÛÜÙYØÛÝ[	ÏO˜ÛÝ[
	ÛÜÙY
K	Ú][\ÉÏO‰ÛÜÙYNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÜÚYX\ÜÚYÛ›Y[X]Y]	Ë[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÈ	ZYJ[
J	ÑÑUÉÝ\Ù\—ÚY	×OÏÌ
NÈ	Ú\™OIÌOLIÎÈ	\™ÜÏV×NÈYŠ	ZY
^ÉÚ\™OIØK\Ù\—ÚYOÉÎÉ\™ÜÖ×OIZYßBˆ™]\›ˆŽŽ˜[
”ÑSPÕKŠ‹ÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YKË]HÚYÝ]KÓÓÐU
XÝÜ‹™š\œÝÛ˜[YK	È	ËXÝÜ‹›\ÝÛ˜[YJHXÝÜ—Û˜[YH”“ÓHÚYØ\ÜÚYÛ›Y[Ø]Y]HQ•“ÒSˆ\Ù\œÈHÓˆKšYXK\Ù\—ÚYQ•“ÒSˆ\Ù\œÈXÝÜˆÓˆXÝÜ‹šYXK˜XÝÜ—ÚYQ•“ÒSˆÚYÈÈÓˆËšYXKœÚYÚYÒT‘H	Ú\™HÔ‘Tˆ–HKšYTÐÈSRUL‹	\™ÜÊNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\ËÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜ×Ù[œÝ\™J
NÂˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOË	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰Ë	ØÛÛ\]Y	ÏO–Âˆ	Ý\Ù\—ÜÜXÚYšX×Ø]]×ÜÚYÛÝ™\œšY\ÉË	ÜÚYØ\ÜÚYÛ›Y[ÛÝ™\›\ÙÝX\™	Ë	ØY˜[˜ÙYÙ^WØÛÛ™šY×Ø\YYÝ×ØØ[Ý[][Û‰Ë	Ø]]×ÜÚYÙœšY^WÚÛY^WÙ]WÙ›YÜÉË	Ø][™[˜ÙWÜ™XØ[Ý[]WØ\IË	ÛÜ[—ÜÙ\ÜÚ[Û—Ø]]×ØÛÜÙWØ\IË	ÜÚYÙXYÛ›ÜÝXÜ×Ø\IË	Ø\ÜÚYÛ›Y[Ø]Y]Ý˜Z[	Ë	Ý™\œÚ[Û—ÌWÌÌL	Ë	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆK	Ü™[XZ[š[™ÉÏO–Âˆ	Ü›ÙXÝ[Û—Ø[™WÝÚ]Ý]Øœ›ÝÜÙ\—Ø˜X™[	Ë	Ù[Ù]šXÙWÙšY[Ý\Ý	Ë	Ø]]ÛX]YØ\WÝ\ÝÜÝZ]IË	ÛØYÝ\ÝÛÛ—Ùš[˜[ÜÙ\™\‰ÂˆWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜÉË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOË	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËÈHÚYØÚY[[™Èš[˜[^˜][Û‰×NÈKYJNÂ‚‹ËÈ\ÙHËŽHHÐÔˆ6o¶a6)öªH6*¶)öªv,öã6ìvì‹ö*ˆ6b6a¶,vav)öa8 #6,ö)ö,¶ã6ªv+È6ava6ã6`v)ö,v,öãö.v,v*6ãœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\KÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÙ[œÝ\™WÜ]WÜØØ[—ÜØ[\\Ê
NÂˆ	ÛÝ[ÈHŽŽ›Û™J”ÑSPÕÓÕS•

ŠHÝ[ÕSJÐTÑHÒSˆÜ›ÜÚ[XYÙWÜ]TÈ“Õ•SSˆHSÑHS‘
HÚ]ØÜ›Ü”“ÓH]WÜØØ[—ÜØ[\\ÈŠNÂˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŽK	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŽHH^H]HÐÔˆX\›š[™ÉË	ØÛÛ\]Y	ÏO–Âˆ	Ùš^YÝ^WÜ]WÜ™YÚ[Û—ÌL—Û]\—ÝIË	ÙYÚ]ÛÛ›WÜ]WÛØÜ‰Ë	Ú[X[—Ý™\šYšYYÜ]WÜØ[\\ÉË	Ü]WØÜ›ÜÝ\ØYÙ]\Ù]	Ë	Ü\œÚX[—Ø\˜XšX×Û˜][Û˜[ÚYÛ›Ü›X[^˜][Û‰Ë	Ü]WÜÙX\˜ÚÛ›Ü›X[^˜][Û‰Ë	Ý™\œÚ[Û—ÌWÌÌL‰Ë	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆK	Ü]WÜØ[\\ÉÏO‰ÛÝ[ÈÎˆÉÝÝ[	ÏOŒ	ÝÚ]ØÜ›Ü	ÏOŒWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜIË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŽK	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŽHH^H]HÐÔˆX\›š[™É×NÈKYJNÂ‚‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\LÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^Âˆ	ÝHÜ]WÛ[Ù[ÜÝ]\×Ü^[ØY

NÂˆ	ÝÉÜ\ÙI×OMÎÈ	ÝÉÜ\	×OLLÈ	ÝÉÜ™[X\ÙWÛ˜[YI×OIÔ\ÙHËŒLHH›Ù™\ÜÚ[Û˜[˜[H›Ý[™›Ü›\ÉÎÂˆ	ÝÉØÛÛ\]Y	×OVÂˆ	Ü]WÝ˜Z[š[™×ÜØ[\WÜ™]šY]×Ü[™[	Ë	Ý™\šYšYYÜ™Z™XÝYÜ[™[™×ÜØ[\WÝÛÜšÙ›ÝÉË	ÜÙ\™\—ÜÚYWÝ˜Z[š[™×ÛX[šY™\ÝÙ^Ü	Ë	Ü]Û—Ü˜[™ÛWÙ›Ü™\ÝÙYÚ]Ý˜Z[š[™×Ü\[[™IË	Ý˜Z[™YÛ[Ù[Ü™YÚ\ÝžIË	ÜÙ\™\—ÜÚYWÜ]WÜ™YXÝ[Û—Ù[™Ú[	Ë	Û[Øš[WÜÙ\™\—Û[Ù[Ù˜[˜XÚÉË	Ý™\œÚ[Û—ÌWÌÌM	Ë	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆNÂˆ	ÝÉÜ™[XZ[š[™É×OVÂˆ	ØÛÛXÝÜ™X[Ü]WÜØ[\\×Ùœ›ÛWÙšY[	Ë	Ý˜Z[—ØY\—Ù[›ÝYÚÝ™\šYšYYÜØ[\\ÉË	Ù]˜[X]WØXØÝ\˜XÞWÛÛ—Ü™X[Ù]šXÙ\ÉÂˆNÂˆ™]\›ˆ	ÝÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜL	Ë[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒL	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒLHH›Ù™\ÜÚ[Û˜[˜[H›Ý[™›Ü›\É×NÈKYJNÂ‚‚œ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜLIË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒLK	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒLHH›Ù™\ÜÚ[Û˜[˜[H›Ý[™›Ü›\É×NÈKYJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜL‰Ë[˜Ý[ÛŠ		‹	J^Âˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒL‹	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒLˆH[šYšYY˜[H[YÜ˜[HZ]XH›ÝÉ×NÂŸKYJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\L‹ÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^Âˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒL‹	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒLˆH[šYšYY˜[H[YÜ˜[HZ]XH›ÝÉË	ØÛÛ\]Y	ÏO–Âˆ	Ý[YÜ˜[WØ›ÝÝÙXšÛÚÉË	ÙZ]XWØ›ÝÝÙXšÛÚÉË	ÜÚ\™YÛY[WÚ][\ÉË	ÜÚ\™YØÝ\ÝÛWÜ™\Y\ÉË	ÜÚ\™YÙ›Ü›\×Ø[™Ü™YÚ\Ý˜][Û‰Ë	Û˜][Û˜[ØÛÙWÜ™Yš[Ù›Ü—Ø[Ø›ÝÉË	Ü]›Ü›WÜÜXÚYšX×ÜÝXœØÜšX™\œÉË	Ü]›Ü›WÜÜXÚYšX×ÛÙÜÉË	Ü]›Ü›WÜÜXÚYšX×Ù›Ü›WÜ™]šY]ÜÉË	ÛY\ÜÙ[™Ù\—ÚX—Û›ÝYšXØ][ÛœÉË	ÜÙ][™Ü×Ü[™[Ü]›Ü›WÝXœÉË	Ý™\œÚ[Û—ÌWÌÌMÉË	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆK	Ü™[XZ[š[™ÉÏO–Âˆ	Ü™YÚ\Ý\—Ü™X[Ý[YÜ˜[WÝÙXšÛÚ×ÛÛ—ÜÙ\™\‰Ë	Ü™YÚ\Ý\—Ü™X[ÙZ]XWÝÙXšÛÚ×ÛÛ—ÜÙ\™\‰Ë	ÙšY[Ý\ÝØ[Ý™YWØ›Ý×ÝÚ]Ü™X[ÝÚÙ[œÉË	Ý™\šYžWÙZ]XWØ\WØ˜\ÙWÚY—Ü›ÝšY\—Ý\Ù\×ØÝ\ÝÛWÙØ]]Ø^IÂˆWNÂŸK˜[ÙKQRSŠNÂ‚‹ÊˆOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOBˆ
ˆ\ÙHËŒLÈ8 %ÛÛ\]HÞ\Ý[HX[\Ú›Ø\™ˆ
ˆ™\œÚ[ÛŽˆÚ]HLHÈ\KŒŒMÂˆ
ˆOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÜ\ÙMÜL×ÝX›WÙ^\ÝÊ	X›J^Âˆ	X›HH™Y×Ü™\XÙJ	ËÖ×˜K^KVŒNW×KÉË	ÉË
Ýš[™ÊIX›JNÂˆYˆ
	X›OOOIÉÊH™]\›ˆ˜[ÙNÂˆžHÈ™]\›ˆ
›ÛÛ
QŽŽ›Û™J	ÔÒÕÈP“TÈRÑHÉËÉX›WJNÈHØ]Ú
›ÝØX›H	JHÈ™]\›ˆ˜[ÙNÈBŸB™[˜Ý[ÛˆÜ\ÙMÜL×ØÛÝ[
	X›K	Ú\™OIÌOLIË	\™ÜÏV×J^Âˆ	X›HH™Y×Ü™\XÙJ	ËÖ×˜K^KVŒNW×KÉË	ÉË
Ýš[™ÊIX›JNÂˆYˆ
	X›OOOIÉÈWÜ\ÙMÜL×ÝX›WÙ^\ÝÊ	X›JJH™]\›ˆÂˆžHÈ	QŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH	X›XÒT‘H	Ú\™H‹	\™ÜÊNÈ™]\›ˆ
[
J	–ÉÛ‰×HÏÈ
NÈHØ]Ú
›ÝØX›H	JHÈ™]\›ˆÈBŸB™[˜Ý[ÛˆÜ\ÙMÜL×Ø[
	Ü[	\™ÜÏV×J^ÈžHÈ™]\›ˆŽŽ˜[
	Ü[	\™ÜÊNÈHØ]Ú
›ÝØX›H	JHÈ™]\›ˆ×NÈHB™[˜Ý[ÛˆÜ\ÙMÜL×ÛÛ™J	Ü[	\™ÜÏV×J^ÈžHÈ™]\›ˆŽŽ›Û™J	Ü[	\™ÜÊHÎˆ×NÈHØ]Ú
›ÝØX›H	JHÈ™]\›ˆ×NÈHB™[˜Ý[ÛˆÜ\ÙMÜL×Øž]\Ê	Š^È	JÝš[™ÊIŽÈ	J›Ø]
IŽÈ	[š]\ÝÛÝÙ\Š™Y×Ü™\XÙJ	ËÖ×˜K^—KÚIË	ÉË	ŠJNÈYŠ	[š]OOIÙÉß	[š]OOIÙØ‰ÊIŠLL
ŒL
ŒLÈ[ÙZYŠ	[š]OOIÛIß	[š]OOIÛX‰ÊIŠLL
ŒLÈ[ÙZYŠ	[š]OOIÚÉß	[š]OOIÚØ‰ÊIŠLLÈ™]\›ˆ
[
IŽÈB™[˜Ý[ÛˆÜ\ÙMÜL×ØÛÛ\Û™[
	Ù^K	]K	Ý]\Ë	Y\ÜØYÙK	Y]OV×J^È™]\›ˆÉÚÙ^IÏO‰Ù^K	Ý]IÏO‰]K	ÜÝ]\ÉÏO‰Ý]\Ë	ÛY\ÜØYÙIÏO‰Y\ÜØYÙK	ÛY]IÏO‰Y]WNÈB™[˜Ý[ÛˆÜ\ÙMÜL×Ù[œÝ\™J
^ÂˆžHÈYŠ[˜Ý[Û—Ù^\ÝÊ	×Ü\ÙM—Ù[œÝ\™WÝX›\ÉÊJHÜ\ÙM—Ù[œÝ\™WÝX›\Ê
NÈHØ]Ú
›ÝØX›H	JHßBˆžHÈYŠÛ\Ü×Ù^\ÝÊ	ÓY\ÜÙ[™Ù\›Ý	ÊJHY\ÜÙ[™Ù\›ÝŽ™[œÝ\™UX›\Ê
NÈHØ]Ú
›ÝØX›H	JHßBˆžHÈYŠÛ\Ü×Ù^\ÝÊ	Ð˜[P›Ý	ÊJH˜[P›ÝŽ™[œÝ\™T›ÕX›\Ê
NÈHØ]Ú
›ÝØX›H	JHßBˆžHÈŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈÞ\Ý[WÚX[ØÚXÚÜÈ
Y’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKÚXÚ×ÚÙ^HTÒTŠ
H“Õ•SÝ]\ÈTÒTŠŒ
H“Õ•SQUS	ÛÚÉËY\ÜØYÙHV•SY]H”ÓÓˆ•SÚXÚÙYØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTS‘VYÚX[ØÚXÚ×ÚÙ^WÝ[YJÚXÚ×ÚÙ^KÚXÚÙYØ]
KS‘VYÚX[ØÚXÚ×ÜÝ]\ÊÝ]\ËÚXÚÙYØ]
JHS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÈHØ]Ú
›ÝØX›H	JHßBˆžHÈŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈÞ\Ý[WÚX[Ú[˜ÚY[È
Y’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKÚXÚ×ÚÙ^HTÒTŠ
H“Õ•SÝ]\ÈTÒTŠŒ
H“Õ•S]HTÒTŠNLJH•SY\ÜØYÙHV•SY]H”ÓÓˆ•Sš\œÝÜÙY[—Ø]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕST\ÝÜÙY[—Ø]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕST™\ÛÛ™YØ]UUSQH•S™\ÛÛ™YØžH’QÒS••S™\ÛÛ][Û—Û›ÝHV•SS‘VYÜÚWÚÙ^WÜÝ]\ÊÚXÚ×ÚÙ^KÝ]\Ë\ÝÜÙY[—Ø]
KS‘VYÜÚWÜ™\ÛÛ™Y
™\ÛÛ™YØ]\ÝÜÙY[—Ø]
JHS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÈHØ]Ú
›ÝØX›H	JHßBŸB™[˜Ý[ÛˆÜ\ÙMÜL×ØÛÛXÝÚX[

^ÂˆÜ\ÙMÜL×Ù[œÝ\™J
NÂˆ	ÛÛ\Û™[ÏV×NÈ	Ý]ÏV×NÈ	›ÝÏY]J	ÖK[KYšNœÉÊNÂ‚ˆ	“ÚÏY˜[ÙNÈ	“\ÙÏIö)ö*¶-v)öa6*6,v`¶,v)ö,H6)ö,ö*‰ÎÂˆžHÈŽŽ›Û™J	ÔÑSPÕIÊNÈ	“ÚÏ]YNÈHØ]Ú
›ÝØX›H	J^È	“\ÙÏIKO™Ù]Y\ÜØYÙJ
NÈBˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	Ù]X˜\ÙIË	ö+öã6*¶)ö*6ã6,ÉË	“ÚÏÉÛÚÉÎ‰Ù\œ›Ü‰Ë	“\ÙËÂˆ	Ý\Ù\œÉÏO—Ü\ÙMÜL×ØÛÝ[
	Ý\Ù\œÉÊKˆ	ØXÝ]™WÝ\Ù\œÉÏO—Ü\ÙMÜL×ØÛÝ[
	Ý\Ù\œÉË	Ú\×ØXÝ]™OLIÊKˆ	Ùš]™\œÉÏO—Ü\ÙMÜL×ØÛÝ[
	Ùš]™\œÉÊKˆ	Û[™\ÉÏO—Ü\ÙMÜL×ØÛÝ[
	Ý^WÛ[™\ÉÊHÎˆÜ\ÙMÜL×ØÛÝ[
	Û[™\ÉÊKˆJNÂ‚ˆ	\œÏVÂˆ	Ý\ØYÉÏO—×ÑT—×Ë‰ËË‹‹ÜX›XËÝ\ØYÉËˆ	Ü]WÝ˜Z[š[™ÉÏO—×ÑT—×Ë‰ËË‹‹ÜÝÜ˜YÙKÜ]WÝ˜Z[š[™ÉËˆ	ÜÜX›XÉÏO—×ÑT—×Ë‰ËË‹‹ÜX›XÉËˆNÂˆ	˜Y\œÏV×NÈ	\“Y]OV×NÂˆ›Ü™XXÚ
	\œÈ\È	ÏO‰
^È	\“Y]VÉ×OVÉÜ]	ÏO‰	Ù^\ÝÉÏOš\×Ù\Š	
K	ÝÜš]X›IÏOš\×Ù\Š	
OÚ\×ÝÜš]X›J	
N™˜[ÙWNÈYŠZ\×Ù\Š	
_Z\×ÝÜš]X›J	
JH	˜Y\œÖ×OIÎÈBˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	ÜÝÜ˜YÙIË	öav,öã6,vaö)öã6,6+¶ã6,vaø #6,ö)ö,¶ã	Ë[\J	˜Y\œÊOÉÛÚÉÎ‰ÝØ\›š[™ÉË[\J	˜Y\œÊOÉöav,öã6,vaö)öã6)ö-va6ã6`¶)ö*6a6a¶b6-6*¶aˆ6aö,ö*¶a¶+ÉÎ‰ö*6,v+¶ã6av,öã6,vaö)È6`¶)ö*6a6a¶b6-6*¶aˆ6a¶ã6,ö*¶a¶+ÉË	\“Y]JNÂ‚ˆ	™\]Z\™YVÉÜ×Û^\Ü[	Ë	ØÝ\›	Ë	ÚœÛÛ‰Ë	ÛXœÝš[™ÉË	ÛÜ[œÜÛ	Ë	Þš\	Ë	ÜÚ[\^[	Ë	ÙÙ	×NÂˆ	Z\ÜÚ[™ÏV×NÈ›Ü™XXÚ
	™\]Z\™Y\È	^
^ÈYŠY^[œÚ[Û—ÛØYY
	^
JH	Z\ÜÚ[™Ö×OI^ÈBˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	ÜÙ^[œÚ[ÛœÉË	ö)ö`v,¶b6a¶aø #6aö)öã	Ë[\J	Z\ÜÚ[™ÊOÉÛÚÉÎ‰ÝØ\›š[™ÉË[\J	Z\ÜÚ[™ÊOÉö)ö`v,¶b6a¶aø #6aö)öã6)ö-va6ã6`v.v)öa6aö,ö*¶a¶+ÉÎ‰ö)ö`v,¶b6a¶aø #6aö)öã6a¶)ö`¶-Nˆ	Ëš[\ÙJ	Ë	Ë	Z\ÜÚ[™ÊKÉÜ	ÏO”Õ‘T”ÒSÓ‹	ÛZ\ÜÚ[™ÉÏO‰Z\ÜÚ[™Ë	Ý\ØYÛX^	ÏOš[šWÙÙ]
	Ý\ØYÛX^Ùš[\Ú^™IÊK	ÜÜÝÛX^	ÏOš[šWÙÙ]
	ÜÜÝÛX^ÜÚ^™IÊK	ÛY[[ÜžWÛ[Z]	ÏOš[šWÙÙ]
	ÛY[[ÜžWÛ[Z]	ÊWJNÂ‚‚ˆ	[™[[W×ÑT—×Ë‰ËË‹‹ÜX›XËÜ[™[š[	ÎÂˆ	[™[œÏW×ÑT—×Ë‰ËË‹‹ÜX›XËØ\ÜÙ]ËÜ[™[˜[™KšœÉÎÂˆ	[™[ÜÜÏW×ÑT—×Ë‰ËË‹‹ÜX›XËØ\ÜÙ]ËÜ[™[˜[™K˜ÜÜÉÎÂˆ	[™[^Z\×Ùš[J	[™[[
OÊÝš[™ÊPš[WÙÙ]ØÛÛ[Ê	[™[[
N‰ÉÎÂˆ	\Ô[[YP˜X™[JÝš\ÜÊ	[™[^	Ý^Ø˜X™[	ÊHOOY˜[ÙHÝš\ÜÊ	[™[^	Ø˜X™[›Z[‹šœÉÊHOOY˜[ÙHÝš\ÜÊ	[™[^	Ð˜X™[ÜÝ[™[Û™IÊHOOY˜[ÙJNÂˆ	[™SÚÏZ\×Ùš[J	[™[œÊH	‰ˆš[\Ú^™J	[™[œÊOŒL	‰ˆ\×Ùš[J	[™[ÜÜÊH	‰ˆš[\Ú^™J	[™[ÜÜÊOŒLÂˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	Ü[™[Ø[™IË	ÐZ[6o¶a¶a6,ö)öã6*‰Ë
	[™SÚÈ	‰ˆI\Ô[[YP˜X™[
OÉÛÚÉÎ‰Ù\œ›Ü‰Ë
	[™SÚÈ	‰ˆI\Ô[[YP˜X™[
OÉöo¶a¶a6*6)È[™H6*¶b6a6ã6+öã6)ö+6,v)È6avã8 #6-6b6+È6b˜X™[6av,vb6,v«ö,H6+v,6`H6-6+öaÈ6)ö,ö*‰Î‰öo¶a¶a6aöa¶b6,ˆ[™H6ªv)öava6a¶+ö)ö,v+È6ã6)È˜X™[6av,vb6,v«ö,H6+ö,HS6+öã6+öaÈ6-6+ÉËÂˆ	Ü[™[Ú[Ù^\ÝÉÏOš\×Ùš[J	[™[[
Kˆ	Ø[™WÚœ×Ù^\ÝÉÏOš\×Ùš[J	[™[œÊKˆ	Ø[™WØÜÜ×Ù^\ÝÉÏOš\×Ùš[J	[™[ÜÜÊKˆ	Ø[™WÚœ×Øž]\ÉÏOš\×Ùš[J	[™[œÊOÙš[\Ú^™J	[™[œÊNŒˆ	Ø[™WØÜÜ×Øž]\ÉÏOš\×Ùš[J	[™[ÜÜÊOÙš[\Ú^™J	[™[ÜÜÊNŒˆ	Ü[[YWØ˜X™[Ù]XÝY	ÏO‰\Ô[[YP˜X™[ˆJNÂ‚ˆ	\ÚÑœ™YOP\Ú×Ùœ™YWÜÜXÙJ×ÑT—×ÊNÈ	\ÚÕÝ[P\Ú×ÝÝ[ÜÜXÙJ×ÑT—×ÊNÈ	œ™YTÝJ	\ÚÑœ™YI‰‰\ÚÕÝ[
OÜ›Ý[™

	\ÚÑœ™YKÉ\ÚÕÝ[
JŒLJN›[Âˆ	\ÚÔÝ]\ÏJ	œ™YTÝOO[[	‰ˆ	œ™YTÝL
OÉÙ\œ›Ü‰ÎŠ
	œ™YTÝOO[[	‰ˆ	œ™YTÝŒ
OÉÝØ\›š[™ÉÎ‰ÛÚÉÊNÂˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	Ù\ÚÉË	ö`v-¶)öã6+öã6,öªIË	\ÚÔÝ]\Ë	œ™YTÝOO[[Éö)ö-öa6)ö.v)ö*ˆ6+öã6,öªH6`¶)ö*6a6+¶b6)öa¶+öaˆ6a¶ã6,ö*‰Î‰ö`v-¶)öã6(¶,¶)ö+È	Ë‰œ™YTÝ‰öj‰ËÉÙœ™YWØž]\ÉÏO‰\ÚÑœ™YK	ÝÝ[Øž]\ÉÏO‰\ÚÕÝ[	Ùœ™YWÜ\˜Ù[	ÏO‰œ™YTÝJNÂ‚ˆ	OWÜ\ÙMÜL×Ø[
”ÑSPÕÝ]\ËÓÕS•

ŠHÛÝ[”“ÓH[]™\žWÜ]Y]YHÔ“ÕT–HÝ]\ÈŠNÂˆ	Q˜Z[YWÜ\ÙMÜL×ØÛÝ[
	Ù[]™\žWÜ]Y]YIËœÝ]\ÈSˆ
	Ù˜Z[Y	Ë	ØØ[˜Ù[Y	ÊHŠNÂˆ	T[™[™ÓÛWÜ\ÙMÜL×ØÛÝ[
	Ù[]™\žWÜ]Y]YIËœÝ]\ÈSˆ
	Ü[™[™ÉË	Ü]Y]YY	ÊHS‘Ü™X]YØ]UWÔÕPŠ“ÕÊ
KS•T•SÌRS•UJHŠNÂˆ	XYWÜ\ÙMÜL×ØÛÝ[
	Ù[]™\žWÙXYÛ]\œÉÊNÂˆ	TÝ]\ÏJ	Q˜Z[Y
ÉXYŒ
OÉÝØ\›š[™ÉÎ‰ÛÚÉÎÈYŠ	T[™[™ÓÛL
ITÝ]\ÏIÙ\œ›Ü‰ÎÂˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	Ù[]™\žWÜ]Y]YIË	ö-v`H6)ö,v,ö)öa6o¶ã6)öax #6aö)ÉË	TÝ]\Ë¶a¶)öavb6`v`Žˆ	Q˜Z[YÈXY[]\Žˆ	XYÈ6av.v-öa6`¶+öã6avãˆ	T[™[™ÓÛ‹ÉØžWÜÝ]\ÉÏO‰K	Ù˜Z[Y	ÏO‰Q˜Z[Y	ÙXYÛ]\œÉÏO‰XY	ÛÛÜ[™[™ÉÏO‰T[™[™ÓÛJNÂ‚ˆ	Ù™›[™OWÜ\ÙMÜL×Ø[
”ÑSPÕÝ]\ËÓÕS•

ŠHÛÝ[”“ÓHÙ™›[™WÜÞ[˜×ÛÙÜÈÔ“ÕT–HÝ]\ÈŠNÂˆ	Ù™›[™Q˜Z[YWÜ\ÙMÜL×ØÛÝ[
	ÛÙ™›[™WÜÞ[˜×ÛÙÜÉËœÝ]\ÈSˆ
	Ù˜Z[Y	Ë	ØÛÛ™›XÝ	ÊHŠNÂˆ	Ù™›[™T[™[™ÏWÜ\ÙMÜL×ØÛÝ[
	ÛÙ™›[™WÜÞ[˜×ÛÙÜÉËœÝ]\ÈSˆ
	Ü[™[™ÉË	Ü™XÙZ]™Y	ÊHŠNÂˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	ÛÙ™›[™WÜÞ[˜ÉË	öaöav«ö)öax #6,ö)ö,¶ã6(¶`va6)öã6a‰Ë	Ù™›[™Q˜Z[YŒÉÝØ\›š[™ÉÎ‰ÛÚÉË¶*¶.v)ö,v-‹öa¶)öavb6`v`Žˆ	Ù™›[™Q˜Z[YÈ6+ö,H6-v`Nˆ	Ù™›[™T[™[™È‹ÉØžWÜÝ]\ÉÏO‰Ù™›[™WJNÂ‚ˆ	[Øš[LWÜ\ÙMÜL×ØÛÝ[
	Û[Øš[WÙ\œ›Ü—ÛÙÜÉË	ØÜ™X]YØ]‘UWÔÕPŠ“ÕÊ
KS•T•SHVJIÊNÂˆ	™Z™XÝWÜ\ÙMÜL×ØÛÝ[
	Ø][™[˜ÙWÜ™Z™XÝÛÙÜÉË	ØÜ™X]YØ]‘UWÔÕPŠ“ÕÊ
KS•T•SHVJIÊNÂˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	Û[Øš[WÙXYÛ›ÜÝXÜÉË	ö+¶-ö)öaö)öã6)öoˆ6bÔÉË
	[Øš[LŒŒ	™Z™XÝŽ
OÉÝØ\›š[™ÉÎ‰ÛÚÉË¶+¶-ö)öã6)öoˆ6ì¶í6,ö)ö.v*Žˆ	[Øš[LÈ6,v+È6+v-¶b6,Nˆ	™Z™XÝ‹ÉÛ[Øš[WÙ\œ›Üœ×Ì	ÏO‰[Øš[L	Ø][™[˜ÙWÜ™Z™XÝÌ	ÏO‰™Z™XÝJNÂ‚ˆ	]T[™[™ÏWÜ\ÙMÜL×ØÛÝ[
	Ü]WÜØØ[—ÜØ[\\ÉËœÝ]\ÏIÜ[™[™ÉÈŠNÂˆ	]U™\šYšYYWÜ\ÙMÜL×ØÛÝ[
	Ü]WÜØØ[—ÜØ[\\ÉËœÝ]\ÏIÝ™\šYšYY	ÈŠNÂˆ	]TÝ]\ÏJ	]T[™[™ÏŒŒ
OÉÝØ\›š[™ÉÎ‰ÛÚÉÎÂˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	Ü]WÛØÜ‰Ë	ö*6)ö,¶*6ã6a¶ã6o¶a6)öªx #6+¶b6)öa‰Ë	]TÝ]\Ë¶a¶avb6a¶aÈ6*¶(öã6ã6+ö-6+öaÎˆ	]U™\šYšYYÈ6+ö,H6)öa¶*¶.6)ö,H6*6)ö,¶*6ã6a¶ãˆ	]T[™[™È‹ÉÝ™\šYšYY	ÏO‰]U™\šYšYY	Ü[™[™ÉÏO‰]T[™[™×JNÂ‚ˆ	]›Ü›\ÏVÉØ˜[IË	Ý[YÜ˜[IË	ÙZ]XI×NÈ	Y\ÜÏV×NÈ	\ÙÑ˜Z[YLÂˆ›Ü™XXÚ
	]›Ü›\È\È	
^ÂˆYŠ	OOIØ˜[IÊ^Âˆ	ÝXœÏWÜ\ÙMÜL×ØÛÝ[
	Ø˜[WÜÝXœØÜšX™\œÉË	Ú\×ØXÝ]™OLIÊNÂˆ	˜Z[YWÜ\ÙMÜL×ØÛÝ[
	Ø˜[WÛY\ÜØYÙWÛÙÉËœÝ]\Ï‰ÜÙ[	ÈS‘Ü™X]YØ]‘UWÔÕPŠ“ÕÊ
KS•T•SHVJHŠNÂˆ	]™[ÏWÜ\ÙMÜL×ØÛÝ[
	Ø˜[WØ›ÝÙ]™[ÉË	ØÜ™X]YØ]‘UWÔÕPŠ“ÕÊ
KS•T•SHVJIÊNÂˆH[ÙHÂˆ	ÝXœÏWÜ\ÙMÜL×ØÛÝ[
	ÛY\ÜÙ[™Ù\—ÜÝXœØÜšX™\œÉË	Ü]›Ü›OOÈS‘\×ØXÝ]™OLIËÉJNÂˆ	˜Z[YWÜ\ÙMÜL×ØÛÝ[
	ÛY\ÜÙ[™Ù\—ÛY\ÜØYÙWÛÙÉËœ]›Ü›OOÈS‘Ý]\Ï‰ÜÙ[	ÈS‘Ü™X]YØ]‘UWÔÕPŠ“ÕÊ
KS•T•SHVJH‹ÉJNÂˆ	]™[ÏWÜ\ÙMÜL×ØÛÝ[
	ÛY\ÜÙ[™Ù\—Ø›ÝÙ]™[ÉË	Ü]›Ü›OOÈS‘Ü™X]YØ]‘UWÔÕPŠ“ÕÊ
KS•T•SHVJIËÉJNÂˆBˆ	\ÙÑ˜Z[Y
ÏI˜Z[YÈ	Y\ÜÖÉOVÉØXÝ]™WÜÝXœØÜšX™\œÉÏO‰ÝXœË	Ù˜Z[YÌ	ÏO‰˜Z[Y	Ù]™[×Ì	ÏO‰]™[×NÂˆBˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	ÛY\ÜÙ[™Ù\—Ø›ÝÉË	ö,v*6)ö*¸ #6aö)öã6o¶ã6)öax #6,v,ö)öa‰Ë	\ÙÑ˜Z[YŒÉÝØ\›š[™ÉÎ‰ÛÚÉË¶+¶-ö)öã6)ö,v,ö)öa6ì¶í6,ö)ö.v*Žˆ	\ÙÑ˜Z[Y‹	Y\ÜÊNÂ‚ˆ	ÚXÚÜÏWÜ\ÙMÜL×Ø[
”ÑSPÕÚXÚ×ÚÙ^KÝ]\ËY\ÜØYÙKÚXÚÙYØ]”“ÓHÞ\Ý[WÚX[ØÚXÚÜÈÔ‘Tˆ–HYTÐÈSRUŠNÂˆ	\ÝÜ›ÛWÜ\ÙMÜL×ÛÛ™J”ÑSPÕÚXÚÙYØ]Ý]\ËY\ÜØYÙH”“ÓHÞ\Ý[WÚX[ØÚXÚÜÈÒT‘HÚXÚ×ÚÙ^OIØÜ›Û—Ü›Ø™IÈÔ‘Tˆ–HYTÐÈSRUHŠNÂˆ	Ü›Û“ÛY˜[ÙNÈYŠY[\J	\ÝÜ›Û–ÉØÚXÚÙYØ]	×JJH	Ü›Û“ÛJ[YJ
K\ÝÝ[YJ	\ÝÜ›Û–ÉØÚXÚÙYØ]	×JOŽ
NÈ[ÙH	Ü›Û“Û]YNÂˆ	ÛÛ\Û™[Ö×OWÜ\ÙMÜL×ØÛÛ\Û™[
	ØÜ›Û‰Ë	öªv,vb6a¸ #6+6)ö*8 #6aö)ÉË	Ü›Û“ÛÉÝØ\›š[™ÉÎ‰ÛÚÉË	Ü›Û“ÛÉö¡¶ªH6ªv,vb6aˆ6+ö,H6ì¶í6,ö)ö.v*ˆ6)ö+¶ã6,H6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰Î‰ö(¶+¶,vã6aˆ6¡¶ªH6ªv,vb6aˆ6*ö*6*ˆ6-6+öaÈ6)ö,ö*‰ËÉÛ\ÝØÜ›Û‰ÏO‰\ÝÜ›Û—JNÂ‚ˆ	Þ\ÕØ\›ŒWÜ\ÙMÜL×ØÛÝ[
	ÜÞ\Ý[WÚX[ÛÙÜÉË›]™[Sˆ
	ÝØ\›š[™ÉË	Ù\œ›Ü‰ÊHS‘Ü™X]YØ]‘UWÔÕPŠ“ÕÊ
KS•T•SHVJHŠNÂˆ	Ü[”Ù\ÜÚ[ÛœÏWÜ\ÙMÜL×ØÛÝ[
	ÜÝY™—Ø][™[˜ÙIË	ØÚXÚ×ÛÝ]TÈ•S	ÊNÂˆ	Ý]ÏVÂˆ	Ý\Ù\œ×ÝÝ[	ÏO—Ü\ÙMÜL×ØÛÝ[
	Ý\Ù\œÉÊKˆ	Ý\Ù\œ×ØXÝ]™IÏO—Ü\ÙMÜL×ØÛÝ[
	Ý\Ù\œÉË	Ú\×ØXÝ]™OLIÊKˆ	Ùš]™\œ×ÝÝ[	ÏO—Ü\ÙMÜL×ØÛÝ[
	Ùš]™\œÉÊKˆ	Û[™\×ÝÝ[	ÏO—Ü\ÙMÜL×ØÛÝ[
	Ý^WÛ[™\ÉÊHÎˆÜ\ÙMÜL×ØÛÝ[
	Û[™\ÉÊKˆ	ÛÜ[—ÜÝY™—ÜÙ\ÜÚ[ÛœÉÏO‰Ü[”Ù\ÜÚ[ÛœËˆ	Ù[]™\žWÙXYÛ]\œÉÏO‰XYˆ	ÛÙ™›[™WÙ˜Z[Y	ÏO‰Ù™›[™Q˜Z[Yˆ	Û[Øš[WÙ\œ›Üœ×Ì	ÏO‰[Øš[Lˆ	Ø][™[˜ÙWÜ™Z™XÝ×Ì	ÏO‰™Z™XÝˆ	ÜÞ\Ý[WÝØ\›š[™Ü×Ì	ÏO‰Þ\ÕØ\›Œˆ	Ü]WÝ™\šYšYY	ÏO‰]U™\šYšYYˆ	Ü]WÜ[™[™ÉÏO‰]T[™[™ËˆNÂ‚ˆ	Ý™\˜[IÛÚÉÎÈ›Ü™XXÚ
	ÛÛ\Û™[È\È	Ê^ÈYŠ	ÖÉÜÝ]\É×OOOIÙ\œ›Ü‰Ê^È	Ý™\˜[IÙ\œ›Ü‰ÎÈœ™XZÎÈHYŠ	ÖÉÜÝ]\É×OOOIÝØ\›š[™ÉÈ	‰ˆ	Ý™\˜[OOIÙ\œ›Ü‰ÊH	Ý™\˜[IÝØ\›š[™ÉÎÈBˆ™]\›ˆÂˆ	ÛÚÉÏOYKˆ	ÜÝ]\ÉÏO‰Ý™\˜[ˆ	Ý[YIÏO‰›ÝËˆ	ÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹ˆ	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹ˆ	ØÛÛ\Û™[ÉÏO‰ÛÛ\Û™[Ëˆ	ÜÝ]ÉÏO‰Ý]Ëˆ	Ü™XÙ[Ù\œ›ÜœÉÏO—Ü\ÙMÜL×Ø[
”ÑSPÕ
ˆ”“ÓHÞ\Ý[WÚX[ÛÙÜÈÒT‘H]™[Sˆ
	Ù\œ›Ü‰Ë	ÝØ\›š[™ÉÊHÔ‘Tˆ–HYTÐÈSRULŠKˆ	Ü™XÙ[Û[Øš[WÙ\œ›ÜœÉÏO—Ü\ÙMÜL×Ø[
”ÑSPÕ
ˆ”“ÓH[Øš[WÙ\œ›Ü—ÛÙÜÈÔ‘Tˆ–HYTÐÈSRUÌŠKˆ	Ü™XÙ[ÛÙ™›[™WÙ˜Z[\™\ÉÏO—Ü\ÙMÜL×Ø[
”ÑSPÕ
ˆ”“ÓHÙ™›[™WÜÞ[˜×ÛÙÜÈÒT‘HÝ]\ÈSˆ
	Ù˜Z[Y	Ë	ØÛÛ™›XÝ	ÊHÔ‘Tˆ–HYTÐÈSRUÌŠKˆ	ØÚXÚÜ×Ú\ÝÜžIÏO‰ÚXÚÜËˆ	Ý™\ÚÛÉÏO–ÉÛÛÜ]Y]YWÛZ[]\ÉÏOŒÌ	ØÜ›Û—ÛX^ØYÙWÚÝ\œÉÏOŒ	Ù\Ú×ÝØ\›š[™×Ü\˜Ù[	ÏOŒŒ	Ù\Ú×Ù\œ›Ü—Ü\˜Ù[	ÏOŒLKˆNÂŸB™[˜Ý[ÛˆÜ\ÙMÜL×ÜØ]™WØÚXÚÜÊ	^[ØY	XÝÜ[[
^Âˆ›Ü™XXÚ

	^[ØYÉØÛÛ\Û™[É×OÏÖ×JH\È	Ê^ÂˆžHÈŽŽœ[Š’S”ÑT•S•ÈÞ\Ý[WÚX[ØÚXÚÜÊÚXÚ×ÚÙ^KÝ]\ËY\ÜØYÙKY]JHSQTÊËËËÊH‹ÉÖÉÚÙ^I×K	ÖÉÜÝ]\É×K	ÖÉÛY\ÜØYÙI×KœÛÛ—Ù[˜ÛÙJ	ÖÉÛY]I×OÏÖ×K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÈHØ]Ú
›ÝØX›H	JHßBˆYŠ
	ÖÉÜÝ]\É×OÏÉÛÚÉÊHOOIÛÚÉÊ^ÂˆžHÈŽŽœ[Š’S”ÑT•S•ÈÞ\Ý[WÚX[Ú[˜ÚY[ÊÚXÚ×ÚÙ^KÝ]\Ë]KY\ÜØYÙKY]K\ÝÜÙY[—Ø]
HSQTÊËËËËË“ÕÊ
JH‹ÉÖÉÚÙ^I×K	ÖÉÜÝ]\É×K	ÖÉÝ]I×OÏÉÖÉÚÙ^I×K	ÖÉÛY\ÜØYÙI×OÏÉÉËœÛÛ—Ù[˜ÛÙJÉØXÝÜ‰ÏO‰XÝÜ‹	ÛY]IÏO‰ÖÉÛY]I×OÏÖ×WK”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÈHØ]Ú
›ÝØX›H	JHßBˆBˆBˆžHÈŽŽœ[Š’S”ÑT•S•ÈÞ\Ý[WÚX[ØÚXÚÜÊÚXÚ×ÚÙ^KÝ]\ËY\ÜØYÙKY]JHSQTÊ	ØÜ›Û—Ü›Ø™IËËËÊH‹É^[ØYÉÜÝ]\É×OÏÉÛÚÉË	ÚX[\Ú›Ø\™›Ø™H^XÝ]Y	ËœÛÛ—Ù[˜ÛÙJÉØXÝÜ‰ÏO‰XÝÜ‹	Ý[YIÏO™]J	ØÉÊWK”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÈHØ]Ú
›ÝØX›H	JHßBŸBœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÜÞ\Ý[KZX[Y\Ú›Ø\™	Ë[˜Ý[ÛŠ		‹	J^È™]\›ˆÜ\ÙMÜL×ØÛÛXÝÚX[

NÈK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ÜÞ\Ý[KZX[Y\Ú›Ø\™Ü[‰Ë[˜Ý[ÛŠ		‹	J^È	WÜ\ÙMÜL×ØÛÛXÝÚX[

NÈÜ\ÙMÜL×ÜØ]™WØÚXÚÜÊ		VÉÚY	×OÏÉØYZ[‰ÊNÈ™]\›ˆ	ÈK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÜ›Û‹ÜÞ\Ý[KZX[\›Ø™IË[˜Ý[ÛŠ		‹	J^Âˆ	Ù^HH	ÉÚÙ^I×HÏÈ	–ÉÚÙ^I×HÏÈ
	ÑÑUÉÚÙ^I×HÏÈ	ÉÊNÂˆ	^XÝYH	ÉÎÂˆžHÈ	QŽŽ›Û™J”ÑSPÕ˜[YH”“ÓH\ÜÙ][™ÜÈÒT‘HÙ^XIØÜ›Û—ÚÙ^IÈŠNÈ	^XÝYIˆÈ
Ýš[™ÊZœÛÛ—ÙXÛÙJ	–ÉÝ˜[YI×KYJHˆ	ÉÎÈHØ]Ú
›ÝØX›H	JHßBˆYŠI^XÝY
H	^XÝYYÙ][Š	ÐÔ“Ó—ÒÑVIÊHÎˆ	ÉÎÂˆYŠ	^XÝY	‰ˆZ\ÚÙ\]X[Ê
Ýš[™ÊI^XÝY
Ýš[™ÊIÙ^JJHŽ™\œ›ÜŠ	öªva6ã6+È6ªv,vb6aˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËÊNÂˆ	WÜ\ÙMÜL×ØÛÛXÝÚX[

NÈÜ\ÙMÜL×ÜØ]™WØÚXÚÜÊ		ØÜ›Û‰ÊNÈ™]\›ˆ	ÂŸKYJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ÜÞ\Ý[KZX[Z[˜ÚY[ËÞÚYKÜ™\ÛÛ™IË[˜Ý[ÛŠ		‹	J^ÂˆÜ\ÙMÜL×Ù[œÝ\™J
NÈŽŽœ[Š•TUHÞ\Ý[WÚX[Ú[˜ÚY[ÈÑU™\ÛÛ™YØ]S“ÕÊ
K™\ÛÛ™YØžOOË™\ÛÛ][Û—Û›ÝOOÈÒT‘HYOÈ‹ÉVÉÚY	×OÏÛ[š[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉÉÊJK
[
IÉÚY	×WJNÈ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÜÞ\Ý[KZX[Z[˜ÚY[ÉË[˜Ý[ÛŠ		‹	J^ÈÜ\ÙMÜL×Ù[œÝ\™J
NÈ™]\›ˆŽŽ˜[
”ÑSPÕ
ˆ”“ÓHÞ\Ý[WÚX[Ú[˜ÚY[ÈÔ‘Tˆ–HYTÐÈSRUÌŠNÈK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\LËÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^Âˆ	WÜ\ÙMÜL×ØÛÛXÝÚX[

NÂˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒLË	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒLÈHÛÛ\]HÞ\Ý[HX[\Ú›Ø\™	Ë	ÚX[ÜÝ]\ÉÏO‰ÉÜÝ]\É×K	ØÛÛ\]Y	ÏO–Âˆ	Ù[ÚX[Ù\Ú›Ø\™	Ë	Ù]X˜\ÙWÜÝÜ˜YÙWÙ\Ú×ÜØÚXÚÜÉË	Ù[]™\žWÜ]Y]YWÙXYÛ]\—Û[Ûš]Ü‰Ë	ÛÙ™›[™WÜÞ[˜×Û[Ûš]Ü‰Ë	Û[Øš[WÙÜ×Ù\œ›Ü—Û[Ûš]Ü‰Ë	Ü]WÛØÜ—Ý˜Z[š[™×Û[Ûš]Ü‰Ë	ÛY\ÜÙ[™Ù\—Ø›ÝÛ[Ûš]Ü‰Ë	ØÜ›Û—Ü›Ø™WÙ[™Ú[	Ë	Ú[˜ÚY[Ú\ÝÜžIË	ØYZ[—Ü[™[ÚX[ÝšY]ÉË	Ý™\œÚ[Û—ÌWÌÌMÉË	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆK	Ü™[XZ[š[™ÉÏO–ÉÜ›ÙXÝ[Û—ÙšY[Ý™\ÚÛÝ[š[™ÉË	Ù^\›˜[Ý\[YWÛ[Ûš]Ü—ÛÛ—Ùš[˜[ÙÛXZ[‰×WNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜLÉË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒLË	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒLÈHÛÛ\]HÞ\Ý[HX[\Ú›Ø\™	×NÈKYJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØÜ›Û‹ÜÞ\Ý[KZX[\›Ø™IË[˜Ý[ÛŠ		‹	J^Âˆ	Ù^HH	ÑÑUÉÚÙ^I×HÏÈ
	ÉÚÙ^I×HÏÈ	ÉÊNÂˆ	^XÝYH	ÉÎÂˆžHÈ	QŽŽ›Û™J”ÑSPÕ˜[YH”“ÓH\ÜÙ][™ÜÈÒT‘HÙ^XIØÜ›Û—ÚÙ^IÈŠNÈ	^XÝYIˆÈ
Ýš[™ÊZœÛÛ—ÙXÛÙJ	–ÉÝ˜[YI×KYJHˆ	ÉÎÈHØ]Ú
›ÝØX›H	JHßBˆYŠI^XÝY
H	^XÝYYÙ][Š	ÐÔ“Ó—ÒÑVIÊHÎˆ	ÉÎÂˆYŠ	^XÝY	‰ˆZ\ÚÙ\]X[Ê
Ýš[™ÊI^XÝY
Ýš[™ÊIÙ^JJHŽ™\œ›ÜŠ	öªva6ã6+È6ªv,vb6aˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËÊNÂˆ	WÜ\ÙMÜL×ØÛÛXÝÚX[

NÈÜ\ÙMÜL×ÜØ]™WØÚXÚÜÊ		ØÜ›Û‰ÊNÈ™]\›ˆ	ÂŸKYJNÂ‚‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü\ÙMË\\MÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^Âˆ™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒM	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒMHH^TÔS[\Ü\Ü˜YH[™]HÐÔˆÙ][™ÜÉË	ØÛÛ\]Y	ÏO–Âˆ	Øœ›ÝÜÙ\—Ø˜X™[Ü™[[Ý™Y	Ë	Ý^Ø˜X™[Ü™[[Ý™Y	Ë	Ü[™[Ü™XXÝØÛÛ\[YÝ×Ø[™WÚœÉË	Ü[™[ØÜÜ×Ù^˜XÝYÝ×Ø[™WØÜÜÉË	Ü[™[Ú[ÜÛ[[YY	Ë	Ý™[™Ü—Ø˜X™[Ù™]ÚÜ™[[Ý™Y	Ë	ÚX[Ù\Ú›Ø\™Ü[™[Ø[™WØÚXÚÉË	Ý™\œÚ[Û—ÌWÌÌMÉË	Ý\Ü˜YWÜØÛÛœÛÛY]Y	ÂˆK	Ü™[XZ[š[™ÉÏO–ÉÙšY[Ý\ÝÜ[™[ÛÛ—Ùš[˜[ÙÛXZ[‰Ë	ØÙ—Ý™[™Ü—ÜÙ[—ÚÜÝÙÝÛ›ØYÚY—Û™YYY	×WNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜM	Ë[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒM	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒMHH^TÔS[\Ü\Ü˜YH[™]HÐÔˆÙ][™ÜÉ×NÈKYJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜMIË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒMK	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒMHH^TÔS[\Ü\Ü˜YH[™]HÐÔˆÙ][™ÜÉË	ØÛÛ\]Y	ÏO–ÉÛ^\Ü[Ú[\ÜÝ\Ü˜YWÜÜ[	ÏOYK	ÜØY™WÚ[™^\ÉÏOYK	Ü]WÛØÜ—ÜÙ][™Ü×Ýš\ÚX›IÏOYWWNÈKYJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KÜ›Ú™XÝ]™\œÚ[Û‹]ÜM‰Ë[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ‹	Ü\ÙIÏOË	Ü\	ÏOŒM‹	Ü™[X\ÙWÛ˜[YIÏO‰Ô\ÙHËŒMˆH]H˜Z[š[™È[™Ú[ÝXš[^˜][Û‰×NÈKYJNÂ‚‚‹ËÈOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOB‹ËÈ\ÙHÈ\Lˆ8 %ÛÛ\[žHØÝ[Y[™\]Y\ÝÈ
\ÙHH˜XÚÙ[™
B‹ËÈOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOB‚‚™[˜Ý[ÛˆØÛÛ\[žWÜ™\]Y\Ý×ÜØÚ[XWÙ[œÝ\™J
^ÂˆÝ]XÈ	Û™OY˜[ÙNÈYŠ	Û™JH™]\›ŽÈ	Û™O]YNÂˆ	ÛÛ[[œÏVÂˆ	Ø\ÜÚYÛ™YÝÉÏO‰Ð’QÒS••S	Ë	Ü™]šY]ÙYØžIÏO‰Ð’QÒS••S	Ë	Ü™]šY]ÙYØ]	ÏO‰ÑUUSQH•S	Ëˆ	ÙYWØ]	ÏO‰ÑUUSQH•S	Ë	Û\ÝÜÝ]\×Ø]	ÏO‰ÑUUSQH•S	Ë	ØÛÛ\]YØ]	ÏO‰ÑUUSQH•S	Ëˆ	ØYZ[—Û›ÝIÏO‰ÕV•S	Ë	Üš[Üš]IÏOˆ•TÒTŠŒ
H“Õ•SQUS	Û›Ü›X[	È‹	Û\ÝÜÛWÛ›ÝYšYYØ]	ÏO‰ÑUUSQH•S	ÂˆNÂˆ›Ü™XXÚ
	ÛÛ[[œÈ\È	˜[YOO‰Yš[š][ÛŠ^Âˆž^È	^\ÝÏQŽŽ›Û™J”ÒÕÈÓÓSS”È”“ÓHÛÛ\[žWÜ™\]Y\ÝÈRÑHÈ‹É˜[YWJNÈYŠI^\ÝÊHŽŽ™^XÊSTˆP“HÛÛ\[žWÜ™\]Y\ÝÈQÓÓSSˆ	˜[YX	Yš[š][ÛˆŠNÈBˆØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ØÛÛ\[žWÜ™\]Y\ÝÈØÚ[XH	Ë‰˜[YK‰Îˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆBˆž^ÈŽŽ™^XÊÔ‘PUHS‘VYØÛÛ\[žWÜ™\WÙYHÓˆÛÛ\[žWÜ™\]Y\ÝÊYWØ]Ý]\ÊHŠNÈXØ]Ú
›ÝØX›H	J^ßBˆž^È	^\ÝÏQŽŽ›Û™J”ÒÕÈÓÓSS”È”“ÓHÛÛ\[žWÜ™\]Y\ÝÛÙÜÈRÑH	ÛY]IÈŠNÈYŠI^\ÝÊHŽŽ™^XÊSTˆP“HÛÛ\[žWÜ™\]Y\ÝÛÙÜÈQÓÓSSˆY]HÓ‘ÕV•SŠNÈXØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ØÛÛ\[žWÜ™\]Y\ÝÛÙÜÈØÚ[XHY]Nˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆž^ÈŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÜˆ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÓˆšYXÜ‹œ™\]Y\ÝÝ\WÚYÑUÜ‹™YWØ]QUWÐQ
Ü‹˜Ü™X]YØ]S•T•SÔ‘PUTÕ
KÓÐSTÐÑJ™XY[™WÙ^\ËJJHVJHÒT‘HÜ‹™YWØ]TÈ•SŠNÈXØ]Ú
›ÝØX›H	J^ßBˆž^ÈŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU\ÝÜÝ]\×Ø]PÓÐSTÐÑJ\ÝÜÝ]\×Ø]Ü™X]YØ]
HŠNÈXØ]Ú
›ÝØX›H	J^ßBŸB‚™[˜Ý[ÛˆØÛÛ\[žWÙš[\×ÜØÚ[XWÙ[œÝ\™J
^ÂˆÝ]XÈ	Û™OY˜[ÙNÈYŠ	Û™JH™]\›ŽÈ	Û™O]YNÂˆ	ÛÛ[[œÏVÂˆ	ÛÜšYÚ[˜[Ü]	ÏO‰ÕV•S	Ë	Ü›ØÙ\ÜÙYÜ]	ÏO‰ÕV•S	Ë	Ü›ØÙ\ÜÙYÜÚ^™IÏO‰Ð’QÒS••S	Ëˆ	ØÜ›ÜÛY]IÏO‰ÓÓ‘ÕV•S	Ë	ÜÚLM‰ÏO‰ÕTÒTŠ
H•S	Ë	Ý[X›˜Z[Ü]	ÏO‰ÕV•S	Ëˆ	Ü]X[]WÜØÛÜ™IÏO‰ÒS••S	Ë	Ü]X[]WÜÝ]\ÉÏOˆ•TÒTŠŒ
H•SQUS	ÛÚÉÈ‹ˆ	Ü]X[]WÛY]IÏO‰ÓÓ‘ÕV•S	Ë	ÜÛÝ\˜ÙWÝ\IÏOˆ•TÒTŠÌ
H•SQUS	Ý[šÛ›ÝÛ‰È‚ˆNÂˆ›Ü™XXÚ
	ÛÛ[[œÈ\È	˜[YOO‰Yš[š][ÛŠ^ÂˆžHÈ	^\ÝÏQŽŽ›Û™J”ÒÕÈÓÓSS”È”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈRÑHÈ‹É˜[YWJNÈYŠI^\ÝÊHŽŽ™^XÊSTˆP“HÛÛ\[žWÜ™\]Y\ÝÙš[\ÈQÓÓSSˆ	˜[YX	Yš[š][ÛˆŠNÈBˆØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ØÛÛ\[žWÜ™\]Y\ÝÙš[\ÈØÚ[XH	Ë‰˜[YK‰Îˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆBˆžHÈŽŽ™^XÊÔ‘PUHS‘VYØÛÛ\[žWÜ™\]Y\ÝÙš[\×ÜÚLMˆÓˆÛÛ\[žWÜ™\]Y\ÝÙš[\ÊÚLMŠHŠNÈHØ]Ú
›ÝØX›H	JHßBŸB™[˜Ý[ÛˆØÛÛ\[žWÙ]XÝÛZ[YJ	š[Š^ÂˆžHÈYŠÛ\Ü×Ù^\ÝÊ	Ùš[™›ÉÊJHÈ	šO[™]Èš[™›Ê’SRS‘“×ÓRSQWÕTJNÈ	OIšKO˜Y™™\Š	š[ŠNÈYŠ	JH™]\›ˆ	NÈHHØ]Ú
›ÝØX›H	JHßBˆYŠÝXœÝŠ	š[‹
OOOIÉT‰ÊH™]\›ˆ	Ø\XØ][Û‹Ü‰ÎÂˆYŠÝXœÝŠ	š[‹ÊOOOH°ïðæ0ïÈŠH™]\›ˆ	Ú[XYÙKÚœYÉÎÂˆYŠÝXœÝŠ	š[‹
OOOH°¢T‘Â†‚ˆŠH™]\›ˆ	Ú[XYÙKÜ™ÉÎÂˆYŠÝXœÝŠ	š[‹
OOOIÔ’Q‘‰È	‰ˆÝXœÝŠ	š[‹
OOOIÕÑP”	ÊH™]\›ˆ	Ú[XYÙKÝÙXœ	ÎÂˆ™]\›ˆ	Ø\XØ][Û‹ÛØÝ]\Ý™X[IÎÂŸB‚™[˜Ý[ÛˆØÛÛ\[žWÜÙ][™×ÙÙ]
	Ù^K	Y˜][[[
^Âˆ	›ÝÏQŽŽ›Û™J”ÑSPÕÙ][™×Ý˜[YH”“ÓHÛÛ\[žWÜ™\]Y\ÝÜÙ][™ÜÈÒT‘HÙ][™×ÚÙ^OOÈ‹ÉÙ^WJNÂˆYŠI›ÝÊH™]\›ˆ	Y˜][Âˆ	ZœÛÛ—ÙXÛÙJ	›ÝÖÉÜÙ][™×Ý˜[YI×KYJNÂˆ™]\›ˆœÛÛ—Û\ÝÙ\œ›ÜŠ
OOOR”ÓÓ—ÑT”“Ô—Ó“Ó‘HÈ	ˆˆ	Y˜][ÂŸB™[˜Ý[ÛˆØÛÛ\[žWÜÙ][™Ü×Ø[

^Âˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕÙ][™×ÚÙ^KÙ][™×Ý˜[YH”“ÓHÛÛ\[žWÜ™\]Y\ÝÜÙ][™ÜÈÔ‘Tˆ–HÙ][™×ÚÙ^HŠNÈ	Ý]V×NÂˆ›Ü™XXÚ
	›ÝÜÈ\È	
^È	ZœÛÛ—ÙXÛÙJ	ÉÜÙ][™×Ý˜[YI×KYJNÈ	Ý]ÉÉÜÙ][™×ÚÙ^I×WOZœÛÛ—Û\ÝÙ\œ›ÜŠ
OOOR”ÓÓ—ÑT”“Ô—Ó“Ó‘OÉŽ›[ÈBˆ™]\›ˆ	Ý]ÂŸB™[˜Ý[ÛˆØÛÛ\[žWÛÙÊ	™\]Y\ÝY	\Ù\’Y	XÝ[Û‹	\ØÜš\[ÛIÉË	Y]O[[
^ÂˆŽŽš[œÙ\
’S”ÑT•S•ÈÛÛ\[žWÜ™\]Y\ÝÛÙÜÊ™\]Y\ÝÚY\Ù\—ÚYXÝ[Û‹\ØÜš\[Û‹Y]JHSQTÊËËËËÊH‹Ê[
I™\]Y\ÝY	\Ù\’YÎ›[	XÝ[Û‹	\ØÜš\[Û‹	Y]OOO[[Û[šœÛÛ—Ù[˜ÛÙJ	Y]K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÂŸB™[˜Ý[ÛˆØÛÛ\[žWÝ˜XÚÚ[™×ØÛÙJ
^È™]\›ˆ	ÐÔ‹IË™]J	Þ[Y	ÊK‰ËIËœÝÝ\\ŠÝXœÝŠš[Œš^
˜[™ÛWØž]\ÊJJK
JNÈB‚™[˜Ý[ÛˆØÛÛ\[žWÙØ×Ý\WØØ[›ÛšXØ[
	ØÊ^Âˆ	ØÏ]š[J
Ýš[™ÊIØÊNÂˆ	[X\Ù\ÏVÂˆ	Øš\ØÙ\YšXØ]WÜYÙLIÏO‰Øš\ØÙ\YšXØ]WÜYÙWÌIËˆ	Øš\ØÙ\YšXØ]WÜYÙL‰ÏO‰Øš\ØÙ\YšXØ]WÜYÙWÌ‰Ëˆ	ÛXÙ[œÙWÙœ›Û	ÏO‰Ùš]™\—ÛXÙ[œÙWÙœ›Û	Ëˆ	ÛXÙ[œÙWØ˜XÚÉÏO‰Ùš]™\—ÛXÙ[œÙWØ˜XÚÉËˆ	Ü\œÛÛ˜[ÜÝÉÏO‰ÜÜ˜Z]ÜÝÉËˆ	Ü™\ÚY[˜ÞWÙØÝ[Y[	ÏO‰Ü™\ÚY[˜ÙWÙØÝ[Y[	Ëˆ	Ü›ÛÙ—ÛÙ—Ü™\ÚY[˜ÙIÏO‰Ü™\ÚY[˜ÙWÙØÝ[Y[	ËˆNÂˆ™]\›ˆ	[X\Ù\ÖÉØ×OÏÉØÎÂŸB™[˜Ý[ÛˆØÛÛ\[žWÜ™\]Z\™YÙØÜ×ÜÝ]J	™\J^Âˆ	™\]Z\™YZ\×Ø\œ˜^J	™\VÉÜ™\]Z\™YÙØÝ[Y[É×OÏÛ[
OÉ™\VÉÜ™\]Z\™YÙØÝ[Y[É×NŠœÛÛ—ÙXÛÙJ	™\VÉÜ™\]Z\™YÙØÝ[Y[É×OÏÉÖ×IËYJOÎ–×JNÂˆ	™\]Z\™YX\œ˜^WÝ˜[Y\Ê\œ˜^WÝ[š\]YJ\œ˜^WÛX\
	×ØÛÛ\[žWÙØ×Ý\WØØ[›ÛšXØ[	Ë	™\]Z\™Y
JJNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕØÝ[Y[Ý\KÓÕS•

ŠHÈ”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘H™\]Y\ÝÚYOÈÔ“ÕT–HØÝ[Y[Ý\H‹Ê[
I™\VÉÚY	×WJNÂˆ	]™OV×NÈ›Ü™XXÚ
	›ÝÜÈ\È	ŠHYŠ
[
I–ÉØÉ×OŒ
H	]™V×ØÛÛ\[žWÙØ×Ý\WØØ[›ÛšXØ[

Ýš[™ÊI–ÉÙØÝ[Y[Ý\I×JWO]YNÂˆ	Z\ÜÚ[™ÏV×NÈ›Ü™XXÚ
	™\]Z\™Y\È	
HYŠ[\J	]™VÉJJH	Z\ÜÚ[™Ö×OIÂˆ™]\›ˆÉÜ™\]Z\™Y	ÏO‰™\]Z\™Y	ÛZ\ÜÚ[™ÉÏO‰Z\ÜÚ[™Ë	ØÛÛ\]IÏO˜ÛÝ[
	Z\ÜÚ[™ÊOOOLNÂŸB™[˜Ý[ÛˆØÛÛ\[žWÛ›ÝYžWÝ\Ù\Š	™\K	]K	›ÙOIÉÊ^ÂˆžHÂˆYŠÛ\Ü×Ù^\ÝÊ	Ð˜[P›Ý	ÊH	‰ˆ˜[P›ÝŽš\Ñ[˜X›Y

J^Âˆ	Ú]P˜[P›ÝŽ™š[™Ú]›Ü•\Ù\Š
[
I™\VÉÝ\Ù\—ÚY	×JNÂˆYŠ	Ú]
H˜[P›ÝŽœÙ[™Y\ÜØYÙJ	Ú]š[J	]Kˆ‚ˆ‹‰›ÙJKÉÝ\™Ù]Ý\IÏO‰ØÛÛ\[žWÜ™\]Y\Ý	Ë	Ý\™Ù]ÚY	ÏOŠ[
I™\VÉÚY	×WJNÂˆBˆHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ØÛÛ\[žWÛ›ÝYžNˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBŸB‚™[˜Ý[ÛˆØÛÛ\[žWØYZ[—Ý\Ù\—ÚYÊ
^Âˆ	ÛÛ™šYÝ\™YWØÛÛ\[žWÜÙ][™×ÙÙ]
	Û›ÝYšXØ][Û—ØYZ[—Ý\Ù\—ÚYÉË×JNÂˆYŠ\×Ø\œ˜^J	ÛÛ™šYÝ\™Y
H	‰ˆÛÝ[
	ÛÛ™šYÝ\™Y
JH™]\›ˆ\œ˜^WÝ˜[Y\Ê\œ˜^WÝ[š\]YJ\œ˜^WÛX\
	Ú[˜[	Ë	ÛÛ™šYÝ\™Y
JJNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕKšY”“ÓH\Ù\œÈH“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYÒT‘HK˜XÝ]™OLHS‘‹š\×ØYZ[LHÔ‘Tˆ–H‹›]™[TÐËKšYŠNÂˆ™]\›ˆ\œ˜^WÝ˜[Y\Ê\œ˜^WÝ[š\]YJ\œ˜^WÛX\
›Š	
OOŠ[
IÉÚY	×K	›ÝÜÊJJNÂŸB™[˜Ý[ÛˆØÛÛ\[žWÛ›ÝYžWØYZ[œÊ	™\K	]K	›ÙOIÉË	]OV×J^ÂˆYŠØÛÛ\[žWÜÙ][™×ÙÙ]
	Û›ÝYžWØYZ[œÉËYJOOOY˜[ÙJH™]\›ŽÂˆ	YÏWØÛÛ\[žWØYZ[—Ý\Ù\—ÚYÊ
NÈYŠIYÊH™]\›ŽÂˆžHÈ\ÚŽ››ÝYžJ	YË	]Kš[J	›ÙJKÉÝ\IÏO‰ØÛÛ\[žWÜ™\]Y\Ý	Ë	Ü™\]Y\ÝÚY	ÏOŠ[
I™\VÉÚY	×K	Ý˜XÚÚ[™×ØÛÙIÏO‰™\VÉÝ˜XÚÚ[™×ØÛÙI×OÏÉÉ×JÉ]JNÈBˆØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ØÛÛ\[žWØYZ[—Û›ÝYžNˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBŸB™[˜Ý[ÛˆØÛÛ\[žWÜÝ]\×Ý]J	Ý]\Ê^Âˆ	OVÉÙ˜Y	ÏO‰öo¶ã6-8 #6a¶b6ã6,ÉË	ÙØÝ[Y[×Ü[™[™ÉÏO‰ö+ö,H6)öa¶*¶.6)ö,H6av+ö)ö,vªIË	Ü^[Y[Ü[™[™ÉÏO‰ö+ö,H6)öa¶*¶.6)ö,H6o¶,v+ö)ö+¶*‰Ë	Ü[™[™×Ü™]šY]ÉÏO‰ö+ö,H6)öa¶*¶.6)ö,H6*6,v,v,öã	Ë	Û™YY×ØÛÜœ™XÝ[Û‰ÏO‰öa¶ã6)ö,¶ava¶+È6)ö-va6)ö+IË	Ø\›Ý™Y	ÏO‰ö*¶(öã6ã6+ö-6+öaÉË	Ü™Z™XÝY	ÏO‰ö,v+ö-6+öaÉË	ØÛÛ\]Y	ÏO‰ö*¶ªvavã6a8 #6-6+öaÉË	ØØ[˜Ù[Y	ÏO‰öa6.¶b6-6+öaÉ×NÂˆ™]\›ˆ	VÉÝ]\×OÏÉÝ]\ÎÂŸB™[˜Ý[ÛˆØÛÛ\[žWØ\WÙYWÙ]J	™\]Y\ÝY	XY[™Q^\Ê^Âˆ	^\Ï[X^
K
[
IXY[™Q^\ÊNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑUYWØ]QUWÐQ
Ü™X]YØ]S•T•SÈVJK\ÝÜÝ]\×Ø]PÓÐSTÐÑJ\ÝÜÝ]\×Ø]Ü™X]YØ]
HÒT‘HYOÈ‹É^\Ë
[
I™\]Y\ÝYJNÂŸB‚™[˜Ý[ÛˆØÛÛ\[žWÚ[XYÙWÜ]X[]J	š[‹	ØÝ[Y[\OIÉË	ÛY[Y]OV×J^Âˆ	Ý]VÉÜØÛÜ™IÏOŒL	ÜÝ]\ÉÏO‰ÛÚÉË	ÝØ\›š[™ÜÉÏO–×K	ÝÚY	ÏOŒ	ÚZYÚ	ÏOŒ	ØœšYÚ™\ÜÉÏO›[	ØÛÛ˜\Ý	ÏO›[	ÜÚ\œ™\ÜÉÏO›[	ÙÛ\™WÜ\˜Ù[	ÏOŒ	Ù\š×Ü\˜Ù[	ÏOŒ	ÙYÙWØÛÝ™\˜YÙIÏO›[	ÛZÙ[WÜØÜ™Y[œÚÝ	ÏO™˜[ÙK	ÛÜšY[][Û‰ÏO‰Ý[šÛ›ÝÛ‰Ë	ØÚXÚÜÉÏO–×WNÂˆYŠY[˜Ý[Û—Ù^\ÝÊ	Ú[XYÙXÜ™X]Yœ›Û\Ýš[™ÉÊJHÈ	Ý]ÉÝØ\›š[™ÜÉ×V×OIö*6,v,v,öã6ªvã6`vã6*ˆ6*¶-vb6ã6,H6,vb6ã6,ö,vb6,H6`v.v)öa6a¶ã6,ö*‰ÎÈ	Ý]ÉØÚXÚÜÉ×VÉÜÙ\™\—ÙÙ	×OY˜[ÙNÈ™]\›ˆ	Ý]ÈBˆ	[OP[XYÙXÜ™X]Yœ›Û\Ýš[™Ê	š[ŠNÈYŠI[J^ÉÝ]ÉÜØÛÜ™I×OLÉÝ]ÉÜÝ]\É×OIÚ[˜[Y	ÎÉÝ]ÉÝØ\›š[™ÜÉ×V×OIö*¶-vb6ã6,H6`¶)ö*6a6o¶,v+ö)ö,¶-6a¶ã6,ö*‰ÎÜ™]\›ˆ	Ý]ßBˆ	ÏZ[XYÙ\Þ
	[JNÉZ[XYÙ\ÞJ	[JNÉÝ]ÉÝÚY	×OIÎÉÝ]ÉÚZYÚ	×OIÉÝ]ÉÛÜšY[][Û‰×OIÏIÉÛ[™ØØ\IÎ‰ÜÜ˜Z]	ÎÂˆ	Z[•Ï[X^
Ì
[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	Ü]X[]WÛZ[—ÝÚY	ËLŒ
JNÂˆ	Z[’[X^
L
[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	Ü]X[]WÛZ[—ÚZYÚ	Ë
JNÂˆYŠ	Ï	Z[•ß		Z[’
^ÉÝ]ÉÜØÛÜ™I×KOLÌÉÝ]ÉÝØ\›š[™ÜÉ×V×OIö,v,¶b6a6b6-6aˆ6*¶-vb6ã6,H6ªvav*¶,H6)ö,ˆ6+v+È6av+6)ö,ˆ6)ö,ö*‰ÎÉÝ]ÉØÚXÚÜÉ×VÉÜ™\ÛÛ][Û‰×OY˜[ÙNßY[Ù^ÉÝ]ÉØÚXÚÜÉ×VÉÜ™\ÛÛ][Û‰×O]YNßBˆ	Ø[\OMÉ[XZ[XYÙXÜ™X]]YXÛÛÜŠ	Ø[\K	Ø[\JNÚ[XYÙXÛÜ\™\Ø[\Y
	[X‹	[K	Ø[\K	Ø[\K	Ë	
NÂˆ	˜[ÏV×NÉYÙ\ÏV×NÉÝ[OLÉÝ[LLÉÛ\™OLÉ\šÏLÉ›Ü™\‘YÙ\ÏLÉ›Ü™\ÛÝ[LÂˆ›ÜŠ	OLÉO	Ø[\NÉJÊÊH›ÜŠ	LÉ	Ø[\NÉ
ÊÊ^Âˆ	ÏZ[XYÙXÛÛÜ˜]
	[X‹		JNÉJ	ÏŒMŠIŒMNÉÏJ	ÏŽ
IŒMNÉIÉŒMNÉJ[
\›Ý[™
ŒŽNJ‰ŠËNÊ‰ÊËŒLM
‰ŠNÉ˜[ÖÉWVÉOIŽÉÝ[JÏIŽÉÝ[LŠÏIŠ‰ŽÂˆYŠ	LJIÛ\™JÊÎÈYŠ	LJI\šÊÊÎÂˆYŠ	Œ
^ÉXXœÊ	‹I˜[ÖÉWVÉLWJNÉYÙ\Ö×OIÚYŠ	_	‰Ø[\KM_	O_	O‰Ø[\KMJ^É›Ü™\‘YÙ\ÊÏIÉ›Ü™\ÛÝ[
ÊÎß_BˆYŠ	OŒ
^ÉXXœÊ	‹I˜[ÖÉKLWVÉJNÉYÙ\Ö×OIÚYŠ	_	‰Ø[\KM_	O_	O‰Ø[\KMJ^É›Ü™\‘YÙ\ÊÏIÉ›Ü™\ÛÝ[
ÊÎß_BˆBˆ	IØ[\J‰Ø[\NÉYX[IÝ[KÉŽÉ˜\šX[˜ÙO[X^
	Ý[L‹É‹IYX[Š‰YX[ŠNÉÛÛ˜\Ý\Ü\
	˜\šX[˜ÙJNÉÚ\œXÛÝ[
	YÙ\ÊOØ\œ˜^WÜÝ[J	YÙ\ÊKØÛÝ[
	YÙ\ÊNŒÂˆ	Û\™TÝ\›Ý[™
	Û\™JŒLÉ‹JNÉ\šÔÝ\›Ý[™
	\šÊŒLÉ‹JNÉYÙPÛÝ™\˜YÙOI›Ü™\ÛÝ[Ü›Ý[™
	›Ü™\‘YÙ\ËÉ›Ü™\ÛÝ[JNŒÂˆ	Ý]ÉØœšYÚ™\ÜÉ×O\›Ý[™
	YX[‹JNÉÝ]ÉØÛÛ˜\Ý	×O\›Ý[™
	ÛÛ˜\ÝJNÉÝ]ÉÜÚ\œ™\ÜÉ×O\›Ý[™
	Ú\œJNÉÝ]ÉÙÛ\™WÜ\˜Ù[	×OIÛ\™TÝÉÝ]ÉÙ\š×Ü\˜Ù[	×OI\šÔÝÉÝ]ÉÙYÙWØÛÝ™\˜YÙI×OIYÙPÛÝ™\˜YÙNÂˆYŠ	YX[J^ÉÝ]ÉÜØÛÜ™I×KOLNÉÝ]ÉÝØ\›š[™ÜÉ×V×OIö*¶-vb6ã6,H6*6,öã6)ö,H6*¶)ö,vã6ªH6)ö,ö*‰ÎÉÝ]ÉØÚXÚÜÉ×VÉÛYÚ[™É×OY˜[ÙNßBˆ[ÙZYŠ	YX[ŒŒJ^ÉÝ]ÉÜØÛÜ™I×KOLNÉÝ]ÉÝØ\›š[™ÜÉ×V×OIö*¶-vb6ã6,H6*6ã6-6)ö,ˆ6+v+È6,vb6-6aˆ6)ö,ö*‰ÎÉÝ]ÉØÚXÚÜÉ×VÉÛYÚ[™É×OY˜[ÙNßY[Ù^ÉÝ]ÉØÚXÚÜÉ×VÉÛYÚ[™É×O]YNßBˆYŠ	Û\™TÝŒLŠ^ÉÝ]ÉÜØÛÜ™I×KOLNÉÝ]ÉÝØ\›š[™ÜÉ×V×OIö*6)ö,¶*¶)ö*6a¶b6,H6ã6)È6,ö`vã6+öã6-6+öã6+È6,vb6ã6av+ö,vªH6+öã6+öaÈ6avã8 #6-6b6+ÉÎÉÝ]ÉØÚXÚÜÉ×VÉÙÛ\™I×OY˜[ÙNßY[Ù^ÉÝ]ÉØÚXÚÜÉ×VÉÙÛ\™I×O]YNßBˆYŠ	\šÔÝŒN
^ÉÝ]ÉÜØÛÜ™I×KOLLŽÉÝ]ÉÝØ\›š[™ÜÉ×V×OIö,ö)öã6aÈ6ã6)È6a¶)ö+vã6aÈ6*6,öã6)ö,H6*¶)ö,vã6ªH6+ö,H6*¶-vb6ã6,H6,¶ã6)ö+È6)ö,ö*‰ÎÉÝ]ÉØÚXÚÜÉ×VÉÜÚYÝÉ×OY˜[ÙNßY[Ù^ÉÝ]ÉØÚXÚÜÉ×VÉÜÚYÝÉ×O]YNßBˆYŠ	ÛÛ˜\ÝŒŠ^ÉÝ]ÉÜØÛÜ™I×KOLNÉÝ]ÉÝØ\›š[™ÜÉ×V×OIöªva¶*¶,v)ö,ö*ˆ6*¶-vb6ã6,H6o¶)öã6ã6aˆ6)ö,ö*‰ÎÉÝ]ÉØÚXÚÜÉ×VÉØÛÛ˜\Ý	×OY˜[ÙNßY[Ù^ÉÝ]ÉØÚXÚÜÉ×VÉØÛÛ˜\Ý	×O]YNßBˆYŠ	Ú\œLJ^ÉÝ]ÉÜØÛÜ™I×KOLÌÉÝ]ÉÝØ\›š[™ÜÉ×V×OIö*¶-vb6ã6,H6)ö+v*¶av)öa6)öbÈ6*¶)ö,H6)ö,ö*‰ÎÉÝ]ÉØÚXÚÜÉ×VÉÜÚ\œ™\ÜÉ×OY˜[ÙNßY[Ù^ÉÝ]ÉØÚXÚÜÉ×VÉÜÚ\œ™\ÜÉ×O]YNßBˆ	˜][ÏIÊ	ËÉ
NŒÂˆYŠ	ØÝ[Y[\HOOIÜÜ˜Z]ÜÝÉÈ	‰ˆ
	˜][ÏŽ	˜][ÏŒ‹
J^ÉÝ]ÉÜØÛÜ™I×KOLLŽÉÝ]ÉÝØ\›š[™ÜÉ×V×OIöa¶,ö*6*ˆ6)ö*6.v)ö+È6*¶-vb6ã6,H6.¶ã6,v.v)ö+öã6)ö,ö*¶&È6+vb6)ö-6ã6,v)È6ªv,v)öoˆ6ªva¶ã6+ÉÎÉÝ]ÉØÚXÚÜÉ×VÉØ\ÜXÝ	×OY˜[ÙNßY[Ù^ÉÝ]ÉØÚXÚÜÉ×VÉØ\ÜXÝ	×O]YNßBˆYŠ	ØÝ[Y[\OOOIÜÜ˜Z]ÜÝÉÈ	‰ˆ
	˜][Ï_	˜][ÏŒKŒJJ^ÉÝ]ÉÜØÛÜ™I×KOLMNÉÝ]ÉÝØ\›š[™ÜÉ×V×OIöªv)ö+ö,H6.vªv,È6o¶,v,öa¶a6ã6ava¶)ö,ö*6a¶ã6,ö*‰ÎÉÝ]ÉØÚXÚÜÉ×VÉØ\ÜXÝ	×OY˜[ÙNßBˆYŠ	ØÝ[Y[\HOOIÜÜ˜Z]ÜÝÉÈ	‰ˆ	YÙPÛÝ™\˜YÙOJ^ÉÝ]ÉÜØÛÜ™I×KOLLÉÝ]ÉÝØ\›š[™ÜÉ×V×OIöav+ö,vªH6)ö+v*¶av)öa6)öbÈ6*¶av)öaH6ªv)ö+ö,H6,v)È6o¶b6-6-6a¶+ö)ö+öaÈ6ã6)È6+v)ö-6ã6aÈ6)ö-¶)ö`vã6+ö)ö,v+ÉÎÉÝ]ÉØÚXÚÜÉ×VÉØÜ›ÜØÛÝ™\˜YÙI×OY˜[ÙNßY[Ù^ÉÝ]ÉØÚXÚÜÉ×VÉØÜ›ÜØÛÝ™\˜YÙI×O]YNßBˆ	ÛÝ\˜ÙO\ÝÛÝÙ\Š
Ýš[™ÊJ	ÛY[Y]VÉØØ\\™WÜÛÝ\˜ÙI×OÏÉÛY[Y]VÉÜÛÝ\˜ÙI×OÏÉÉÊJNÂˆ	\ÐÛÛ[[Û”ØÜ™Y[Z[—Ø\œ˜^J	Ë‰Þ	Ë‰ÉÌLNLŒ	Ë	ÌL	Ë	ÌMMŒ	Ë	ÍÌŒLŽ	Ë	ÌLŒÍ	Ë	ÌLMÌLÌ‰Ë	ÌLŽLÎM‰×KYJNÂˆYŠ	ÛÝ\˜ÙOOOIÛXœ˜\žIÈ	‰ˆ
	\ÐÛÛ[[Û”ØÜ™Y[ˆ
Y[\J	ÛY[Y]VÉÚ\×ÜØÜ™Y[œÚÝ	×JJJJ^Âˆ	Ý]ÉÛZÙ[WÜØÜ™Y[œÚÝ	×O]YNÉÝ]ÉÜØÛÜ™I×KOLŒÉÝ]ÉÝØ\›š[™ÜÉ×V×OIö*¶-vb6ã6,H6)ö+v*¶av)öa6)öbÈ6)ö,öªv,vã6a¸ #6-6)ö*ˆ6)ö,ö*¶&È6)ö,ˆ6)ö-va6av+ö,vªH6.vªv,È6*6«öã6,vã6+ÉÎÉÝ]ÉØÚXÚÜÉ×VÉÛÜšYÚ[˜[ØØ\\™I×OY˜[ÙNÂˆH[ÙH	Ý]ÉØÚXÚÜÉ×VÉÛÜšYÚ[˜[ØØ\\™I×O]YNÂˆ	Ü›ÜIÛY[Y]VÉØÜ›Ü	×OÏÉÛY[Y]NÂˆYŠ\×Ø\œ˜^J	Ü›Ü
H	‰ˆ\ÜÙ]
	Ü›ÜÉÛY	×K	Ü›ÜÉÜšYÚ	×K	Ü›ÜÉÝÜ	×K	Ü›ÜÉØ›ÝÛI×JJ^Âˆ	š[OJ›Ø]
IÜ›ÜÉÛY	×JÊ›Ø]
IÜ›ÜÉÜšYÚ	×JÊ›Ø]
IÜ›ÜÉÝÜ	×JÊ›Ø]
IÜ›ÜÉØ›ÝÛI×NÂˆYŠ	š[O	‰ˆ	ØÝ[Y[\HOOIÜÜ˜Z]ÜÝÉÊ^ÉÝ]ÉÜØÛÜ™I×KOMNÉÝ]ÉÝØ\›š[™ÜÉ×V×OIöªv,v)öoˆ6*¶-vb6ã6,H6*6,öã6)ö,H6ªvaH6)ö,ö*¶&È6+v)ö-6ã6aø #6aö)öã6)ö-¶)ö`vã6,v)È6*6,v,v,öã6ªva¶ã6+ÉÎßBˆBˆ	Ý]ÉÜØÛÜ™I×O[X^
Z[ŠL
[
IÝ]ÉÜØÛÜ™I×JJNÂˆ	ÛÛÙ[X^
LZ[ŠMK
[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	Ü]X[]WÙÛÛÙÜØÛÜ™IËÌ
JJNÂˆ	™]šY]Ï[X^
ŒZ[Š	ÛÛÙLK
[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	Ü]X[]WÜ™]šY]×ÜØÛÜ™IËJJJNÂˆ	Ý]ÉÜÝ]\É×OIÝ]ÉÜØÛÜ™I×OIÛÛÙÉÛÚÉÎŠ	Ý]ÉÜØÛÜ™I×OI™]šY]ÏÉÝØ\›š[™ÉÎ‰ÜÛÜ‰ÊNÂˆ[XYÙY\Ý›ÞJ	[XŠNÚ[XYÙY\Ý›ÞJ	[JNÜ™]\›ˆ	Ý]ÂŸB™[˜Ý[ÛˆØÛÛ\[žWÜ™XYÝ\ØYØž]\Ê	˜[YJ^ÂˆYŠ	˜[YH[œÝ[˜Ù[ÙˆÚ]X\•\ØYYœYÊ\™]\›ˆš[WÙÙ]ØÛÛ[Ê	˜[YKO™š[J
VÉÝ\Û˜[YI×JNÂˆYŠZ\×ÜÝš[™Ê	˜[YJJ\™]\›ˆ˜[ÙNÂˆ	]O\Ý—ØÛÛZ[œÊ	˜[YK	Ë	ÊOÙ^ÙJ	Ë	Ë	˜[YKŠVÌWN‰˜[YNÂˆ™]\›ˆ˜\ÙMÙXÛÙJ	]KYJNÈËÈÛÛY[È[™ˆÛÛ\]Xš[]HÛ›BŸB™[˜Ý[ÛˆØÛÛ\[žWÝ˜[Y]WÚ[XYÙWÜ^[ØY
	˜\ÙM	ØÝ[Y[\OIÉË	ÛY[Y]OV×J^Âˆ	š[WØÛÛ\[žWÜ™XYÝ\ØYØž]\Ê	˜\ÙM
NÂˆYŠ	š[OOY˜[Ù_	š[OOIÉÊHŽ™\œ›ÜŠ	ö*¶-vb6ã6,H6av.v*¶*6,H6)ö,v,ö)öa6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆ	šO[™]Èš[™›Ê’SRS‘“×ÓRSQWÕTJNÉZ[YOIšKO˜Y™™\Š	š[ŠOÎ‰Ø\XØ][Û‹ÛØÝ]\Ý™X[IÎÂˆYŠZ[—Ø\œ˜^J	Z[YKÉÚ[XYÙKÚœYÉË	Ú[XYÙKÜ™ÉË	Ú[XYÙKÝÙXœ	×KYJJH™]\›ˆÉÜ]X[]IÏO–ÉÜØÛÜ™IÏOŒL	ÜÝ]\ÉÏO‰ÛÚÉË	ÝØ\›š[™ÜÉÏO–×WK	ÛZ[YWÝ\IÏO‰Z[YK	ÜÚLM‰ÏOš\Ú
	ÜÚLM‰Ë	š[ŠK	ÜÚ^™IÏOœÝ›[Š	š[ŠWNÂˆ™]\›ˆÉÜ]X[]IÏO—ØÛÛ\[žWÚ[XYÙWÜ]X[]J	š[‹	ØÝ[Y[\K\×Ø\œ˜^J	ÛY[Y]JOÉÛY[Y]N–×JK	ÛZ[YWÝ\IÏO‰Z[YK	ÜÚLM‰ÏOš\Ú
	ÜÚLM‰Ë	š[ŠK	ÜÚ^™IÏOœÝ›[Š	š[ŠWNÂŸB™[˜Ý[ÛˆØÛÛ\[žWÜ›ØÙ\ÜÙYÚ[XYÙJ	š[‹	Z[YK	X^ÚYLŒŒ	]X[]ON
^ÂˆYŠY[˜Ý[Û—Ù^\ÝÊ	Ú[XYÙXÜ™X]Yœ›Û\Ýš[™ÉÊJH™]\›ˆÉØš[‰ÏO‰š[‹	ÛZ[YIÏO‰Z[YK	Ù^	ÏO‰Z[YOOOIÚ[XYÙKÜ™ÉÏÉÜ™ÉÎ‰ÚœÉ×NÂˆ	[OP[XYÙXÜ™X]Yœ›Û\Ýš[™Ê	š[ŠNÚYŠI[J\™]\›ˆÉØš[‰ÏO‰š[‹	ÛZ[YIÏO‰Z[YK	Ù^	ÏO‰Z[YOOOIÚ[XYÙKÜ™ÉÏÉÜ™ÉÎ‰ÚœÉ×NÂˆ	ÏZ[XYÙ\Þ
	[JNÉZ[XYÙ\ÞJ	[JNÉÏ[Z[Š	X^ÚY	ÊNÉš[X^
K
[
\›Ý[™
	
‰ËÛX^
K	ÊJJNÂˆ	ÝZ[XYÙXÜ™X]]YXÛÛÜŠ	Ë	š
NÉÚ]OZ[XYÙXÛÛÜ˜[ØØ]J	ÝMKMKMJNÚ[XYÙYš[
	Ý	Ú]JNÚ[XYÙXÛÜ\™\Ø[\Y
	Ý	[K	Ë	š	Ë	
NÂˆØ—ÜÝ\

NÚ[XYÙZœYÊ	Ý[X^
ŒZ[ŠMK	]X[]JJJNÉÝ][Ø—ÙÙ]ØÛX[Š
NÚ[XYÙY\Ý›ÞJ	Ý
NÚ[XYÙY\Ý›ÞJ	[JNÂˆ™]\›ˆÉØš[‰ÏO‰Ý]Î‰š[‹	ÛZ[YIÏO‰Ú[XYÙKÚœYÉË	Ù^	ÏO‰ÚœÉË	ÝÚY	ÏO‰Ë	ÚZYÚ	ÏO‰šNÂŸB‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÝ˜[Y]KYØÝ[Y[	Ë[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÛÚÉÏOYK	ØXØÙ\Y	ÏOYK	Ü]X[]IÏO›[	ØÚXÚÜ×Ù\ØX›Y	ÏOYWNÈK˜[ÙKNJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žKYØÝ[Y[Ø[˜[^™IË[˜Ý[ÛŠ		‹	J^Âˆ	ØÏ]š[J
Ýš[™ÊJ	–ÉÙØÝ[Y[Ý\I×OÏÉÉÊJNÚYŠ	ØÏOOIÉÊRŽ™\œ›ÜŠ	öa¶b6.H6av+ö,vªH6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ™]\›ˆÉÛÚÉÏOYWJ×ØÛÛ\[žWÝ˜[Y]WÚ[XYÙWÜ^[ØY
	–ÉÙš[WØ˜\ÙM	×OÏÉÉË	ØË	–ÉØÛY[ÛY]I×OÏÖ×JNÂŸK˜[ÙKNJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žKYØÝ[Y[Ý˜[Y]IË[˜Ý[ÛŠ		‹	J^Âˆ	ØÏ]š[J
Ýš[™ÊJ	–ÉÙØÝ[Y[Ý\I×OÏÉÉÊJNÚYŠ	ØÏOOIÉÊRŽ™\œ›ÜŠ	öa¶b6.H6av+ö,vªH6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ	WØÛÛ\[žWÝ˜[Y]WÚ[XYÙWÜ^[ØY
	–ÉÙš[WØ˜\ÙM	×OÏÉÉË	ØË	–ÉØÛY[ÛY]I×OÏÖ×JNÉZ[[X^
ŒZ[ŠMK
[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	Ü]X[]WÛZ[—ÜØÛÜ™IËMJJJNÂˆ™]\›ˆÉÛÚÉÏOYK	ØXØÙ\Y	ÏOŠ
	–ÉÜ]X[]I×VÉÜØÛÜ™I×OÏÌ
OIZ[ŠK	ÛZ[š[][WÜØÛÜ™IÏO‰Z[—JÉŽÂŸK˜[ÙKNJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žKYØÝ[Y[Ù\XØ]KXÚXÚÉË[˜Ý[ÛŠ		‹	J^Âˆ	\Ú\ÝÛÝÙ\Šš[J
Ýš[™ÊJ	–ÉÜÚLM‰×OÏÉÉÊJJNÉ™\]Y\ÝYJ[
J	–ÉÜ™\]Y\ÝÚY	×OÏÌ
NÂˆYŠ\™Y×ÛX]Ú
	Ë×–ØKYŒNW^ÍIÉË	\Ú
JRŽ™\œ›ÜŠ	öaö-6*¶-vb6ã6,H6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆ	›ÝÏQŽŽ›Û™J”ÑSPÕ‹šY‹œ™\]Y\ÝÚY‹™ØÝ[Y[Ý\K‹˜Ü™X]YØ]”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\Èˆ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÈˆÓˆ‹šYY‹œ™\]Y\ÝÚYÒT‘H‹œÚLMOÈS‘‹\Ù\—ÚYOÈ‹Š	™\]Y\ÝYÉÐS‘‹œ™\]Y\ÝÚYÈ	Î‰ÉÊKˆ“Ô‘Tˆ–H‹šYTÐÈSRUH‹	™\]Y\ÝYÖÉ\Ú
[
IVÉÚY	×K	™\]Y\ÝYN–É\Ú
[
IVÉÚY	×WJNÂˆ™]\›ˆÉÛÚÉÏOYK	Ù\XØ]IÏOŠ›ÛÛ
I›ÝË	ÛX]Ú	ÏO‰›ÝÏÎ›[NÂŸK˜[ÙKNJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žKYØÝ[Y[Ùš[˜[^™IË[˜Ý[ÛŠ		‹	J^Âˆ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y

[
J	–ÉÜ™\]Y\ÝÚY	×OÏÌ
K	K˜[ÙJNÉØÜÏWØÛÛ\[žWÜ™\]Z\™YÙØÜ×ÜÝ]J	™\JNÂˆ	ÛÜV×NÈËÈ6ªva¶*¶,va6ªvã6`vã6*ˆ6*¶-v)öb6ã6,H6+v,6`H6-6+öaÈ6)ö,ö*‹‚ˆYŠIØÜÖÉØÛÛ\]I×JRŽ™\œ›ÜŠ	öav+ö)ö,vªH6)öa6,¶)öavã6ªv)öava6a¶ã6,ö*Žˆ	Ëš[\ÙJ	ö#	Ë	ØÜÖÉÛZ\ÜÚ[™É×JKŒŠNÂˆËÈ6*6,v,v,öã6ªvã6`vã6*ˆ6*¶-v)öb6ã6,H6*6a¶)È6*6aÈ6*¶a¶.6ã6aH6,ö)öav)öa¶aÈ6+v,6`H6-6+öaÈ6)ö,ö*‹‚ˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑUÝ]\ÏRQŠ[[Ý[Œ	Ü^[Y[Ü[™[™ÉË	Ü[™[™×Ü™]šY]ÉÊHÒT‘HYOÈ‹Ê[
I™\VÉÚY	×WJNÂˆØÛÛ\[žWÛÙÊ
[
I™\VÉÚY	×K
[
IVÉÚY	×K	ÙØÝ[Y[×Ùš[˜[^™Y	Ë	öav+ö)ö,vªH6)ö,ˆ6a¶.6,H6ªvã6`vã6*ˆ6a¶aö)öã6ã6-6+öa¶+ÉËÉÜÛÜ—ØÛÝ[	ÏO˜ÛÝ[
	ÛÜŠWJNÂˆ™]\›ˆÉÛÚÉÏOYK	ÜÝ]\ÉÏOŠ[
I™\VÉØ[[Ý[	×OŒÉÜ^[Y[Ü[™[™ÉÎ‰Ü[™[™×Ü™]šY]ÉË	Ü]X[]WÚ\ÜÝY\ÉÏO–×WNÂŸK˜[ÙKNJNÂ‚‚™[˜Ý[ÛˆØÛÛ\[žWØ˜[WÜ^[Y[ÜÝ\ÝÚÙ[Š	^[Y[
^Âˆ™]\›ˆ	Ü^WÉËŠ[
I^[Y[ÉÚY	×K‰×ÉËœÝXœÝŠ\Ú
	ÜÚLM‰Ë
Ýš[™ÊI^[Y[ÉÚ[›ÚXÙWÜ^[ØY	×JKLŠNÂŸB™[˜Ý[ÛˆØÛÛ\[žWØ˜[WØ›ÝÛ[šÊ	Ý\ÚÙ[IÉÊ^Âˆ	[šÏ]š[J
Ýš[™ÊWØÛÛ\[žWÜÙ][™×ÙÙ]
	Ø˜[WØ›ÝÛ[šÉË	ÉÊJNÂˆYŠ	[šÏOOIÉÊ^Âˆž^ÉQŽŽ›Û™J”ÑSPÕ˜[YH”“ÓH\ÜÙ][™ÜÈÒT‘HÙ^XIØ˜[WØ›ÝÛ[šÉÈŠNÈYŠ	ŠI[šÏJÝš[™ÊJœÛÛ—ÙXÛÙJ	–ÉÝ˜[YI×KYJOÎ‰ÉÊNßXØ]Ú
›ÝØX›H	J^ßBˆBˆYŠ	[šÏOOIÉÈ	Ý\ÚÙ[OOIÉÊH™]\›ˆ	[šÎÂˆ	Ù\\Ý—ØÛÛZ[œÊ	[šË	ÏÉÊOÉÉ‰Î‰ÏÉÎÂˆ™]\›ˆ	[šË‰Ù\‰ÜÝ\IËœ˜]Ý\›[˜ÛÙJ	Ý\ÚÙ[ŠNÂŸB‚™[˜Ý[ÛˆØÛÛ\[žWÜ^[Y[Û[š×ÛY\ÜØYÙJ	^[Y[	›Ý[šÊ^Âˆ	[[Ý[[[X™\—Ù›Ü›X]

[
J	^[Y[ÉØ[[Ý[	×OÏÌ
JNÂˆ™]\›ˆ¶a6ã6a¶ªH6o¶,v+ö)ö+¶*ˆ6ªvã6`H6o¶b6a6*6a6a×¶+ö,v+¶b6)ö,ö*Žˆ‹Š	^[Y[ÉÜ™\]Y\ÝÝ]I×OÏÉÉÊKˆ—¶ªv+È6,vaö«öã6,vãˆ‹Š	^[Y[ÉÜ™\]Y\ÝÝ˜XÚÚ[™É×OÏÉÉÊKˆ—¶av*6a6.ŽˆÉ[[Ý[H6,vã6)öažÉ›Ý[šßHŽÂŸB™[˜Ý[ÛˆØÛÛ\[žWÙ[]™\—Ü^[Y[Û[šÊ	^[Y[	›Ý[šË	Ú[›™[IØ›Ý	Ë	XÝÜ’Y[[
^Âˆ	Ý]VÉÜÛ\ÉÏO™˜[ÙK	Ø˜[IÏO™˜[ÙK	Ù\œ›ÜœÉÏO–×WNÂˆYŠI^[Y[	›Ý[šÏOOIÉÊH™]\›ˆ	Ý]Âˆ	\ÙÏWØÛÛ\[žWÜ^[Y[Û[š×ÛY\ÜØYÙJ	^[Y[	›Ý[šÊNÂˆ	\ÜQŽŽ›Û™J”ÑSPÕÛ™H”“ÓH\Ù\œÈÒT‘HYOÈ‹Ê[
I^[Y[ÉÝ\Ù\—ÚY	×WJNÂˆYŠ[—Ø\œ˜^J	Ú[›™[ÉÜÛ\ÉË	Ø›Ý	×KYJJ^Âˆž^ÂˆYŠY[\J	\Ü–ÉÜÛ™I×JH	‰ˆÛ\ÎŽš\Ñ[˜X›Y

J^È	TÛ\ÎŽœÙ[™
É\Ü–ÉÜÛ™I×WK	\ÙË	ØÛÛ\[žWÜ^[Y[Û[šÉË	XÝÜ’Y
NÈ	Ý]ÉÜÛ\É×OHY[\J	–ÉÛÚÉ×J_	OO]YNÈBˆ[ÙH	Ý]ÉÙ\œ›ÜœÉ×V×OIö)ö,v,ö)öa6o¶ã6)öavªH6(¶av)ö+öaÈ6a¶ã6,ö*‰ÎÂˆXØ]Ú
›ÝØX›H	J^È	Ý]ÉÙ\œ›ÜœÉ×V×OIöo¶ã6)öavªNˆ	Ë‰KO™Ù]Y\ÜØYÙJ
NÈBˆBˆYŠ[—Ø\œ˜^J	Ú[›™[ÉØ˜[IË	Ø›Ý	×KYJJ^Âˆž^Âˆ	Ú]P˜[P›ÝŽ™š[™Ú]›Ü•\Ù\Š
[
I^[Y[ÉÝ\Ù\—ÚY	×JNÂˆYŠ	Ú]
^È	P˜[P›ÝŽœÙ[™Y\ÜØYÙJ	Ú]	\ÙËÉÝ\™Ù]Ý\IÏO‰ØÛÛ\[žWÜ™\]Y\ÝÜ^[Y[	Ë	Ý\™Ù]ÚY	ÏOŠ[
I^[Y[ÉÜ™\]Y\ÝÚY	×WJNÈ	Ý]ÉØ˜[I×OHY[\J	–ÉÛÚÉ×J_	OO]YNÈBˆ[ÙH	Ý]ÉÙ\œ›ÜœÉ×V×OIö+v,ö)ö*6*6a6aÈ6ªv)ö,v*6,H6av*¶-va6a¶ã6,ö*‰ÎÂˆXØ]Ú
›ÝØX›H	J^È	Ý]ÉÙ\œ›ÜœÉ×V×OIö*6a6aÎˆ	Ë‰KO™Ù]Y\ÜØYÙJ
NÈBˆBˆ™]\›ˆ	Ý]ÂŸB‚™[˜Ý[ÛˆØÛÛ\[žWØ˜[WÜÙ[™Ú[›ÚXÙWÙ›Ü—Ü^[Y[
	^[Y[	Ú]Y
^ÂˆYŠI^[Y[
H™]\›ˆÉÛÚÉÏO™˜[ÙK	Ù\œ›Ü‰ÏO‰Ü^[Y[Û›ÝÙ›Ý[™	×NÂˆ	›ÝšY\]š[J
Ýš[™ÊWØÛÛ\[žWÜÙ][™×ÙÙ]
	Ø˜[WÜ›ÝšY\—ÝÚÙ[‰Ë	ÉÊJNÂˆYŠ	›ÝšY\OOIÉÊH™]\›ˆÉÛÚÉÏO™˜[ÙK	Ù\œ›Ü‰ÏO‰Ü›ÝšY\—ÝÚÙ[—ÛZ\ÜÚ[™ÉË	Ù\ØÜš\[Û‰ÏO‰ö*¶b6ªvaˆ6o¶,v+ö)ö+¶*ˆ6ªvã6`H6o¶b6a6*6a6aÈ6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰×NÂˆYŠXÛ\Ü×Ù^\ÝÊ	Ð˜[P›Ý	Ê_P˜[P›ÝŽš\ÕÚÙ[Š
JH™]\›ˆÉÛÚÉÏO™˜[ÙK	Ù\œ›Ü‰ÏO‰Ø˜[WØ›ÝÝÚÙ[—ÛZ\ÜÚ[™ÉË	Ù\ØÜš\[Û‰ÏO‰ö*¶b6ªvaˆ6*6)ö,¶b6ã6*6a6aÈ6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰×NÂˆ	ÝÏJÝš[™ÊWØÛÛ\[žWÜÙ][™×ÙÙ]
	Ø˜[WÚ[›ÚXÙWÜÝ×Ý\›	Ë	ÉÊNÂˆ	™\ÏP˜[P›ÝŽœÙ[™[›ÚXÙJ
Ýš[™ÊIÚ]YX—ÜÝXœÝŠ
Ýš[™ÊI^[Y[ÉÜ™\]Y\ÝÝ]I×KÌŠK	öaö,¶ã6a¶aÈ6+ö,v+¶b6)ö,ö*ˆ	Ë‰^[Y[ÉÜ™\]Y\ÝÝ˜XÚÚ[™É×K‰È6+ö,H6,ö)öav)öa¶aÈ6+¶-öã6)ö,IË
Ýš[™ÊI^[Y[ÉÚ[›ÚXÙWÜ^[ØY	×K
[
I^[Y[ÉØ[[Ý[	×K	›ÝšY\‹	ÝËÊNÂˆYŠ[\J	™\ÖÉÛÚÉ×JJ^Âˆ	\œJÝš[™ÊJ	™\ÖÉÙ\ØÜš\[Û‰×OÏÉ™\ÖÉÙ\œ›Ü‰×OÏÉÚ[›ÚXÙWÜÙ[™Ù˜Z[Y	ÊNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑUÝ]\ÏIÙ˜Z[Y	Ë\ÝÙ\œ›ÜOË˜]×Ü^[ØYOÈÒT‘HYOÈ‹É\œ‹œÛÛ—Ù[˜ÛÙJ	™\Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
[
I^[Y[ÉÚY	×WJNÂˆ™]\›ˆ	™\ÎÂˆBˆ	Y\ÜØYÙRYI™\ÖÉÜ™\Ý[	×VÉÛY\ÜØYÙWÚY	×OÏÉ™\ÖÉÛY\ÜØYÙWÚY	×OÏÛ[ÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑUÝ]\ÏIÜ[™[™ÉË[›ÚXÙWÛY\ÜØYÙWÚYOË[›ÚXÙWÜÙ[Ø]S“ÕÊ
K\ÝÙ\œ›ÜS•S˜]×Ü^[ØYOÈÒT‘HYOÈ‹ÉY\ÜØYÙRYœÛÛ—Ù[˜ÛÙJ	™\Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
[
I^[Y[ÉÚY	×WJNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÛY]ÙIØ˜[WÝØ[]	Ë^[Y[ÜÝ]\ÏIÜ[™[™ÉËÝ]\ÏIÜ^[Y[Ü[™[™ÉÈÒT‘HYOÈ‹Ê[
I^[Y[ÉÜ™\]Y\ÝÚY	×WJNÂˆØÛÛ\[žWÛÙÊ
[
I^[Y[ÉÜ™\]Y\ÝÚY	×K
[
I^[Y[ÉÝ\Ù\—ÚY	×K	Ø˜[WÚ[›ÚXÙWÜÙ[	Ë	ö-vb6,v*¶+v,ö)ö*6*6a6aÈ6)ö,v,ö)öa6-6+ÉËÉÜ^[Y[ÚY	ÏOŠ[
I^[Y[ÉÚY	×K	ÛY\ÜØYÙWÚY	ÏO‰Y\ÜØYÙRYJNÂˆ™]\›ˆÉÛÚÉÏOYK	ÛY\ÜØYÙWÚY	ÏO‰Y\ÜØYÙRY	Ü™\ÜÛœÙIÏO‰™\×NÂŸB‚™[˜Ý[ÛˆØÛÛ\[žWÜ^[Y[ØžWÜ^[ØY
	^[ØY
^È™]\›ˆŽŽ›Û™J”ÑSPÕŠ‹‹\Ù\—ÚY‹œÝ]\È™\]Y\ÝÜÝ]\Ë‹œ^[Y[ÜÝ]\È™\]Y\ÝÜ^[Y[ÜÝ]\Ë‹˜XÚÚ[™×ØÛÙH™\]Y\ÝÝ˜XÚÚ[™Ë]H™\]Y\ÝÝ]H”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[È“ÒSˆÛÛ\[žWÜ™\]Y\ÝÈˆÓˆ‹šY\œ™\]Y\ÝÚY“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÓˆšY\‹œ™\]Y\ÝÝ\WÚYÒT‘Hš[›ÚXÙWÜ^[ØYOÈÔ‘Tˆ–HšYTÐÈSRUH‹ÊÝš[™ÊI^[ØYJNÈB‚™[˜Ý[ÛˆØÛÛ\[žWÜ^[Y[Ù[
	Y
^Âˆ™]\›ˆŽŽ›Û™J”ÑSPÕŠ‹‹\Ù\—ÚY‹œÝ]\È™\]Y\ÝÜÝ]\Ë‹œ^[Y[ÜÝ]\È™\]Y\ÝÜ^[Y[ÜÝ]\Ë‹˜XÚÚ[™×ØÛÙH™\]Y\ÝÝ˜XÚÚ[™Ë]H™\]Y\ÝÝ]H”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[È“ÒSˆÛÛ\[žWÜ™\]Y\ÝÈˆÓˆ‹šY\œ™\]Y\ÝÚY“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÓˆšY\‹œ™\]Y\ÝÝ\WÚYÒT‘HšYOÈ‹Ê[
IYJNÂŸB™[˜Ý[ÛˆØÛÛ\[žWÜ^[Y[ÛX\š×ÜZY
	^[Y[	ÜV×K	ÛÝ\˜ÙOIÝÙXšÛÚÉÊ^ÂˆYŠI^[Y[
H™]\›ˆ˜[ÙNÂˆ	œ™\ÚWØÛÛ\[žWÜ^[Y[Ù[

[
I^[Y[ÉÚY	×JNÂˆYŠIœ™\Ú
H™]\›ˆ˜[ÙNÂˆYŠ
	œ™\ÚÉÜÝ]\É×OÏÉÉÊOOOIÜZY	Ê^ÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÛY]ÙIØ˜[WÝØ[]	Ë^[Y[ÜÝ]\ÏIÜZY	ËÝ]\ÏRQŠÝ]\ÈSˆ
	Ù˜Y	Ë	ÙØÝ[Y[×Ü[™[™ÉË	Ü^[Y[Ü[™[™ÉÊK	Ü[™[™×Ü™]šY]ÉËÝ]\ÊK\]YØ]S“ÕÊ
HÒT‘HYOÈ‹Ê[
Iœ™\ÚÉÜ™\]Y\ÝÚY	×WJNÂˆ™]\›ˆYNÂˆBˆ	˜[œØXÝ[ÛJÝš[™ÊJ	ÜÉØ˜[WÜ^[Y[ØÚ\™ÙWÚY	×OÏÉÜÉÝ[YÜ˜[WÜ^[Y[ØÚ\™ÙWÚY	×OÏÉÜÉÜ^[Y[ØÚ\™ÙWÚY	×OÏÉÜÉÚY	×OÏÉœ™\ÚÉÝ˜[œØXÝ[Û—ÚY	×OÏÉÉÊNÂˆ	›ÝšY\JÝš[™ÊJ	ÜÉÜ›ÝšY\—Ü^[Y[ØÚ\™ÙWÚY	×OÏÉÜÉÜ›ÝšY\—ØÚ\™ÙWÚY	×OÏÉœ™\ÚÉÜ›ÝšY\—Ý˜[œØXÝ[Û—ÚY	×OÏÉÉÊNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑUÝ]\ÏIÜZY	Ë˜[œØXÝ[Û—ÚYOË›ÝšY\—Ý˜[œØXÝ[Û—ÚYOË[YÜ˜[WÜ^[Y[ØÚ\™ÙWÚYOË™\šYšYYØ]S“ÕÊ
K\ÝÙ\œ›ÜS•S˜]×Ü^[ØYOÈÒT‘HYOÈ‹É˜[œØXÝ[ÛÎ›[	›ÝšY\Î›[	˜[œØXÝ[ÛÎ›[œÛÛ—Ù[˜ÛÙJ	Ü”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
[
Iœ™\ÚÉÚY	×WJNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÛY]ÙIØ˜[WÝØ[]	Ë^[Y[ÜÝ]\ÏIÜZY	ËÝ]\ÏIÜ[™[™×Ü™]šY]ÉË\]YØ]S“ÕÊ
HÒT‘HYOÈ‹Ê[
Iœ™\ÚÉÜ™\]Y\ÝÚY	×WJNÂˆØÛÛ\[žWÛÙÊ
[
Iœ™\ÚÉÜ™\]Y\ÝÚY	×K
[
Iœ™\ÚÉÝ\Ù\—ÚY	×K	Ø˜[WÜ^[Y[ÜÝXØÙ\ÜÉË	öo¶,v+ö)ö+¶*ˆ6ªvã6`H6o¶b6a6*6a6aÈ6*6)È6avb6`v`¶ã6*ˆ6)öa¶+6)öaH6-6+ÉËÉÜ^[Y[ÚY	ÏOŠ[
Iœ™\ÚÉÚY	×K	Ü›ÝšY\—ØÚ\™ÙWÚY	ÏO‰›ÝšY\‹	ÜÛÝ\˜ÙIÏO‰ÛÝ\˜ÙWJNÂˆ™]\›ˆYNÂŸB™[˜Ý[ÛˆØÛÛ\[žWÜ^[Y[Ú[œ]Z\™J	^[Y[
^ÂˆYŠI^[Y[
H™]\›ˆÉÛÚÉÏO™˜[ÙK	Ù\œ›Ü‰ÏO‰Ü^[Y[Û›ÝÙ›Ý[™	×NÂˆ	]š[J
Ýš[™ÊJ	^[Y[ÉÜ›ÝšY\—Ý˜[œØXÝ[Û—ÚY	×OÏÉ^[Y[ÉÝ˜[œØXÝ[Û—ÚY	×OÏÉÉÊJNÂˆYŠ	OOIÉÊH™]\›ˆÉÛÚÉÏOYK	ÜÝ]\ÉÏOŠÝš[™ÊJ	^[Y[ÉÜÝ]\É×OÏÉÜ[™[™ÉÊK	Ú[œ]Z\™Y	ÏO™˜[ÙK	Ü™X\ÛÛ‰ÏO‰Ý˜[œØXÝ[Û—ÚYÛ›ÝØ]˜Z[X›I×NÂˆ	™\ÏP˜[P›ÝŽš[œ]Z\™U˜[œØXÝ[ÛŠ	
NÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑU[œ]Z\žWØÛÝ[PÓÐSTÐÑJ[œ]Z\žWØÛÝ[
JÌK\ÝÚ[œ]Z\™YØ]S“ÕÊ
K\ÝÙ\œ›ÜOË˜]×Ü^[ØYOÈÒT‘HYOÈ‹Ù[\J	™\ÖÉÛÚÉ×JOÊÝš[™ÊJ	™\ÖÉÙ\ØÜš\[Û‰×OÏÉ™\ÖÉÙ\œ›Ü‰×OÏÉÚ[œ]Z\žWÙ˜Z[Y	ÊN›[œÛÛ—Ù[˜ÛÙJ	™\Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
[
I^[Y[ÉÚY	×WJNÂˆ	]OI™\ÖÉÜ™\Ý[	×OÏÉ™\ÖÉÝ˜[œØXÝ[Û‰×OÏÉ™\ÎÂˆ	Ý]\Ï\ÝÛÝÙ\Š
Ýš[™ÊJ	]VÉÜÝ]\É×OÏÉÉÊJNÂˆYŠ	Ý]\ÏOOIÜZY	Ê^Âˆ	[[Ý[J[
J	]VÉØ[[Ý[	×OÏÉ^[Y[ÉØ[[Ý[	×JNÂˆYŠ	[[Ý[OOJ[
I^[Y[ÉØ[[Ý[	×JHØÛÛ\[žWÜ^[Y[ÛX\š×ÜZY
	^[Y[ÉÚY	ÏO‰	Ü›ÝšY\—Ü^[Y[ØÚ\™ÙWÚY	ÏO‰	Ú[œ]Z\žIÏO‰]WK	Ú[œ]Z\™U˜[œØXÝ[Û‰ÊNÂˆH[ÙZYŠ[—Ø\œ˜^J	Ý]\ËÉÙ˜Z[Y	Ë	Ü™Z™XÝY	×KYJJHÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑUÝ]\ÏOË\ÝÙ\œ›ÜOÈÒT‘HYOÈ‹ÉÝ]\Ë	öb6-¶.vã6*ˆ6*¶,v)öªva¶-6+ö,H6)ö,ö*¶.va6)öaNˆ	Ë‰Ý]\Ë
[
I^[Y[ÉÚY	×WJNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÜÝ]\ÏIÝ[œZY	ËÝ]\ÏIÜ^[Y[Ü[™[™ÉÈÒT‘HYOÈ‹Ê[
I^[Y[ÉÜ™\]Y\ÝÚY	×WJNÂˆBˆ™]\›ˆÉÛÚÉÏOˆY[\J	™\ÖÉÛÚÉ×JK	ÜÝ]\ÉÏO‰Ý]\ÏÎŠ	^[Y[ÉÜÝ]\É×OÏÉÜ[™[™ÉÊK	Ú[œ]Z\™Y	ÏOYK	Ü™\ÜÛœÙIÏO‰™\×NÂŸB‚™[˜Ý[ÛˆØÛÛ\[žWÙYÚ]Ê	Š^Âˆ™]\›ˆ™Y×Ü™\XÙJ	ËÖ×ŒNWKÉË	ÉËÝŠ
Ýš[™ÊI‹Éöì	ÏO‰Ì	Ë	öìIÏO‰ÌIË	öì‰ÏO‰Ì‰Ë	öìÉÏO‰ÌÉË	öí	ÏO‰Í	Ë	öíIÏO‰ÍIË	öí‰ÏO‰Í‰Ë	öíÉÏO‰ÍÉË	öî	ÏO‰Î	Ë	öîIÏO‰ÎIË	öh	ÏO‰Ì	Ë	öhIÏO‰ÌIË	öh‰ÏO‰Ì‰Ë	öhÉÏO‰ÌÉË	öi	ÏO‰Í	Ë	öiIÏO‰ÍIË	öi‰ÏO‰Í‰Ë	öiÉÏO‰ÍÉË	öj	ÏO‰Î	Ë	öjIÏO‰ÎI×JJNÂŸB™[˜Ý[ÛˆØÛÛ\[žWØÛY[Ú\

^Âˆ›Ü™XXÚ
ÉÒÐÑ—ÐÓÓ“‘PÕS‘×ÒT	Ë	ÒÖÔ‘PSÒT	Ë	ÒÖÑ“Ô•ÐT‘QÑ“Ô‰Ë	Ô‘SSÕWÐQ‰×H\È	Ê^Âˆ	]š[J
Ýš[™ÊJ	ÔÑT•‘T–É×OÏÉÉÊJNÈYŠ	OOIÉÊHÛÛ[YNÈ	]š[J^ÙJ	Ë	Ë	ŠVÌJNÈYŠš[\—Ý˜\Š	‹’ST—ÕSQUWÒT
JH™]\›ˆ	ŽÂˆBˆ™]\›ˆ	ÉÎÂŸB™[˜Ý[ÛˆØÛÛ\[žWØØ\™Ü^[Y[Ù[
	^[Y[Y
^Âˆ™]\›ˆŽŽ›Û™J”ÑSPÕÜŠ‹›Y]Ù˜Ý\œ™[˜ÞKœÝ]\È^[Y[ÜÝ]\Ëœ™Z™XÝ[Û—Ü™X\ÛÛ‹œ^Y\—Û›ÝK‹˜XÚÚ[™×ØÛÙH™\]Y\ÝÝ˜XÚÚ[™Ë‹\Ù\—ÚY™\]Y\ÝÝ\Ù\—ÚY‹œÝ]\È™\]Y\ÝÜÝ]\Ë‹œ^[Y[ÜÝ]\È™\]Y\ÝÜ^[Y[ÜÝ]\Ë]H™\]Y\ÝÝ]H”“ÓHÛÛ\[žWØØ\™Ü^[Y[ÈÜ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÓˆšYXÜœ^[Y[ÚY“ÒSˆÛÛ\[žWÜ™\]Y\ÝÈˆÓˆ‹šYXÜœ™\]Y\ÝÚY“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÓˆšY\‹œ™\]Y\ÝÝ\WÚYÒT‘HÜœ^[Y[ÚYOÈ‹Ê[
I^[Y[YJNÂŸB™[˜Ý[ÛˆØÛÛ\[žWØØ\™Ü™XÙZ\ÛÝÛ™Y
	™\]Y\ÝY	š[RY	]IÉÊ^ÂˆËÈH]X˜\ÙH›ÝÈ\È›ÝHÝÜ˜YÙH™XÙZ\ˆ™\šYžHH™Y™\™[˜ÙYž]\ËˆËÈØ[›ÛšXØ[]XÛ\™YRSQH[™Ý\œ™[™\]Y\ÝÝÛ™\œÚ\™Y›Ü™H^[Y[‚ˆ	™\]Y\ÝYJ[
I™\]Y\ÝYÉš[RYJ[
Iš[RYÉ]]š[J
Ýš[™ÊI]
NÂˆYŠ	™\]Y\ÝYJ\™]\›ˆ[ÂˆYŠ	š[RYŒ
^Âˆ	QŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘HYOÈS‘™\]Y\ÝÚYOÈS‘ØÝ[Y[Ý\OIØØ\™Ý×ØØ\™Ü™XÙZ\	È‹Éš[RY	™\]Y\ÝYJNÂˆYŠIŸ
	]OOIÉÉ‰ŠÝš[™ÊI–ÉÙš[WÜ]	×HOOI]
J\™]\›ˆ[ÂˆY[ÙZYŠ	]OOIÉÊ^Âˆ	QŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘H™\]Y\ÝÚYOÈS‘š[WÜ]OÈS‘ØÝ[Y[Ý\OIØØ\™Ý×ØØ\™Ü™XÙZ\	ÈÔ‘Tˆ–HYTÐÈSRUH‹É™\]Y\ÝY	]JNÂˆYŠIŠ\™]\›ˆ[ÂˆY[ÙH™]\›ˆ[Âˆ	™[]š[J
Ýš[™ÊJ	–ÉÙš[WÜ]	×OÏÉÉÊJNÂˆYŠ\™Y×ÛX]Ú
	ß—\ØYËØÛÛ\[žWÜ™\]Y\ÝËÖÌNW^ÍKÊÎŒÌKNW_VÌL—JKÖÐKV˜K^ŒNK—ËWJÖË—JÎšœOÙß™ßÙXœ
I‘	Ë	™[
J\™]\›ˆ[Âˆ	›ÛÝ\™X[]
\›˜[YJ×ÑT—×ÊK‰ËÜX›XËÝ\ØYËØÛÛ\[žWÜ™\]Y\ÝÉÊNÂˆ	[\™X[]
\›˜[YJ×ÑT—×ÊK‰ËÜX›XËÉË‰™[
NÂˆYŠI›ÛÝI[\Ý—ÜÝ\×ÝÚ]
	[	›ÛÝ‘T‘PÕÔ–WÔÑTTUÔŠ_Z\×Ùš[J	[
J\™]\›ˆ[Âˆ	Ú^™OJ[
Jš[\Ú^™J	[
OÎŒ
NÂˆYŠ	Ú^™O	Ú^™OŒL
ŒL
ŒL
\™]\›ˆ[Âˆ	Z[YOJ™]Èš[™›Ê’SRS‘“×ÓRSQWÕTJJKO™š[J	[
NÂˆ	[™›ÏPÙ][XYÙ\Ú^™J	[
NÂˆYŠZ[—Ø\œ˜^J	Z[YKÉÚ[XYÙKÚœYÉË	Ú[XYÙKÜ™ÉË	Ú[XYÙKÝÙXœ	×KYJ_Z\×Ø\œ˜^J	[™›Ê_
	[™›ÖÉÛZ[YI×OÏÛ[
HOOIZ[YJ\™]\›ˆ[ÂˆYŠ
Ýš[™ÊJ	–ÉÛZ[YWÝ\I×OÏÉÉÊHOOIÉÉ‰ŠÝš[™ÊI–ÉÛZ[YWÝ\I×HOOIZ[YJ\™]\›ˆ[Âˆ™]\›ˆ	ŽÂŸB™[˜Ý[ÛˆØÛÛ\[žWØØ\™ÜÝX›Z]
	™\K	K	‹	™\ÝX›Z]^[Y[YL
^ÂˆYŠJ›ÛÛ
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Ü^[Y[Ù[˜X›Y	ËYJJHŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ˆ6.¶ã6,v`v.v)öa6)ö,ö*‰ËŒŠNÂˆ	˜XÚÚ[™ÏWØÛÛ\[žWÙYÚ]Ê	–ÉÝ˜XÚÚ[™×ØÛÙI×OÏÉ–ÉÝ˜XÚÚ[™×Û[X™\‰×OÏÉÉÊNÂˆ	Z[[X^

[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Ý˜XÚÚ[™×ÛZ[—Û[™Ý	ËŠJNÉX^[X^
	Z[‹
[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Ý˜XÚÚ[™×ÛX^Û[™Ý	ËÌ
JNÂˆYŠ
›ÛÛ
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Ü™\]Z\™WÝ˜XÚÚ[™ÉËYJH	‰ˆ
Ý›[Š	˜XÚÚ[™ÊO	Z[ŸÝ›[Š	˜XÚÚ[™ÊO‰X^
JHŽ™\œ›ÜŠ¶-6av)ö,vaÈ6o¶ã6«öã6,vã6*6)öã6+È6*6ã6aˆ	Z[ˆ6*¶)È	X^6,v`¶aH6*6)ö-6+È‹ŒŠNÂˆ	XÛ\™YJ[
\™Y×Ü™\XÙJ	ËÖ×ŒNWKÉË	ÉË
Ýš[™ÊJ	–ÉØ[[Ý[	×OÏÉ–ÉÙXÛ\™YØ[[Ý[	×OÏÉ™\VÉØ[[Ý[	×JJNÂˆ	^XÝYJ[
I™\VÉØ[[Ý[	×NÉÛ[X^

[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Ø[[Ý[ÝÛ\˜[˜ÙIË
JNÂˆYŠ
›ÛÛ
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Ü™\]Z\™WØ[[Ý[	ËYJH	‰ˆXœÊ	XÛ\™YI^XÝY
O‰Û
HŽ™\œ›ÜŠ	öav*6a6.ˆ6*ö*6*¸ #6-6+öaÈ6*6)È6*¶.v,v`vaÈ6+ö,v+¶b6)ö,ö*ˆ6av-ö)ö*6`¶*ˆ6a¶+ö)ö,v+ÉËŒŠNÂˆ	ZY]]š[J
Ýš[™ÊJ	–ÉÜZYØ]	×OÏÉÉÊJNÂˆYŠ
›ÛÛ
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Ü™\]Z\™WÜZYØ]	ËYJH	‰ˆ	ZY]OOIÉÊHŽ™\œ›ÜŠ	ö*¶)ö,vã6+ˆ6b6,ö)ö.v*ˆ6o¶,v+ö)ö+¶*ˆ6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆYŠ	ZY]OOIÉÊ^Ýž^É[™]È]U[YJ	ZY]
NÉZY]IO™›Ü›X]
	ÖK[KYšNœÉÊNßXØ]Ú
›ÝØX›H	J^ÒŽ™\œ›ÜŠ	ö*¶)ö,vã6+ˆ6b6,ö)ö.v*ˆ6o¶,v+ö)ö+¶*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNß_Bˆ	™XÙZ\YJ[
J	–ÉÜ™XÙZ\Ùš[WÚY	×OÏÌ
NÉ™XÙZ\]]š[J
Ýš[™ÊJ	–ÉÜ™XÙZ\Ùš[WÜ]	×OÏÉÉÊJNÉš[OWØÛÛ\[žWØØ\™Ü™XÙZ\ÛÝÛ™Y

[
I™\VÉÚY	×K	™XÙZ\Y	™XÙZ\]
NÂˆYŠIš[JHŽ™\œ›ÜŠ	ö*¶-vb6ã6,H6,v,öã6+È6av.v*¶*6,H6b6av*¶.va6`ˆ6*6aÈ6aöavã6aˆ6+ö,v+¶b6)ö,ö*ˆ6ã6)ö`v*ˆ6a¶-6+ÉËŒŠNÂˆ	\QŽŽ›Û™J”ÑSPÕY^[Y[ÚY™\]Y\ÝÚY”“ÓHÛÛ\[žWØØ\™Ü^[Y[ÈÒT‘H˜XÚÚ[™×Û[X™\OÈ‹É˜XÚÚ[™×JNÂˆYŠ	\	‰ˆ
I™\ÝX›Z]^[Y[Y
[
I\ÉÜ^[Y[ÚY	×HOOI™\ÝX›Z]^[Y[Y
JHŽ™\œ›ÜŠ	ö)öã6aˆ6-6av)ö,vaÈ6o¶ã6«öã6,vã6`¶*6a6)öbÈ6*ö*6*ˆ6-6+öaÈ6)ö,ö*‰ËJNÂˆ	˜[šÏ]š[J
Ýš[™ÊJ	–ÉØ˜[š×Û˜[YI×OÏÉÉÊJNÉ]šXÙO]š[J
Ýš[™ÊJ	–ÉÙ]šXÙWÚY	×OÏÉÉÊJNÉ\WØÛÛ\[žWØÛY[Ú\

NÉ›ÝO]š[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉÉÊJNÂˆËÈH^[Y[\ÈXØÙ\YÛ›HÚ[ˆH^[Y[›ÝËØ\™[žK™\]Y\ÝˆËÈÝ]\È[™]Y]ÙÈØ[ˆ™HÛÛ[Z]YÙÙ]\‹ˆH˜Z[YÙXÛÛ™[œÙ\ˆËÈ]\Ý›ÝX]™HH[ÛH[™[™È™XÙZ\‚ˆ	ÏQŽŽœÊ
NÂˆYŠ	ËOš[•˜[œØXÝ[ÛŠ
JRŽ™\œ›ÜŠ	ö*¶+ö)ö+¶a6*¶,v)öªva¶-6+ö,H6*ö*6*ˆ6,v,öã6+È6o¶,v+ö)ö+¶*‹‰ËLÊNÂˆ	ËO˜™YÚ[•˜[œØXÝ[ÛŠ
NÂˆž^ÂˆYŠ	™\ÝX›Z]^[Y[Y
^Âˆ	ÛQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÒT‘HYOÈS‘™\]Y\ÝÚYOÈS‘Y]ÙIØØ\™Ý×ØØ\™	È‹É™\ÝX›Z]^[Y[Y
[
I™\VÉÚY	×WJNÚYŠIÛ
RŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6`¶*6a6ã6ã6)ö`v*ˆ6a¶-6+ÉË
NÚYŠZ[—Ø\œ˜^J	ÛÉÜÝ]\É×KÉÜ™Z™XÝY	Ë	Ü[™[™ÉË	Ù˜Z[Y	×KYJJRŽ™\œ›ÜŠ	ö)öã6aˆ6o¶,v+ö)ö+¶*ˆ6`¶)ö*6a6)ö,v,ö)öa6av+6+ö+È6a¶ã6,ö*‰ËŒŠNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑU[[Ý[OËXÛ\™YØ[[Ý[OËÝ]\ÏIÜ[™[™ÉË˜XÚÚ[™×ØÛÙOOË™XÙZ\Ùš[WÚYOË™XÙZ\Ùš[WÜ]OËZYØ]OË˜[š×Û˜[YOOË]šXÙWÚYOËÝX›Z]YÚ\OË^Y\—Û›ÝOOË™Z™XÝ[Û—Ü™X\ÛÛS•S™\šYšYYØžOS•S™\šYšYYØ]S•S™]šY]×Û›ÝOS•S˜]×Ü^[ØYOÈÒT‘HYOÈ‹É^XÝY	XÛ\™Y	˜XÚÚ[™Ë
[
Iš[VÉÚY	×K	š[VÉÙš[WÜ]	×K	ZY]Î›[	˜[šÏÎ›[	]šXÙOÎ›[	\Î›[	›ÝOÎ›[œÛÛ—Ù[˜ÛÙJ	‹”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	™\ÝX›Z]^[Y[YJNÂˆŽŽ™^XÊ’S”ÑT•S•ÈÛÛ\[žWØØ\™Ü^[Y[Ê^[Y[ÚY™\]Y\ÝÚY\Ù\—ÚY[[Ý[XÛ\™YØ[[Ý[Ø\™Û[X™\‹˜XÚÚ[™×Û[X™\‹˜[š×Û˜[YKZYØ]™XÙZ\Ùš[WÚY™XÙZ\Ùš[WÜ]Ý]\Ë]šXÙWÚYÝX›Z]YÚ\
HSQTÊËËËËËËËËËËËËËÊHÓˆTPÐUHÑVHTUH[[Ý[USQTÊ[[Ý[
KXÛ\™YØ[[Ý[USQTÊXÛ\™YØ[[Ý[
KØ\™Û[X™\USQTÊØ\™Û[X™\ŠK˜XÚÚ[™×Û[X™\USQTÊ˜XÚÚ[™×Û[X™\ŠK˜[š×Û˜[YOUSQTÊ˜[š×Û˜[YJKZYØ]USQTÊZYØ]
K™XÙZ\Ùš[WÚYUSQTÊ™XÙZ\Ùš[WÚY
K™XÙZ\Ùš[WÜ]USQTÊ™XÙZ\Ùš[WÜ]
KÝ]\ÏIÜ[™[™ÉË]šXÙWÚYUSQTÊ]šXÙWÚY
KÝX›Z]YÚ\USQTÊÝX›Z]YÚ\
K™]šY]ÙYØžOS•S™]šY]ÙYØ]S•S™Z™XÝÜ™X\ÛÛS•S‹É™\ÝX›Z]^[Y[Y
[
I™\VÉÚY	×K
[
IVÉÚY	×K	^XÝY	XÛ\™Y
Ýš[™ÊWØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Û[X™\‰Ë	ÉÊK	˜XÚÚ[™Ë	˜[šÏÎ›[	ZY]Î›[
[
Iš[VÉÚY	×K	š[VÉÙš[WÜ]	×K	Ü[™[™ÉË	]šXÙOÎ›[	\Î›[JNÂˆ	YI™\ÝX›Z]^[Y[YÉXÝ[ÛIØØ\™Ü^[Y[Ü™\ÝX›Z]Y	ÎÉ\ØÏIö,v,öã6+È6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ˆ6av+6+ö+ö)öbÈ6)ö,v,ö)öa6-6+ÉÎÂˆH[ÙHÂˆ	YQŽŽš[œÙ\
’S”ÑT•S•ÈÛÛ\[žWÜ™\]Y\ÝÜ^[Y[Ê™\]Y\ÝÚYY]Ù[[Ý[XÛ\™YØ[[Ý[Ý]\Ë˜XÚÚ[™×ØÛÙK™XÙZ\Ùš[WÚY™XÙZ\Ùš[WÜ]ZYØ]˜[š×Û˜[YK]šXÙWÚYÝX›Z]YÚ\^Y\—Û›ÝK˜]×Ü^[ØY
HSQTÊËËËË	Ü[™[™ÉËËËËËËËËËÊH‹Ê[
I™\VÉÚY	×K	ØØ\™Ý×ØØ\™	Ë	^XÝY	XÛ\™Y	˜XÚÚ[™Ë
[
Iš[VÉÚY	×K	š[VÉÙš[WÜ]	×K	ZY]Î›[	˜[šÏÎ›[	]šXÙOÎ›[	\Î›[	›ÝOÎ›[œÛÛ—Ù[˜ÛÙJ	‹”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÂˆŽŽš[œÙ\
’S”ÑT•S•ÈÛÛ\[žWØØ\™Ü^[Y[Ê^[Y[ÚY™\]Y\ÝÚY\Ù\—ÚY[[Ý[XÛ\™YØ[[Ý[Ø\™Û[X™\‹˜XÚÚ[™×Û[X™\‹˜[š×Û˜[YKZYØ]™XÙZ\Ùš[WÚY™XÙZ\Ùš[WÜ]Ý]\Ë]šXÙWÚYÝX›Z]YÚ\
HSQTÊËËËËËËËËËËËËËÊH‹ÉY
[
I™\VÉÚY	×K
[
IVÉÚY	×K	^XÝY	XÛ\™Y
Ýš[™ÊWØÛÛ\[žWÜÙ][™×ÙÙ]
	ØØ\™Û[X™\‰Ë	ÉÊK	˜XÚÚ[™Ë	˜[šÏÎ›[	ZY]Î›[
[
Iš[VÉÚY	×K	š[VÉÙš[WÜ]	×K	Ü[™[™ÉË	]šXÙOÎ›[	\Î›[JNÂˆ	XÝ[ÛIØØ\™Ü^[Y[ÜÝX›Z]Y	ÎÉ\ØÏIö,v,öã6+È6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ˆ6*ö*6*ˆ6-6+ÉÎÂˆBˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÛY]ÙIØØ\™Ý×ØØ\™	Ë^[Y[ÜÝ]\ÏIÜ[™[™ÉËÝ]\ÏIÜ^[Y[Ü[™[™ÉÈÒT‘HYOÈ‹Ê[
I™\VÉÚY	×WJNÂˆØÛÛ\[žWÛÙÊ
[
I™\VÉÚY	×K
[
IVÉÚY	×K	XÝ[Û‹	\ØËÉÜ^[Y[ÚY	ÏO‰Y	Ý˜XÚÚ[™×ØÛÙIÏO‰˜XÚÚ[™Ë	ÙXÛ\™YØ[[Ý[	ÏO‰XÛ\™Y	ÜZYØ]	ÏO‰ZY]	Ø˜[š×Û˜[YIÏO‰˜[šË	ÜÝX›Z]YÚ\	ÏO‰\JNÂˆ	ËO˜ÛÛ[Z]

NÂˆXØ]Ú
›ÝØX›H	J^ÂˆYŠ	ËOš[•˜[œØXÝ[ÛŠ
JIËOœ›Û˜XÚÊ
NÂˆ›ÝÈ	NÂˆBˆ	œ™\ÚWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y

[
I™\VÉÚY	×K	K˜[ÙJNÈØÛÛ\[žWÛ›ÝYžWØYZ[œÊ	œ™\Ú	ö,v,öã6+È6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ˆ6+6+öã6+ÉË	öªv+È6,vaö«öã6,vã6+ö,v+¶b6)ö,ö*Žˆ	Ë‰œ™\ÚÉÝ˜XÚÚ[™×ØÛÙI×Kˆ—ˆ‹‰ö-6av)ö,vaÈ6o¶ã6«öã6,vãˆ	Ë‰˜XÚÚ[™ËÉÙ]™[	ÏO‰XÝ[Û‹	Ü^[Y[ÚY	ÏO‰YJNÂˆ™]\›ˆÉÛÚÉÏOYK	Ü^[Y[ÚY	ÏO‰Y	ÜÝ]\ÉÏO‰Ü[™[™ÉË	Ü™\]Y\ÝÜÝ]\ÉÏO‰Ü^[Y[Ü[™[™ÉË	Ý˜XÚÚ[™×ØÛÙIÏO‰˜XÚÚ[™×NÂŸB‚™[˜Ý[ÛˆØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y
	Y	K	YZ[Y˜[ÙJ^Âˆ	›ÝÏQŽŽ›Û™J”ÑSPÕÜ‹Š‹Ü˜ÛÙH™\]Y\ÝÝ\WØÛÙKÜ]H™\]Y\ÝÝ\WÝ]KÜœ™\]Z\™YÙšY[ËÜœ™\]Z\™YÙØÝ[Y[È”“ÓHÛÛ\[žWÜ™\]Y\ÝÈÜˆ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÜÓˆÜšYXÜ‹œ™\]Y\ÝÝ\WÚYÒT‘HÜ‹šYOÈ‹Ê[
IYJNÂˆYŠI›ÝÊHŽ™\œ›ÜŠ	ö+ö,v+¶b6)ö,ö*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆYŠIYZ[ˆ	‰ˆ
[
I›ÝÖÉÝ\Ù\—ÚY	×HOOJ[
IVÉÚY	×JHŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6*6aÈ6)öã6aˆ6+ö,v+¶b6)ö,ö*ˆ6av+6)ö,ˆ6a¶ã6,ö*‰ËÊNÂˆ›Ü™XXÚ
ÉÙ›Ü›WÙ]IË	Ü™\]Z\™YÙšY[ÉË	Ü™\]Z\™YÙØÝ[Y[É×H\È	Ê^È	›ÝÖÉ×OZœÛÛ—ÙXÛÙJ	›ÝÖÉ×OÏÉÛ[	ËYJNÈBˆ™]\›ˆ	›ÝÎÂŸB‚œ›Ý]J	ÑÑU	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÜÙ][™ÜÉË[˜Ý[ÛŠ		‹	J^Âˆ	\\ÏQŽŽ˜[
”ÑSPÕYÛÙK]KšXÙK[˜X›YXY[™WÙ^\Ë\ØÜš\[Û‹™\]Z\™YÙšY[Ë™\]Z\™YÙØÝ[Y[È”“ÓHÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÒT‘H[˜X›YLHÔ‘Tˆ–HYŠNÂˆ›Ü™XXÚ
	\\È\È	‰
^È	ÉÜšXÙI×OJ[
IÉÜšXÙI×NÈ	ÉÜ™\]Z\™YÙšY[É×OZœÛÛ—ÙXÛÙJ	ÉÜ™\]Z\™YÙšY[É×OÏÉÖ×IËYJOÎ–×NÈ	ÉÜ™\]Z\™YÙØÝ[Y[É×OZœÛÛ—ÙXÛÙJ	ÉÜ™\]Z\™YÙØÝ[Y[É×OÏÉÖ×IËYJOÎ–×NÈH[œÙ]
	
NÂˆ	ÏWØÛÛ\[žWÜÙ][™Ü×Ø[

NÈ	˜[T›ÝšY\ÛÛ™šYÝ\™Y]š[J
Ýš[™ÊJ	ÖÉØ˜[WÜ›ÝšY\—ÝÚÙ[‰×OÏÉÉÊJHOOIÉÎÈ	˜[P›Ý™XYOXÛ\Ü×Ù^\ÝÊ	Ð˜[P›Ý	ÊI‰˜[P›ÝŽš\ÕÚÙ[Š
NÈ[œÙ]
	ÖÉØ˜[WÜ›ÝšY\—ÝÚÙ[‰×JNÂˆ™]\›ˆÉÛÚÉÏOYK	Ý\\ÉÏO‰\\Ë	Ü^[Y[	ÏO–ÉÛ[ÙIÏO‰ÖÉÜ^[Y[Û[ÙI×OÏÉØ›Ý	Ë	ØØ\™Ø˜[šÉÏO‰ÖÉØØ\™Ø˜[šÉ×OÏÉÉË	ØØ\™Û[X™\‰ÏO‰ÖÉØØ\™Û[X™\‰×OÏÉÉË	ØØ\™ÜÚX˜IÏO‰ÖÉØØ\™ÜÚX˜I×OÏÉÉË	ØØ\™ÛÝÛ™\‰ÏO‰ÖÉØØ\™ÛÝÛ™\‰×OÏÉÉË	ØØ\™Ù\ØÜš\[Û‰ÏO‰ÖÉØØ\™Ù\ØÜš\[Û‰×OÏÉÉË	ØØ\™Ù[˜X›Y	ÏOŠ›ÛÛ
J	ÖÉØØ\™Ü^[Y[Ù[˜X›Y	×OÏÝYJK	ØØ\™Ü™XÙZ\ÙXY[™WÚÝ\œÉÏOŠ[
J	ÖÉØØ\™Ü™XÙZ\ÙXY[™WÚÝ\œÉ×OÏÌ
K	ØØ\™Ü™\]Z\™WÝ˜XÚÚ[™ÉÏOŠ›ÛÛ
J	ÖÉØØ\™Ü™\]Z\™WÝ˜XÚÚ[™É×OÏÝYJK	ØØ\™Ü™\]Z\™WØ[[Ý[	ÏOŠ›ÛÛ
J	ÖÉØØ\™Ü™\]Z\™WØ[[Ý[	×OÏÝYJK	ØØ\™Ü™\]Z\™WÜZYØ]	ÏOŠ›ÛÛ
J	ÖÉØØ\™Ü™\]Z\™WÜZYØ]	×OÏÝYJK	Ø˜[WÙ[˜X›Y	ÏOŠ›ÛÛ
J	ÖÉØ˜[WÜ^[Y[Ù[˜X›Y	×OÏÙ˜[ÙJK	Ø˜[WÜ™XYIÏOŠ›ÛÛ
J	ÖÉØ˜[WÜ^[Y[Ù[˜X›Y	×OÏÙ˜[ÙJI‰‰˜[T›ÝšY\ÛÛ™šYÝ\™Y	‰‰˜[P›Ý™XYK	Ø˜[WØ›ÝÜ™XYIÏO‰˜[P›Ý™XYK	Ø˜[WÜ›ÝšY\—Ü™XYIÏO‰˜[T›ÝšY\ÛÛ™šYÝ\™Y	Ø˜[WÝ[˜]˜Z[X›WÜ™X\ÛÛ‰ÏOˆJ›ÛÛ
J	ÖÉØ˜[WÜ^[Y[Ù[˜X›Y	×OÏÙ˜[ÙJOÉöo¶,v+ö)ö+¶*ˆ6*6a6aÈ6+ö,H6*¶a¶.6ã6av)ö*ˆ6.¶ã6,v`v.v)öa6)ö,ö*‰ÎŠI˜[P›Ý™XYOÉö*¶b6ªvaˆ6*6)ö,¶b6ã6*6a6aÈ6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰ÎŠI˜[T›ÝšY\ÛÛ™šYÝ\™YÉö*¶b6ªvaˆ6o¶,v+ö)ö+¶*ˆ6ªvã6`H6o¶b6a6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰Î‰ÉÊJK	Ø˜[WØ›ÝÛ[šÉÏOŠÝš[™ÊJ	ÖÉØ˜[WØ›ÝÛ[šÉ×OÏÉÉÊWK	Ý\ØY	ÏO–ÉÛX^ÛX‰ÏOŠ[
J	ÖÉÛX^Ý\ØYÛX‰×OÏÌLŠK	Ø[ÝÙYÛZ[YWÝ\\ÉÏO‰ÖÉØ[ÝÙYÛZ[YWÝ\\É×OÏÖ×WWNÂŸK˜[ÙKNJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÜšXÙ\ÉË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÛÚÉÏOYK	Ú][\ÉÏO‘ŽŽ˜[
”ÑSPÕÛÙK]KšXÙK[˜X›YXY[™WÙ^\È”“ÓHÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÔ‘Tˆ–HYŠWNÈK˜[ÙKNJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝØÜ™X]IË[˜Ý[ÛŠ		‹	J^Âˆ	ÛÙO]š[J
Ýš[™ÊJ	–ÉÜ™\]Y\ÝÝ\I×OÏÉ–ÉØÛÙI×OÏÉÉÊJNÂˆ	\OQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÒT‘HÛÙOOÈS‘[˜X›YLH‹ÉÛÙWJNÈYŠI\JHŽ™\œ›ÜŠ	öa¶b6.H6+ö,v+¶b6)ö,ö*ˆ6a¶)öav.v*¶*6,H6ã6)È6.¶ã6,v`v.v)öa6)ö,ö*‰ËŒŠNÂˆ	š]™\’YZ\ÜÙ]
	–ÉÙš]™\—ÚY	×JOÊ[
I–ÉÙš]™\—ÚY	×N›[È	›Ü›OI–ÉÙ›Ü›WÙ]I×OÏÖ×NÈYŠZ\×Ø\œ˜^J	›Ü›JJHŽ™\œ›ÜŠ	ö)ö-öa6)ö.v)ö*ˆ6`v,vaH6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆ	™\]Z\™YZœÛÛ—ÙXÛÙJ	\VÉÜ™\]Z\™YÙšY[É×OÏÉÖ×IËYJOÎ–×NÈ›Ü™XXÚ
	™\]Z\™Y\È	Š^ÈYŠš[J
Ýš[™ÊJ	›Ü›VÉ—OÏÉÉÊJOOOIÉÊHŽ™\œ›ÜŠ	ö*¶ªvavã6a6`vã6a6+È	Ë‰‹‰È6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÈBˆ	˜XÚÚ[™ÏWØÛÛ\[žWÝ˜XÚÚ[™×ØÛÙJ
NÂˆ	YQŽŽš[œÙ\
’S”ÑT•S•ÈÛÛ\[žWÜ™\]Y\ÝÊ˜XÚÚ[™×ØÛÙK™\]Y\ÝÝ\WÚY\Ù\—ÚYš]™\—ÚYÝ]\Ë[[Ý[^[Y[ÜÝ]\Ë›Ü›WÙ]K\ØÜš\[Û‹\ÝÜÝ]\×Ø]
HSQTÊËËËË	Ù˜Y	ËË	Ý[œZY	ËËË“ÕÊ
JH‹É˜XÚÚ[™Ë	\VÉÚY	×K	VÉÚY	×K	š]™\’Y
[
I\VÉÜšXÙI×KœÛÛ—Ù[˜ÛÙJ	›Ü›K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJKš[J
Ýš[™ÊJ	–ÉÙ\ØÜš\[Û‰×OÏÉÉÊJWJNÂˆØÛÛ\[žWØ\WÙYWÙ]J	Y
[
J	\VÉÙXY[™WÙ^\É×OÏÍÊJNÂˆØÛÛ\[žWÛÙÊ	Y	VÉÚY	×K	ØÜ™X]Y	Ë	ö+ö,v+¶b6)ö,ö*ˆ6)öã6+6)ö+È6-6+ÉËÉÝ˜XÚÚ[™×ØÛÙIÏO‰˜XÚÚ[™Ë	Ý\IÏO‰ÛÙWJNÂˆ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏO‰Y	Ý˜XÚÚ[™×ØÛÙIÏO‰˜XÚÚ[™Ë	Ø[[Ý[	ÏOŠ[
I\VÉÜšXÙI×K	ÜÝ]\ÉÏO‰Ù˜Y	×NÂŸK˜[ÙKNJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÝ\ØY	Ë[˜Ý[ÛŠ		‹	J^ÂˆØÛÛ\[žWÙš[\×ÜØÚ[XWÙ[œÝ\™J
NÂˆ	YJ[
J	–ÉÜ™\]Y\ÝÚY	×OÏÌ
NÈ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y
	Y	K˜[ÙJNÂˆ	ØÏWØÛÛ\[žWÙØ×Ý\WØØ[›ÛšXØ[
	–ÉÙØÝ[Y[Ý\I×OÏÉÉÊNÈYŠ	ØÏOOIÉÊHŽ™\œ›ÜŠ	öa¶b6.H6av+ö,vªH6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ	š[WØÛÛ\[žWÜ™XYÝ\ØYØž]\Ê	–ÉÙš[WØ˜\ÙM	×OÏÉÉÊNÈYŠ	š[OOY˜[Ù_	š[OOIÉÊHŽ™\œ›ÜŠ	ö`v)öã6a6av.v*¶*6,H6)ö,v,ö)öa6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆ	X^[X^
K
[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ÛX^Ý\ØYÛX‰ËLŠJJŒL
ŒLÈYŠÝ›[Š	š[ŠO‰X^
HŽ™\œ›ÜŠ	ö+v+6aH6`v)öã6a6*6ã6-6)ö,ˆ6+v+È6av+6)ö,ˆ6)ö,ö*‰ËLÊNÂˆ	Z[YOWØÛÛ\[žWÙ]XÝÛZ[YJ	š[ŠNÂˆ	[ÝÙYWØÛÛ\[žWÜÙ][™×ÙÙ]
	Ø[ÝÙYÛZ[YWÝ\\ÉËÉÚ[XYÙKÚœYÉË	Ú[XYÙKÜ™ÉË	Ú[XYÙKÝÙXœ	Ë	Ø\XØ][Û‹Ü‰×JNÈYŠZ\×Ø\œ˜^J	[ÝÙY
JI[ÝÙYVÉÚ[XYÙKÚœYÉË	Ú[XYÙKÜ™ÉË	Ú[XYÙKÝÙXœ	Ë	Ø\XØ][Û‹Ü‰×NÂˆYŠZ[—Ø\œ˜^J	Z[YK	[ÝÙYYJJHŽ™\œ›ÜŠ	öa¶b6.H6`v)öã6a6av+6)ö,ˆ6a¶ã6,ö*‰ËŒŠNÂˆ	ÛY[Y]OI–ÉØÛY[ÛY]I×OÏÉ–ÉØÜ›ÜÛY]I×OÏÖ×NÂˆ	˜[Y][ÛVÉÛÚÉÏOYK	Ü]X[]IÏO›[	ØÚXÚÜ×Ù\ØX›Y	ÏOYWNÂˆ	\ÚZ\Ú
	ÜÚLM‰Ë	š[ŠNÂˆ	\QŽŽ›Û™J”ÑSPÕ‹šY‹™š[WÜ]‹œ™\]Y\ÝÚY”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\Èˆ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÈˆÓˆ‹šYY‹œ™\]Y\ÝÚYÒT‘H‹œÚLMOÈS‘‹\Ù\—ÚYOÈÔ‘Tˆ–H‹šYTÐÈSRUH‹É\Ú
[
IVÉÚY	×WJNÂˆYŠ	\
^ÂˆYŠ
[
I\ÉÜ™\]Y\ÝÚY	×HOOIY
HŽ™\œ›ÜŠ	ö)öã6aˆ6*¶-vb6ã6,H6`¶*6a6)öbÈ6+ö,H6ã6ªvã6)ö,ˆ6+ö,v+¶b6)ö,ö*¸ #6aö)öã6-6av)È6)ö,v,ö)öa6-6+öaÈ6)ö,ö*‰ËŒŠNÂˆËÈY\XØ][Ûˆ\ÈÝXØÙ\ÜÙ[Û›HÚ[ˆH™]š[Ý\ÈÝÜ™Yš[H\ÈÝ[ˆËÈ™\Ù[[œÚYHH\›Z]Y›ÛÝ[™\Ú\™XYX›KˆH[™Û[™È‚ˆËÈ™XÙZ\]\Ý™]™\ˆ™H™X]Y\ÈHÝXØÙ\ÜÙ[\ØYY[XYÙK‚ˆ	\™[JÝš[™ÊJ	\ÉÙš[WÜ]	×OÏÉÉÊNÂˆ	\›ÛÝ\™X[]
\›˜[YJ×ÑT—×ÊK‰ËÜX›XËÝ\ØYËØÛÛ\[žWÜ™\]Y\ÝÉÊNÂˆ	\š[OI\™[OOIÉÉ‰œ™Y×ÛX]Ú
	ß—\ØYËØÛÛ\[žWÜ™\]Y\ÝËÖÌNW^ÍKÊÎŒÌKNW_VÌL—JKÖÐKV˜K^ŒNK—ËWJÖË—JÎšœOÙß™ßÙXœŸš[ŠI‘	Ë	\™[
BˆÜ™X[]
\›˜[YJ×ÑT—×ÊK‰ËÜX›XËÉË‰\™[
N™˜[ÙNÂˆYŠI\›ÛÝI\š[_\Ý—ÜÝ\×ÝÚ]
	\š[K	\›ÛÝ‘T‘PÕÔ–WÔÑTTUÔŠ_Z\×Ùš[J	\š[JJBˆŽ™\œ›ÜŠ	ö`v)öã6a6`¶*6a6ã6,vb6ã6,ö,vb6,H6`¶)ö*6a6*¶(öã6ã6+È6a¶ã6,ö*¶&È6*ö*6*ˆ6avb6`v`¶ã6*ˆ6av+6+ö+È6av+6)ö,ˆ6a¶ã6,ö*‹‰ËJNÂˆ	\Ú^™OJ[
Jš[\Ú^™J	\š[JOÎŒ
NÂˆ	\\ÚP\ÚÙš[J	ÜÚLM‰Ë	\š[JNÂˆYŠ	\Ú^™O	\Ú^™O‰X^Z\×ÜÝš[™Ê	\\Ú
_\™Y×ÛX]Ú
	Ë×–ØKYŒNW^ÍIÑ	Ë	\\Ú
JBˆŽ™\œ›ÜŠ	ö-v+v*ˆ6`v)öã6a6,6+¶ã6,vaø #6-6+öaÈ6`¶*6a6ã6*¶(öã6ã6+È6a¶-6+Ë‰ËJNÂˆ™]\›ˆÉÛÚÉÏOYK	Ùš[WÚY	ÏOŠ[
I\ÉÚY	×K	Ùš[WÜ]	ÏO‰\™[	Ù\XØ]IÏOYKˆ	ÛZ[YWÝ\IÏOŠ™]Èš[™›Ê’SRS‘“×ÓRSQWÕTJJKO™š[J	\š[JK	ÜÚ^™IÏO‰\Ú^™Kˆ	ÜÝÜ™YÜÚLM‰ÏO‰\\Ú	Ü]X[]IÏO‰˜[Y][Û–ÉÜ]X[]I×OÏÛ[NÂˆBˆ	\Y\›˜[YJ×ÑT—×ÊK‰ËÜX›XËÝ\ØYËØÛÛ\[žWÜ™\]Y\ÝËÉË™]J	ÖKÛIÊNÈYŠZ\×Ù\Š	\ŠI‰ˆ[ZÙ\Š	\‹ÍÍKYJI‰ˆZ\×Ù\Š	\ŠJHŽ™\œ›ÜŠ	ö)öã6+6)ö+È6o¶b6-6aÈ6`v)öã6a6a¶)öavb6`v`ˆ6*6b6+ÉËL
NÂˆ	˜\ÙOIÜ™\WÉË‰Y‰×ÉËœ™Y×Ü™\XÙJ	ËÖ×˜K^KVŒNWËWKÉË	×ÉË	ØÊK‰×ÉË˜š[Œš^
˜[™ÛWØž]\ÊŠJNÂˆ	\Ò[XYÙOZ[—Ø\œ˜^J	Z[YKÉÚ[XYÙKÚœYÉË	Ú[XYÙKÜ™ÉË	Ú[XYÙKÝÙXœ	×KYJNÂˆ	ÜšYÚ[˜[^I\Ò[XYÙOÉÚœÉÎŠ	Z[YOOOIØ\XØ][Û‹Ü‰ÏÉÜ‰Î‰Øš[‰ÊNÂˆ	ÛØ˜[Ï[X^
Z[ŠM‹
[
WÜÝXœØÜš\[Û—ÜÙ][™Ê	Ú[XYÙWÛX^ÝÚY	ËL
JJNÂˆ	ÛØ˜[O[X^
LZ[ŠMK
[
WÜÝXœØÜš\[Û—ÜÙ][™Ê	Ú[XYÙWÜ]X[]IËJJJNÂˆ	˜[YOI˜\ÙK‰×Ü›ØÙ\ÜÙY‰Ë‰ÜšYÚ[˜[^Âˆ	[I\‹‰ËÉË‰˜[YNÂˆ	™[IÝ\ØYËØÛÛ\[žWÜ™\]Y\ÝËÉË™]J	ÖKÛIÊK‰ËÉË‰˜[YNÂˆ	[X”™[[[ÂˆYŠ	\Ò[XYÙJ^ÂˆËÈÛ™HØ[›ÛšXØ[š[˜\žH”QÈ\È™]Z[™Y[ˆHš[HÝÜ™H›Üˆ›ÝˆËÈ›ÜšYÚ[˜[ˆ[™›ØÙ\ÜÙYÙ[XÝÜœÎˆ›È\XØ]H\™ÙH˜]È[XYÙK‚ˆËÈ]ÛZXÈÜš]KÒKLMˆ™\šYšXØ][Û‹VQˆ›Ü›X[^˜][Ûˆ[™LŒÚPˆØ\‚ˆ™\]Z\™WÛÛ˜ÙH×ÑT—×Ë‰ËÓ[™R[XYÙPÛÛ\™\ÜÛÜ‹œ	ÎÂˆYŠS[™R[XYÙPÛÛ\™\ÜÛÜŽŽ™œ›ÛPš[˜\žJ	š[‹	[ÉÛX^ÝÚY	ÏO‰ÛØ˜[Ë	ÛX^ÚZYÚ	ÏOŒNLŒ	Ü]X[]IÏO‰ÛØ˜[WJJBˆŽ™\œ›ÜŠ	ö`v-6,v+öaø #6,ö)ö,¶ã6b6,6+¶ã6,vaÈ6)öavaˆ6*¶-vb6ã6,H”È6+ö,H6+v+6aH6ìvì¶ì6ªvã6a6b6*6)öã6*ˆ6a¶)öavb6`v`ˆ6*6b6+Ë‰ËLÊNÂˆ	›ØÙ\ÜÙYPš[WÙÙ]ØÛÛ[Ê	[
NÂˆ	›ØÙ\ÜÙYZ[YOIÚ[XYÙKÚœYÉÎÂˆ	›ØÙ\ÜÙY^IÚœÉÎÂˆYŠZ\×ÜÝš[™Ê	›ØÙ\ÜÙY
_Ý›[Š	›ØÙ\ÜÙY
OÝ›[Š	›ØÙ\ÜÙY
OŒLŒ
ŒL
^Âˆ[›[šÊ	[
NÒŽ™\œ›ÜŠ	ö-v+v*ˆ6`v)öã6a6*¶-vb6ã6,H6,6+¶ã6,vaø #6-6+öaÈ6*¶(öã6ã6+È6a¶-6+Ë‰ËLÊNÂˆBˆ	ÜšYÚ[˜[™[I™[Âˆ	[XI\‹‰ËÉË‰˜\ÙK‰×Ý[X‹šœÉÎÂˆYŠ[™R[XYÙPÛÛ\™\ÜÛÜŽŽ™œ›ÛPš[˜\žJ	›ØÙ\ÜÙY	[X‹ÉÛX^ÝÚY	ÏOŒ	ÛX^ÚZYÚ	ÏOŒ	Ü]X[]IÏOÍ—JJBˆ	[X”™[IÝ\ØYËØÛÛ\[žWÜ™\]Y\ÝËÉË™]J	ÖKÛIÊK‰ËÉË‰˜\ÙK‰×Ý[X‹šœÉÎÂˆH[ÙHÂˆËÈ™\Ù\™HHÙ\\˜]HˆÛÛ˜XÝ™]™\ˆ˜[œØÛÙHHØÝ[Y[È”Ë‚ˆ	›ØÙ\ÜÙYIš[ŽÂˆ	›ØÙ\ÜÙYZ[YOIZ[YNÂˆ	›ØÙ\ÜÙY^IÜšYÚ[˜[^Âˆ	\X[I[‰Ë‰Ë˜š[Œš^
˜[™ÛWØž]\ÊŠJK‰Ëœ\X[	ÎÂˆ	Üš][Pš[WÜ]ØÛÛ[Ê	\X[	›ØÙ\ÜÙYÐÒ×ÑV
NÂˆYŠ	Üš][ˆOO\Ý›[Š	›ØÙ\ÜÙY
_ˆZ\ÚÙ\]X[Ê\Ú
	ÜÚLM‰Ë	›ØÙ\ÜÙY
K
Ýš[™ÊP\ÚÙš[J	ÜÚLM‰Ë	\X[
J_ˆP™[˜[YJ	\X[	[
J^Âˆ[›[šÊ	\X[
NÒŽ™\œ›ÜŠ	ö,6+¶ã6,vaÈ6)ö*¶avã6ªH6`v)öã6a6o¶ã6b6,ö*ˆ6a¶)öavb6`v`ˆ6*6b6+Ë‰ËLÊNÂˆBˆÚ[Ù
	[
NÂˆ	ÜšYÚ[˜[™[I™[ÂˆBˆËÈš[™H™]Èš[\È[™™\]Y\ÝÝ]H[ˆHÚ[™ÛH˜[œØXÝ[Û‹ˆYˆBˆËÈ]X˜\ÙHÜš]H˜Z[ËH™]š[Ý\È™XÙZ\ÙØÝ[Y[›ÝÈ[™ž]\È™[XZ[‹‚ˆËÈ™]™\ˆÛZ[HÝXØÙ\ÜÈ™Y›Ü™HH\˜X›H›ÝÈ[™™\šYšYYš[H^\Ý‚ˆ	Ü™X]Yš[\ÏVÉ[NÂˆYŠ	[X”™[OO[[
IÜ™X]Yš[\Ö×OI\‹‰ËÉË‰˜\ÙK‰×Ý[X‹šœÉÎÂˆ	ÝÜ™YÚOP\ÚÙš[J	ÜÚLM‰Ë	[
NÂˆYŠZ\×ÜÝš[™Ê	ÝÜ™YÚJ_\™Y×ÛX]Ú
	Ë×–ØKYŒNW^ÍIÑ	Ë	ÝÜ™YÚJJ^Âˆ›Ü™XXÚ
	Ü™X]Yš[\È\È	Ü™X]Y
P[›[šÊ	Ü™X]Y
NÂˆŽ™\œ›ÜŠ	ö*¶(öã6ã6+È6aö-6`v)öã6a6,6+¶ã6,vaø #6-6+öaÈ6a¶)öavb6`v`ˆ6*6b6+Ë‰ËLÊNÂˆBˆ	ÏQŽŽœÊ
NÂˆYŠ	ËOš[•˜[œØXÝ[ÛŠ
J^Âˆ›Ü™XXÚ
	Ü™X]Yš[\È\È	Ü™X]Y
P[›[šÊ	Ü™X]Y
NÂˆŽ™\œ›ÜŠ	ö*¶+ö)ö+¶a6*¶,v)öªva¶-6+ö,H6,6+¶ã6,vaÈ6o¶ã6b6,ö*ˆ6+ö,v+¶b6)ö,ö*‹‰ËLÊNÂˆBˆž^Âˆ	ËO˜™YÚ[•˜[œØXÝ[ÛŠ
NÂˆ	šYQŽŽš[œÙ\
’S”ÑT•S•ÈÛÛ\[žWÜ™\]Y\ÝÙš[\Ê™\]Y\ÝÚYØÝ[Y[Ý\Kš[WÛ˜[YKš[WÜ]ÜšYÚ[˜[Ü]›ØÙ\ÜÙYÜ]Z[YWÝ\Kš[WÜÚ^™K›ØÙ\ÜÙYÜÚ^™KÜ›ÜÛY]K\ØYYØžKÚLM‹[X›˜Z[Ü]]X[]WÜØÛÜ™K]X[]WÜÝ]\Ë]X[]WÛY]KÛÝ\˜ÙWÝ\JHSQTÊËËËËËËËËËËËËËËËËÊH‹ÉY	ØË	–ÉÙš[WÛ˜[YI×OÏÉ˜[YK	™[	ÜšYÚ[˜[™[	™[	›ØÙ\ÜÙYZ[YKÝ›[Š	š[ŠKÝ›[Š	›ØÙ\ÜÙY
KœÛÛ—Ù[˜ÛÙJ	ÛY[Y]K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	VÉÚY	×K	\Ú	[X”™[
[
J	˜[Y][Û–ÉÜ]X[]I×VÉÜØÛÜ™I×OÏÌL
K
Ýš[™ÊJ	˜[Y][Û–ÉÜ]X[]I×VÉÜÝ]\É×OÏÉÛÚÉÊKœÛÛ—Ù[˜ÛÙJ	˜[Y][Û–ÉÜ]X[]I×OÏÖ×K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
Ýš[™ÊJ	ÛY[Y]VÉØØ\\™WÜÛÝ\˜ÙI×OÏÉÛY[Y]VÉÜÛÝ\˜ÙI×OÏÉÝ[šÛ›ÝÛ‰ÊWJNÂˆYŠ
[
IšYJ]›ÝÈ™]È[[YQ^Ù\[ÛŠ	ØÛÛ\[žWÙš[WÜ™XÙZ\ÚYÛZ\ÜÚ[™ÉÊNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑUÝ]\ÏRQŠÝ]\ÏIÙ˜Y	Ë	ÙØÝ[Y[×Ü[™[™ÉËÝ]\ÊHÒT‘HYOÈ‹ÉYJNÂˆØÛÛ\[žWÛÙÊ	Y	VÉÚY	×K	Ùš[WÝ\ØYY	Ë	öav+ö,vªH6*6)ö,v«ö,6)ö,vã6-6+ÉËÉÙš[WÚY	ÏO‰šY	ÙØÝ[Y[Ý\IÏO‰ØË	Ü]X[]WÜØÛÜ™IÏO‰˜[Y][Û–ÉÜ]X[]I×VÉÜØÛÜ™I×OÏÛ[	ÜÛÝ\˜ÙIÏO‰ÛY[Y]VÉØØ\\™WÜÛÝ\˜ÙI×OÏÛ[JNÂˆ	ËO˜ÛÛ[Z]

NÂˆXØ]Ú
›ÝØX›H	J^ÂˆYŠ	ËOš[•˜[œØXÝ[ÛŠ
JIËOœ›Û˜XÚÊ
NÂˆ›Ü™XXÚ
	Ü™X]Yš[\È\È	Ü™X]Y
P[›[šÊ	Ü™X]Y
NÂˆ›ÝÈ	NÂˆBˆ™]\›ˆÉÛÚÉÏOYK	Ùš[WÚY	ÏOŠ[
IšY	Ùš[WÜ]	ÏO‰™[	ÛÜšYÚ[˜[Ü]	ÏO‰ÜšYÚ[˜[™[	ÛZ[YWÝ\IÏO‰›ØÙ\ÜÙYZ[YK	ÜÚ^™IÏOœÝ›[Š	›ØÙ\ÜÙY
K	ÜÝÜ™YÜÚLM‰ÏO‰ÝÜ™YÚK	ÛÜšYÚ[˜[ÜÚ^™IÏOœÝ›[Š	š[ŠK	Ü]X[]IÏO‰˜[Y][Û–ÉÜ]X[]I×OÏÛ[	Ù\XØ]IÏO™˜[ÙWNÂŸK˜[ÙKNJNÂ‚‚‹ÊˆKKKKKKKKKKKKKKKH6)ö-6*¶,v)öªH6«ö,vb6aöã6b6)öa¶`v,v)ö+öãKKKKKKKKKKKKKKKH
‹Â™[˜Ý[ÛˆÜÝXœØÜš\[Û—ÙXÛÙWÝ˜[YJ	Š^Âˆ›ÜŠ	OLÉO	‰ˆ\×ÜÝš[™Ê	ŠNÉJÊÊ^Âˆ	ZœÛÛ—ÙXÛÙJ	‹YJNÂˆYŠœÛÛ—Û\ÝÙ\œ›ÜŠ
HOOR”ÓÓ—ÑT”“Ô—Ó“Ó‘JHœ™XZÎÂˆ	IÂˆBˆ™]\›ˆ	ŽÂŸB™[˜Ý[ÛˆÜÝXœØÜš\[Û—ÜÙ][™Ê	Ù^K	Y˜][[[
^Âˆž^Âˆ	QŽŽ›Û™J”ÑSPÕ˜[YH”“ÓH\ÜÙ][™ÜÈÒT‘HÙ^XOÈ‹ÉÙ^WJNÂˆYŠ	ŠH™]\›ˆÜÝXœØÜš\[Û—ÙXÛÙWÝ˜[YJ	–ÉÝ˜[YI×JNÂˆËÈ6,ö)ö,¶«ö)ö,vã6*6)È6a¶,ö+¶aø #6aö)öã6ã6ªvaÈ6*¶a¶.6ã6av)ö*ˆ6)ö-6*¶,v)öªH6,v)È6*6aø #6-vb6,v*ˆ6ã6ªH6-6ã6(H6,6+¶ã6,vaÈ6ªv,v+öaø #6)öa¶+Ë‚ˆ›Ü™XXÚ
ÉÜÝXœØÜš\[Û—ÜÙ][™ÜÉË	ÜÝXœØÜš\[Û‰Ë	Ø\ÜÝXœØÜš\[Û‰×H\È	ÛÛZ[™\’Ù^J^Âˆ	ÏQŽŽ›Û™J”ÑSPÕ˜[YH”“ÓH\ÜÙ][™ÜÈÒT‘HÙ^XOÈ‹ÉÛÛZ[™\’Ù^WJNÂˆYŠIÊHÛÛ[YNÂˆ	ØšWÜÝXœØÜš\[Û—ÙXÛÙWÝ˜[YJ	ÖÉÝ˜[YI×JNÂˆYŠ\×Ø\œ˜^J	ØšŠJ^Âˆ	ÚÜ\™Y×Ü™\XÙJ	Ë×œÝXœØÜš\[Û—ËÉË	ÉË	Ù^JNÂˆYŠ\œ˜^WÚÙ^WÙ^\ÝÊ	Ù^K	ØšŠJH™]\›ˆÜÝXœØÜš\[Û—ÙXÛÙWÝ˜[YJ	Øš–ÉÙ^WJNÂˆYŠ\œ˜^WÚÙ^WÙ^\ÝÊ	ÚÜ	ØšŠJH™]\›ˆÜÝXœØÜš\[Û—ÙXÛÙWÝ˜[YJ	Øš–ÉÚÜJNÂˆBˆBˆXØ]Ú
›ÝØX›H	J^ßBˆ™]\›ˆ	Y˜][ÂŸB™[˜Ý[ÛˆÜÝXœØÜš\[Û—Û[ÙJ
^Âˆ	˜]Ï[[Âˆ›Ü™XXÚ
ÉÜÝXœØÜš\[Û—Û[ÙIË	ÜÝXœØÜš\[Û—Ý\IË	Ø\ÜÝXœØÜš\[Û—Û[ÙI×H\È	Ê^Âˆ	WÜÝXœØÜš\[Û—ÜÙ][™Ê	Ë[
NÂˆYŠ	ˆOO[[	‰ˆ	ˆOOIÉÊ^È	˜]ÏIŽÈœ™XZÎÈBˆBˆ	O\ÝÛÝÙ\Šš[J
Ýš[™ÊJ	˜]ÏÏÉÛ›Ü›X[	ÊJJNÂˆ	[X\Ù\ÏVÂˆ	ÙÜ›Ý\Y	ÏO‰ÙÜ›Ý\	Ë	ÙÜ›Ý\ÜÝXœØÜš\[Û‰ÏO‰ÙÜ›Ý\	Ë	ÙÜ›Ý\\ÝXœØÜš\[Û‰ÏO‰ÙÜ›Ý\	Ë	ö«ö,vb6aöã	ÏO‰ÙÜ›Ý\	Ë	ö)ö-6*¶,v)öªH6«ö,vb6aöã	ÏO‰ÙÜ›Ý\	Ëˆ	Ú[™]šYX[ÜÝXœØÜš\[Û‰ÏO‰Ú[™]šYX[	Ë	Ú[™]šYX[\ÝXœØÜš\[Û‰ÏO‰Ú[™]šYX[	Ë	Ü\œÛÛ˜[	ÏO‰Ú[™]šYX[	Ë	ÜÚ[™ÛIÏO‰Ú[™]šYX[	Ë	ö)öa¶`v,v)ö+öã	ÏO‰Ú[™]šYX[	Ë	ö)ö-6*¶,v)öªH6)öa¶`v,v)ö+öã	ÏO‰Ú[™]šYX[	Ëˆ	Û›Ü›X[Ý\ÙIÏO‰Û›Ü›X[	Ë	Û›Ü›X[]\ÙIÏO‰Û›Ü›X[	Ë	Ü™YÝ[\‰ÏO‰Û›Ü›X[	Ë	Û›Û™IÏO‰Û›Ü›X[	Ë	ÛÙ™‰ÏO‰Û›Ü›X[	Ë	Ù\ØX›Y	ÏO‰Û›Ü›X[	Ë	Û›×ÜÝXœØÜš\[Û‰ÏO‰Û›Ü›X[	Ë	Û›Ë\ÝXœØÜš\[Û‰ÏO‰Û›Ü›X[	Ë	ö*6+öb6aˆ6)ö-6*¶,v)öªIÏO‰Û›Ü›X[	Ë	öav.vavb6a6ã	ÏO‰Û›Ü›X[	Ë	ö)ö,ö*¶`v)ö+öaÈ6av.vavb6a6ã	ÏO‰Û›Ü›X[	ÂˆNÂˆ	OI[X\Ù\ÖÉWOÏÉNÂˆ™]\›ˆ[—Ø\œ˜^J	KÉÛ›Ü›X[	Ë	ÙÜ›Ý\	Ë	Ú[™]šYX[	×KYJOÉN‰Û›Ü›X[	ÎÂŸB™[˜Ý[ÛˆÜÝXœØÜš\[Û—Ù[˜X›Y

^Âˆ	[ÙOWÜÝXœØÜš\[Û—Û[ÙJ
NÂˆËÈ6)öa¶*¶+¶)ö*6+v)öa6*ˆ6«ö,vb6aöã6ã6)È6)öa¶`v,v)ö+öã6aöavã6-6aÈ6*6aÈ6av.va¶ã6`v.v)öa6*6b6+öaˆ6)ö-6*¶,v)öªH6)ö,ö*¶&È6)öã6aˆ6ªv)ö,H6a¶)ö,ö)ö,¶«ö)ö,vãˆËÈ6a¶,ö+¶aø #6aö)öã6`¶*6a6ã6,v)È6ªvaÈ[ÙH6,6+¶ã6,vaÈ6-6+öaÈ6b6a6ãÚXÚØ›Þ6,6+¶ã6,vaÈ6a¶-6+öaÈ6*6b6+ö#6)ö-va6)ö+H6avã8 #6ªva¶+Ë‚ˆYŠ	[ÙHOOIÛ›Ü›X[	ÊH™]\›ˆYNÂˆ	WÜÝXœØÜš\[Û—ÜÙ][™Ê	ÜÝXœØÜš\[Û—Ù[˜X›Y	Ë˜[ÙJNÂˆYŠ\×Ø›ÛÛ
	ŠJ\™]\›ˆ	ŽÂˆYŠ\×Û[Y\šXÊ	ŠJ\™]\›ˆ
[
IOOLNÂˆ™]\›ˆ[—Ø\œ˜^JÝÛÝÙ\Šš[J
Ýš[™ÊIŠJKÉÌIË	ÝYIË	ÞY\ÉË	ÛÛ‰Ë	Ù[˜X›Y	Ë	ö`v.v)öa	×KYJNÂŸB™[˜Ý[ÛˆÜÝXœØÜš\[Û—Ø[[Ý[
	[ÙJ^Âˆ	Ù^\ÏI[ÙOOOIÙÜ›Ý\	ÂˆÈÉÜÝXœØÜš\[Û—ÙÜ›Ý\Ø[[Ý[	Ë	ÙÜ›Ý\ÜÝXœØÜš\[Û—Ø[[Ý[	Ë	ÜÝXœØÜš\[Û—Ø[[Ý[ÙÜ›Ý\	×BˆˆÉÜÝXœØÜš\[Û—Ú[™]šYX[Ø[[Ý[	Ë	Ú[™]šYX[ÜÝXœØÜš\[Û—Ø[[Ý[	Ë	ÜÝXœØÜš\[Û—Ø[[Ý[Ú[™]šYX[	Ë	ÜÝXœØÜš\[Û—Ý\Ù\—Ø[[Ý[	×NÂˆ›Ü™XXÚ
	Ù^\È\È	Ê^È	WÜÝXœØÜš\[Û—ÜÙ][™Ê	Ë[
NÈYŠ	ˆOO[[	‰ˆ	ˆOOIÉÊH™]\›ˆX^

[
\™Y×Ü™\XÙJ	ËÖ×ŒNWKÉË	ÉË
Ýš[™ÊIŠJNÈBˆ™]\›ˆÂŸB™[˜Ý[ÛˆÜÝXœØÜš\[Û—Ù^\×ÛY
	[[
^ÈYŠI[[
\™]\›ˆÈ	›ÝÏ[™]È]U[YR[[]]X›J	Û›ÝÉË™]È]U[YV›Û™J	Ð\ÚXKÕZ˜[‰ÊJNÈ	[™[™]È]U[YR[[]]X›J	[[™]È]U[YV›Û™J	Ð\ÚXKÕZ˜[‰ÊJNÈYŠ	[™	›ÝÊ\™]\›ˆÈ™]\›ˆX^

[
I›ÝËO™Y™Š	[™
KO™›Ü›X]
	ÉXIÊJÌJNÈB™[˜Ý[ÛˆÜÝXœØÜš\[Û—ÜÝ]\×Ù›Ü—Ý\Ù\Š	J^Âˆ	[ÙOWÜÝXœØÜš\[Û—Û[ÙJ
NÈ	[˜X›YWÜÝXœØÜš\[Û—Ù[˜X›Y

NÂˆYŠI[˜X›Y	[ÙOOOIÛ›Ü›X[	ÊH™]\›ˆÉÙ[˜X›Y	ÏO™˜[ÙK	Û[ÙIÏO‰Û›Ü›X[	Ë	ØXÝ]™IÏOYK	Ù^\×ÛY	ÏO›[	ÛX™[	ÏO‰ö)ö,ö*¶`v)ö+öaÈ6av.vavb6a6ã	×NÂˆ	ZYJ[
IVÉÚY	×NÈ	•\Ù\QŽŽ›Û™J”ÑSPÕX[˜YÙ\—ÚY”“ÓH\Ù\œÈÒT‘HYOÈ‹ÉZYJOÎ–×NÈ	›ÝÏQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓH\Ù\—ÜÝXœØÜš\[ÛœÈÒT‘H\Ù\—ÚYOÈ‹ÉZYJNÂˆ	[[I›ÝÖÉÙ^\™\×Ø]	×OÏÛ[È	XÝ]™OI[[	‰ˆÝÝ[YJ	[[
O][YJ
NÂˆYŠ	[ÙOOOIÙÜ›Ý\	Ê^Âˆ	Ü›Ý\QŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHÜ›Ý\ÜÝXœØÜš\[ÛœÈÔ‘Tˆ–HYTÐÈSRUHŠNÈ	[[IÜ›Ý\ÉÙ^\™\×Ø]	×OÏÛ[È	XÝ]™OI[[	‰œÝÝ[YJ	[[
O][YJ
NÂˆ™]\›ˆÉÙ[˜X›Y	ÏOYK	Û[ÙIÏO‰ÙÜ›Ý\	Ë	ÛX™[	ÏO‰ö)ö-6*¶,v)öªH6«ö,vb6aöã	Ë	ØXÝ]™IÏOŠ›ÛÛ
IXÝ]™K	Ù^\×ÛY	ÏO—ÜÝXœØÜš\[Û—Ù^\×ÛY
	[[
K	Ù^\™\×Ø]	ÏO‰[[	Ø[[Ý[	ÏO—ÜÝXœØÜš\[Û—Ø[[Ý[
	ÙÜ›Ý\	ÊK	ØØ[—Ü^IÏO™[\J	•\Ù\–ÉÛX[˜YÙ\—ÚY	×JWNÂˆBˆ™]\›ˆÉÙ[˜X›Y	ÏOYK	Û[ÙIÏO‰Ú[™]šYX[	Ë	ÛX™[	ÏO‰ö)ö-6*¶,v)öªH6)öa¶`v,v)ö+öã	Ë	ØXÝ]™IÏOŠ›ÛÛ
IXÝ]™K	Ù^\×ÛY	ÏO—ÜÝXœØÜš\[Û—Ù^\×ÛY
	[[
K	Ù^\™\×Ø]	ÏO‰[[	Ø[[Ý[	ÏO—ÜÝXœØÜš\[Û—Ø[[Ý[
	Ú[™]šYX[	ÊK	ØØ[—Ü^IÏOYWNÂŸB™[˜Ý[ÛˆÜÝXœØÜš\[Û—Ü^[Y[Ù[
	Y
^Ü™]\›ˆŽŽ›Û™J”ÑSPÕÜŠ‹KœÛ™KK›X[˜YÙ\—ÚY”“ÓHÝXœØÜš\[Û—Ü^[Y[ÈÜ“ÒSˆ\Ù\œÈHÓˆKšY\Ü\Ù\—ÚYÒT‘HÜšYOÈ‹Ê[
IYJNßB™[˜Ý[ÛˆÜÝXœØÜš\[Û—ÜÝ\ÝÚÙ[Š	
^Ü™]\›ˆ	ÜÝX—ÉËŠ[
IÉÚY	×K‰×ÉËœÝXœÝŠ\Ú
	ÜÚLM‰Ë
Ýš[™ÊIÉÚ[›ÚXÙWÜ^[ØY	×JKLŠNßB™[˜Ý[ÛˆÜÝXœØÜš\[Û—ÛX\š×ÜZY
		]OV×J^Âˆ	œ™\ÚWÜÝXœØÜš\[Û—Ü^[Y[Ù[

[
IÉÚY	×JNÈYŠIœ™\Ú
\™]\›ˆ˜[ÙNÂˆŽŽ™^XÊ•TUHÝXœØÜš\[Û—Ü^[Y[ÈÑUÝ]\ÏIÜZY	Ë›ÝšY\—Ý˜[œØXÝ[Û—ÚYOËZYØ]S“ÕÊ
K˜]×Ü^[ØYOÈÒT‘HYOÈ‹ÊÝš[™ÊJ	]VÉÜ›ÝšY\—Ü^[Y[ØÚ\™ÙWÚY	×OÏÉ]VÉØ˜[WÜ^[Y[ØÚ\™ÙWÚY	×OÏÉÉÊKœÛÛ—Ù[˜ÛÙJ	]K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
[
Iœ™\ÚÉÚY	×WJNÂˆ	Ý\Y]J	ÖK[KYšNœÉÊNÈ	[™Y]J	ÖK[KYšNœÉËÝÝ[YJ	ÊÌÌ^\ÉÊJNÂˆYŠ	œ™\ÚÉÛ[ÙI×OOOIÙÜ›Ý\	ÊHŽŽ™^XÊ’S”ÑT•S•ÈÜ›Ý\ÜÝXœØÜš\[ÛœÊ^Y\—Ý\Ù\—ÚYÝ\×Ø]^\™\×Ø][[Ý[Ý]\Ë^[Y[ÚYÜ™X]YØ]
HSQTÊËËËË	ØXÝ]™IËË“ÕÊ
JH‹Ê[
Iœ™\ÚÉÝ\Ù\—ÚY	×K	Ý\	[™
[
Iœ™\ÚÉØ[[Ý[	×K
[
Iœ™\ÚÉÚY	×WJNÂˆ[ÙHŽŽ™^XÊ’S”ÑT•S•È\Ù\—ÜÝXœØÜš\[ÛœÊ\Ù\—ÚYÝ\×Ø]^\™\×Ø][[Ý[Ý]\Ë^[Y[ÚYÜ™X]YØ]
HSQTÊËËËË	ØXÝ]™IËË“ÕÊ
JHÓˆTPÐUHÑVHTUHÝ\×Ø]USQTÊÝ\×Ø]
K^\™\×Ø]USQTÊ^\™\×Ø]
K[[Ý[USQTÊ[[Ý[
KÝ]\ÏIØXÝ]™IË^[Y[ÚYUSQTÊ^[Y[ÚY
H‹Ê[
Iœ™\ÚÉÝ\Ù\—ÚY	×K	Ý\	[™
[
Iœ™\ÚÉØ[[Ý[	×K
[
Iœ™\ÚÉÚY	×WJNÂˆ™]\›ˆYNÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KÜÝXœØÜš\[Û‹ÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^ÉÝWÜÝXœØÜš\[Û—ÜÝ]\×Ù›Ü—Ý\Ù\Š	JNÜ™]\›ˆÉÛÚÉÏOYK	ÜÝXœØÜš\[Û‰ÏO‰Ý	ÙY™™XÝ]™WÛ[ÙIÏO‰ÝÉÛ[ÙI×OÏÉÛ›Ü›X[	Ë	ÜÙ\™\—Ý[YIÏO™]J	ØÉÊWNßK˜[ÙKNJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜÝXœØÜš\[Û‹Ü^[Y[	Ë[˜Ý[ÛŠ		‹	J^ÂˆËÈ6+ö,H6+v)öa6*ˆ6*6+öb6aˆ6)ö-6*¶,v)öªH6aöã6¡ˆ6-vb6,v*¶+v,ö)ö*6ã6,ö)ö+¶*¶aÈ6a¶avã8 #6-6b6+È6b6*¶b6ªvaˆ6ªvã6`H6o¶b6a6a¶ã6,ˆ6*6,v,v,öã6a¶avã8 #6«ö,v+ö+Ë‚ˆYŠÜÝXœØÜš\[Û—Û[ÙJ
OOOIÛ›Ü›X[	ÈWÜÝXœØÜš\[Û—Ù[˜X›Y

JHÂˆ™]\›ˆÉÛÚÉÏOYK	ÜÚÚ\Y	ÏOYK	ÜÝXœØÜš\[Û‰ÏO—ÜÝXœØÜš\[Û—ÜÝ]\×Ù›Ü—Ý\Ù\Š	JK	ÛY\ÜØYÙIÏO‰ö,ö)öav)öa¶aÈ6+ö,H6+v)öa6*ˆ6*6+öb6aˆ6)ö-6*¶,v)öªH6)ö,ö*ˆ6b6a¶ã6)ö,¶ã6*6aÈ6-vb6,v*¶+v,ö)ö*6a¶+ö)ö,v+Ë‰×NÂˆBˆ	ÝWÜÝXœØÜš\[Û—ÜÝ]\×Ù›Ü—Ý\Ù\Š	JNÈYŠ[\J	ÝÉÙ[˜X›Y	×JJHŽ™\œ›ÜŠ	ö)ö-6*¶,v)öªH6,ö)öav)öa¶aÈ6`v.v)öa6a¶ã6,ö*‰ËŒŠNÈYŠ[\J	ÝÉØØ[—Ü^I×JJHŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6)ö-6*¶,v)öªH6«ö,vb6aöã6`v`¶-È6*¶b6,ö-È6av+öã6,H6)ö+6,v)öã6ã6)öa¶+6)öaH6avã8 #6-6b6+ÉËÊNÂˆ	[[Ý[J[
IÝÉØ[[Ý[	×NÈYŠ	[[Ý[L
HŽ™\œ›ÜŠ	öav*6a6.ˆ6)ö-6*¶,v)öªH6+ö,H6*¶a¶.6ã6av)ö*ˆ6*¶.vã6ã6aˆ6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆ	›ÝšY\]š[J
Ýš[™ÊWÜÝXœØÜš\[Û—ÜÙ][™Ê	Ø˜[WÜ›ÝšY\—ÝÚÙ[‰Ë	ÉÊJNÈYŠ	›ÝšY\OOIÉÊHŽ™\œ›ÜŠ	ö*¶b6ªvaˆ6o¶,v+ö)ö+¶*ˆ6ªvã6`H6o¶b6a6*6a6aÈ6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆ	^[ØYIÜÝXœØÜš\[ÛŽ‰Ë‰ÝÉÛ[ÙI×K‰Î‰ËŠ[
IVÉÚY	×K‰Î‰Ë˜š[Œš^
˜[™ÛWØž]\Ê
JNÂˆ	YQŽŽš[œÙ\
’S”ÑT•S•ÈÝXœØÜš\[Û—Ü^[Y[Ê\Ù\—ÚY[ÙK[[Ý[Ý]\Ë[›ÚXÙWÜ^[ØYÜ™X]YØ]
HSQTÊËËË	Ü[™[™ÉËË“ÕÊ
JH‹Ê[
IVÉÚY	×K	ÝÉÛ[ÙI×K	[[Ý[	^[ØYJNÂˆ	^OWÜÝXœØÜš\[Û—Ü^[Y[Ù[
	Y
NÈ	ÚÙ[WÜÝXœØÜš\[Û—ÜÝ\ÝÚÙ[Š	^JNÈ	[šÏWØÛÛ\[žWØ˜[WØ›ÝÛ[šÊ	ÚÙ[ŠNÂˆ™]\›ˆÉÛÚÉÏOYK	Ü^[Y[ÚY	ÏO‰Y	ÜÝ]\ÉÏO‰Ü[™[™ÉË	Ø›ÝÛ[šÉÏO‰[šË	ÛY\ÜØYÙIÏO‰ö*6,v)öã6+ö,vã6)ö`v*ˆ6-vb6,v*¶+v,ö)ö*6#6a6ã6a¶ªH6,v*6)ö*ˆ6*6a6aÈ6,v)È6*6)ö,ˆ6ªva¶ã6+Ë‰×NÂŸK˜[ÙKNJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜÝXœØÜš\[Û‹Ü^[Y[\Ý]\ËÞÚYIË[˜Ý[ÛŠ		‹	J^ÉWÜÝXœØÜš\[Û—Ü^[Y[Ù[

[
IÉÚY	×JNÚYŠI
RŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÚYŠ
[
IÉÝ\Ù\—ÚY	×HOOJ[
IVÉÚY	×JRŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6av+6)ö,ˆ6a¶ã6,ö*‰ËÊNÜ™]\›ˆÉÛÚÉÏOYK	ÜÝ]\ÉÏO‰ÉÜÝ]\É×K	ÜÝXœØÜš\[Û‰ÏO—ÜÝXœØÜš\[Û—ÜÝ]\×Ù›Ü—Ý\Ù\Š	JWNßK˜[ÙKNJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÜ^[Y[	Ë[˜Ý[ÛŠ		‹	J^Âˆ	YJ[
J	–ÉÜ™\]Y\ÝÚY	×OÏÌ
NÈ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y
	Y	K˜[ÙJNÈ	Y]ÙI–ÉÛY]Ù	×OÏÉÉÎÈYŠZ[—Ø\œ˜^J	Y]ÙÉØ˜[WÝØ[]	Ë	ØØ\™Ý×ØØ\™	×KYJJHŽ™\œ›ÜŠ	ö,vb6-6o¶,v+ö)ö+¶*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆ	ØÜÏWØÛÛ\[žWÜ™\]Z\™YÙØÜ×ÜÝ]J	™\JNÈYŠIØÜÖÉØÛÛ\]I×JHŽ™\œ›ÜŠ	ö)ö*6*¶+ö)È6aöavaÈ6av+ö)ö,vªH6)öa6,¶)öavã6,v)È6*6)ö,v«ö,6)ö,vã6ªva¶ã6+Îˆ	Ëš[\ÙJ	Ë	Ë	ØÜÖÉÛZ\ÜÚ[™É×JKŒŠNÂˆYŠ
[
I™\VÉØ[[Ý[	×OL
^ÈŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÛY]ÙOË^[Y[ÜÝ]\ÏIÜZY	ËÝ]\ÏIÜ[™[™×Ü™]šY]ÉÈÒT‘HYOÈ‹ÉY]Ù	YJNÈØÛÛ\[žWÛÙÊ	Y	VÉÚY	×K	Ü^[Y[ÝØZ]™Y	Ë	ö*¶.v,v`vaÈ6+¶+öav*ˆ6-v`v,H6)ö,ö*‰ÊNÈ™]\›ˆÉÛÚÉÏOYK	ÜÝ]\ÉÏO‰ÜZY	Ë	Ü™\]Y\ÝÜÝ]\ÉÏO‰Ü[™[™×Ü™]šY]É×NÈBˆYŠ	Y]ÙOOIØØ\™Ý×ØØ\™	ÊH™]\›ˆØÛÛ\[žWØØ\™ÜÝX›Z]
	™\K	K	‹
NÂˆYŠWØÛÛ\[žWÜÙ][™×ÙÙ]
	Ø˜[WÜ^[Y[Ù[˜X›Y	Ë˜[ÙJJHŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6*6a6aÈ6.¶ã6,v`v.v)öa6)ö,ö*‰ËŒŠNÂˆ	›ÝšY\]š[J
Ýš[™ÊWØÛÛ\[žWÜÙ][™×ÙÙ]
	Ø˜[WÜ›ÝšY\—ÝÚÙ[‰Ë	ÉÊJNÈYŠ	›ÝšY\OOIÉÊHŽ™\œ›ÜŠ	ö*¶b6ªvaˆ6o¶,v+ö)ö+¶*ˆ6ªvã6`H6o¶b6a6*6a6aÈ6+ö,H6*¶a¶.6ã6av)ö*ˆ6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆYŠXÛ\Ü×Ù^\ÝÊ	Ð˜[P›Ý	Ê_P˜[P›ÝŽš\ÕÚÙ[Š
JHŽ™\œ›ÜŠ	ö*¶b6ªvaˆ6*6)ö,¶b6ã6*6a6aÈ6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆ	^[ØYIØÛÛ\[žWÜ™\]Y\Ý‰Ë‰Y‰Î‰Ë˜š[Œš^
˜[™ÛWØž]\Ê
JNÂˆ	YQŽŽš[œÙ\
’S”ÑT•S•ÈÛÛ\[žWÜ™\]Y\ÝÜ^[Y[Ê™\]Y\ÝÚYY]Ù[[Ý[Ý]\Ë[›ÚXÙWÜ^[ØY^Y\—Û›ÝK˜]×Ü^[ØY
HSQTÊËËË	Ü[™[™ÉËËËÊH‹ÉY	Y]Ù
[
I™\VÉØ[[Ý[	×K	^[ØY	–ÉÛ›ÝI×OÏÛ[œÛÛ—Ù[˜ÛÙJÉÜÝYÙIÏO‰ØÜ™X]Y	×K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÂˆ	^[Y[WØÛÛ\[žWÜ^[Y[Ù[
	Y
NÂˆ	Ý\ÚÙ[WØÛÛ\[žWØ˜[WÜ^[Y[ÜÝ\ÝÚÙ[Š	^[Y[
NÂˆ	›Ý[šÏWØÛÛ\[žWØ˜[WØ›ÝÛ[šÊ	Ý\ÚÙ[ŠNÂˆËÈ6)öã6aˆ6av,öã6,H6a¶*6)öã6+È6ava¶*¶.6,H6-6*6ªvaöe6*6a6aÈ6ã6)È6+ö,v«ö)öaÈ6o¶ã6)öavªH6*6av)öa¶+ö&È6+ö,H6.¶ã6,H6)öã6aˆ6-vb6,v*‚ˆËÈ[Y[Ý]6ªvb6*¶)öaÈ6)öoˆ6*6)ö.v*È6a¶av)öã6-0ªö)ö*¶-v)öa6*6aÈ6,ö,vb6,H6avavªvaˆ6a¶-6+ð®È6avã8 #6-6b6+ö#6+ö,H6+v)öa6ã6ªvaÈ6,vªvb6,v+ÂˆËÈ6o¶,v+ö)ö+¶*ˆ6+ö,H6,ö,vb6,H6,ö)ö+¶*¶aÈ6-6+öaÈ6)ö,ö*‹ˆ6-vb6,v*¶+v,ö)ö*6o¶,È6)ö,ˆ6*6)ö,¶-6+öaˆ6a6ã6a¶ªH6b6+ö,vã6)ö`v*ˆÜÝ\6+ö,BˆËÈ6b6*8 #6aöb6ªH6*6a6aÈ6)ö,v,ö)öa6avã8 #6-6b6+Ëˆ6)ö,v,ö)öa6o¶ã6)öavªKö*6a6aÈ6a¶ã6,ˆ6)ö,ˆ6+öªvavaø #6aö)öã6av,ö*¶`¶a6)öa¶+6)öaH6avã8 #6«öã6,v+Ë‚ˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑU\ÝÙ\œ›ÜIØ]ØZ][™×Ø›ÝÜÝ\	Ë˜]×Ü^[ØYOÈÒT‘HYOÈ‹ÚœÛÛ—Ù[˜ÛÙJÉÜÝYÙIÏO‰Ø]ØZ][™×Ø›ÝÜÝ\	Ë	ÜÝ\ÝÚÙ[‰ÏO‰Ý\ÚÙ[—K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	YJNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÛY]ÙIØ˜[WÝØ[]	Ë^[Y[ÜÝ]\ÏIÜ[™[™ÉËÝ]\ÏIÜ^[Y[Ü[™[™ÉÈÒT‘HYOÈ‹ÉYJNÂˆØÛÛ\[žWÛÙÊ	Y	VÉÚY	×K	Ø˜[WØ›ÝÛ[š×ØÜ™X]Y	Ë	öa6ã6a¶ªH6b6,vb6+È6*6aÈ6,v*6)ö*ˆ6*6,v)öã6o¶,v+ö)ö+¶*ˆ6)öã6+6)ö+È6-6+ÉËÉÜ^[Y[ÚY	ÏO‰YJNÂˆ™]\›ˆÉÛÚÉÏOYK	Ü^[Y[ÚY	ÏO‰Y	ÜÝ]\ÉÏO‰Ü[™[™ÉË	Ü™\]Y\ÝÜÝ]\ÉÏO‰Ü^[Y[Ü[™[™ÉË	Ú[›ÚXÙWÜÙ[	ÏO™˜[ÙK	Ü™\]Z\™\×Ø›ÝÜÝ\	ÏOYK	Ø›ÝÛ[šÉÏO‰›Ý[šË	Û[š×Ù[]™\žIÏO–ÉÜÛ\ÉÏO™˜[ÙK	Ø˜[IÏO™˜[ÙK	Ù\œ›ÜœÉÏO–×WK	ÛY\ÜØYÙIÏO‰öa6ã6a¶ªH6o¶,v+ö)ö+¶*ˆ6)öã6+6)ö+È6-6+Ëˆ6*6,v)öã6+ö,vã6)ö`v*ˆ6-vb6,v*¶+v,ö)ö*6#6a6ã6a¶ªH6,v)È6+ö,H6*6a6aÈ6*6)ö,ˆ6ªva¶ã6+Ë‰×NÂŸK˜[ÙKNJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÜ^[Y[\Ý]\ËÞÚYIË[˜Ý[ÛŠ		‹	J^Âˆ	^[Y[WØÛÛ\[žWÜ^[Y[Ù[

[
IÉÚY	×JNÂˆYŠI^[Y[
HŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆYŠ
[
I^[Y[ÉÝ\Ù\—ÚY	×HOOJ[
IVÉÚY	×JHŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6av+6)ö,ˆ6a¶ã6,ö*‰ËÊNÂˆYŠ[—Ø\œ˜^J
Ýš[™ÊI^[Y[ÉÜÝ]\É×KÉÜ™XÚXÚÛÝ]	Ë	Ü[™[™É×KYJH	‰ˆY[\J	^[Y[ÉÜ›ÝšY\—Ý˜[œØXÝ[Û—ÚY	×JJHØÛÛ\[žWÜ^[Y[Ú[œ]Z\™J	^[Y[
NÂˆ	œ™\ÚWØÛÛ\[žWÜ^[Y[Ù[

[
I^[Y[ÉÚY	×JNÂˆYŠ
	œ™\ÚÉÜÝ]\É×OÏÉÉÊOOOIÜZY	È	‰ˆ

	œ™\ÚÉÜ™\]Y\ÝÜ^[Y[ÜÝ]\É×OÏÉÉÊHOOIÜZY	È
	œ™\ÚÉÜ™\]Y\ÝÜÝ]\É×OÏÉÉÊOOOIÜ^[Y[Ü[™[™ÉÊJ^ÈØÛÛ\[žWÜ^[Y[ÛX\š×ÜZY
	œ™\Ú×K	ÜÝ]\×Ü™\Z\‰ÊNÈ	œ™\ÚWØÛÛ\[žWÜ^[Y[Ù[

[
I^[Y[ÉÚY	×JNÈBˆ™]\›ˆÉÛÚÉÏOYK	Ü^[Y[ÚY	ÏOŠ[
Iœ™\ÚÉÚY	×K	ÜÝ]\ÉÏO‰œ™\ÚÉÜÝ]\É×K	Ü™\]Y\ÝÜÝ]\ÉÏO‰œ™\ÚÉÜ™\]Y\ÝÜÝ]\É×K	Ü^[Y[ÜÝ]\ÉÏO‰œ™\ÚÉÜ™\]Y\ÝÜ^[Y[ÜÝ]\É×K	Ý˜[œØXÝ[Û—ÚY	ÏO‰œ™\ÚÉÝ˜[œØXÝ[Û—ÚY	×OÏÛ[	Ü›ÝšY\—Ý˜[œØXÝ[Û—ÚY	ÏO‰œ™\ÚÉÜ›ÝšY\—Ý˜[œØXÝ[Û—ÚY	×OÏÛ[	Û\ÝÙ\œ›Ü‰ÏO‰œ™\ÚÉÛ\ÝÙ\œ›Ü‰×OÏÛ[	Ý™\šYšYYØ]	ÏO‰œ™\ÚÉÝ™\šYšYYØ]	×OÏÛ[NÂŸK˜[ÙKNJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝØØ\™\^[Y[	Ë[˜Ý[ÛŠ		‹	J^Âˆ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y

[
J	–ÉÜ™\]Y\ÝÚY	×OÏÌ
K	K˜[ÙJNÉØÜÏWØÛÛ\[žWÜ™\]Z\™YÙØÜ×ÜÝ]J	™\JNÚYŠIØÜÖÉØÛÛ\]I×JRŽ™\œ›ÜŠ	ö)ö*6*¶+ö)È6aöavaÈ6av+ö)ö,vªH6)öa6,¶)öavã6,v)È6*6)ö,v«ö,6)ö,vã6ªva¶ã6+ÉËŒŠNÜ™]\›ˆØÛÛ\[žWØØ\™ÜÝX›Z]
	™\K	K	‹
NÂŸK˜[ÙKNJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÝ\ØY\^[Y[\™XÙZ\	Ë[˜Ý[ÛŠ		‹	J^ÂˆËÈÛÛ\]Xš[]H[™Ú[Ø[››ÝÛZ[H[ˆ[XYÙHØ\È\ØYYÜˆZYÚ[ˆ]ˆËÈÛ›H™]\›œÈHØ[›ÛšXØ[\ØYT“ˆ™]™\ˆ™]\›ˆÚÏ]YHÚ]Ý]ž]\Ë‚ˆØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y

[
J	–ÉÜ™\]Y\ÝÚY	×OÏÌ
K	K˜[ÙJNÂˆŽ™\œ›ÜŠ	ö*¶-vb6ã6,H6,v,öã6+È6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*¶&È6`v)öã6a”È6,v)È6+ö,H6av,öã6,HØ\KØÛÛ\[žK\™\]Y\ÝÝ\ØY6*6)ÈØÝ[Y[Ý\OXØ\™Ý×ØØ\™Ü™XÙZ\6*6)ö,v«ö,6)ö,vã6ªva¶ã6+Ë‰ËŒŠNÂŸK˜[ÙKNJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝØØ\™\^[Y[ÞÚYIË[˜Ý[ÛŠ		‹	J^Âˆ	WØÛÛ\[žWØØ\™Ü^[Y[Ù[

[
IÉÚY	×JNÚYŠI
RŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÚYŠ
[
IÉÜ™\]Y\ÝÝ\Ù\—ÚY	×HOOJ[
IVÉÚY	×JRŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6av+6)ö,ˆ6a¶ã6,ö*‰ËÊNÜ™]\›ˆÉÛÚÉÏOYK	Ú][IÏO‰NÂŸK˜[ÙKNJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝØØ\™\^[Y[Ü™\ÝX›Z]	Ë[˜Ý[ÛŠ		‹	J^Âˆ	^[Y[YJ[
J	–ÉÜ^[Y[ÚY	×OÏÌ
NÉWØÛÛ\[žWØØ\™Ü^[Y[Ù[
	^[Y[Y
NÚYŠI
RŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÚYŠ
[
IÉÜ™\]Y\ÝÝ\Ù\—ÚY	×HOOJ[
IVÉÚY	×JRŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6av+6)ö,ˆ6a¶ã6,ö*‰ËÊNÉ™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y

[
IÉÜ™\]Y\ÝÚY	×K	K˜[ÙJNÜ™]\›ˆØÛÛ\[žWØØ\™ÜÝX›Z]
	™\K	K	‹	^[Y[Y
NÂŸK˜[ÙKNJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ØÛÛ\[žKXØ\™\^[Y[ÉË[˜Ý[ÛŠ		‹	J^Âˆ	Ý]\Ï]š[J
Ýš[™ÊJ	ÑÑUÉÜÝ]\É×OÏÉÜ[™[™ÉÊJNÉÚ\™OVÉÌOLI×NÉ\™ÜÏV×NÚYŠ	Ý]\ÈOOIÉÊ^ÉÚ\™V×OIØÜœÝ]\ÏOÉÎÉ\™ÜÖ×OIÝ]\Îß\™]\›ˆÉÛÚÉÏOYK	Ú][\ÉÏO‘ŽŽ˜[
”ÑSPÕÜŠ‹‹˜XÚÚ[™×ØÛÙH™\]Y\ÝÝ˜XÚÚ[™Ë]H™\]Y\ÝÝ]KÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJH\Ù\—Û˜[YH”“ÓHÛÛ\[žWØØ\™Ü^[Y[ÈÜ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÈˆÓˆ‹šYXÜœ™\]Y\ÝÚY“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÓˆšY\‹œ™\]Y\ÝÝ\WÚYQ•“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšYXÜ\Ù\—ÚYÒT‘H‹š[\ÙJ	ÈS‘	Ë	Ú\™JKˆˆÔ‘Tˆ–HÜšYTÐÈSRUL‹	\™ÜÊWNÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÜ^[Y[[[šËÜÙ[™	Ë[˜Ý[ÛŠ		‹	J^Âˆ	^[Y[WØÛÛ\[žWÜ^[Y[Ù[

[
J	–ÉÜ^[Y[ÚY	×OÏÌ
JNÂˆYŠI^[Y[
HŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆYŠ
[
I^[Y[ÉÝ\Ù\—ÚY	×HOOJ[
IVÉÚY	×JHŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6av+6)ö,ˆ6a¶ã6,ö*‰ËÊNÂˆYŠ
Ýš[™ÊI^[Y[ÉÛY]Ù	×HOOIØ˜[WÝØ[]	ÊHŽ™\œ›ÜŠ	ö)öã6aˆ6o¶,v+ö)ö+¶*ˆ6)ö,ˆ6a¶b6.H6ªvã6`H6o¶b6a6*6a6aÈ6a¶ã6,ö*‰ËŒŠNÂˆ	Ú[›™[JÝš[™ÊJ	–ÉØÚ[›™[	×OÏÉØ›Ý	ÊNÈYŠZ[—Ø\œ˜^J	Ú[›™[ÉÜÛ\ÉË	Ø˜[IË	Ø›Ý	×KYJJH	Ú[›™[IØ›Ý	ÎÂˆ	[šÏWØÛÛ\[žWØ˜[WØ›ÝÛ[šÊØÛÛ\[žWØ˜[WÜ^[Y[ÜÝ\ÝÚÙ[Š	^[Y[
JNÂˆYŠ	[šÏOOIÉÊHŽ™\œ›ÜŠ	öa6ã6a¶ªH6*6)ö,¶b6ã6*6a6aÈ6+ö,H6*¶a¶.6ã6av)ö*ˆ6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆ	[]™\žOWØÛÛ\[žWÙ[]™\—Ü^[Y[Û[šÊ	^[Y[	[šË	Ú[›™[
[
IVÉÚY	×JNÂˆØÛÛ\[žWÛÙÊ
[
I^[Y[ÉÜ™\]Y\ÝÚY	×K
[
IVÉÚY	×K	Ü^[Y[Û[š×ÜÙ[	Ë	öa6ã6a¶ªH6o¶,v+ö)ö+¶*ˆ6*6a6aÈ6)ö,v,ö)öa6-6+ÉËÉØÚ[›™[	ÏO‰Ú[›™[	Ù[]™\žIÏO‰[]™\žWJNÂˆ™]\›ˆÉÛÚÉÏOYK	Ø›ÝÛ[šÉÏO‰[šË	Ù[]™\žIÏO‰[]™\žWNÂŸK˜[ÙKNJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÜ^[Y[\™\Ù[™	Ë[˜Ý[ÛŠ		‹	J^Âˆ	^[Y[WØÛÛ\[žWÜ^[Y[Ù[

[
J	–ÉÜ^[Y[ÚY	×OÏÌ
JNÂˆYŠI^[Y[
HŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆYŠ
[
I^[Y[ÉÝ\Ù\—ÚY	×HOOJ[
IVÉÚY	×JHŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6av+6)ö,ˆ6a¶ã6,ö*‰ËÊNÂˆYŠ	^[Y[ÉÛY]Ù	×HOOIØ˜[WÝØ[]	ÊHŽ™\œ›ÜŠ	ö)öã6aˆ6o¶,v+ö)ö+¶*ˆ6)ö,ˆ6a¶b6.H6ªvã6`H6o¶b6a6*6a6aÈ6a¶ã6,ö*‰ËŒŠNÂˆYŠ	^[Y[ÉÜÝ]\É×OOOIÜZY	ÊH™]\›ˆÉÛÚÉÏOYK	ÜÝ]\ÉÏO‰ÜZY	×NÂˆ	›ÝšY\]š[J
Ýš[™ÊWØÛÛ\[žWÜÙ][™×ÙÙ]
	Ø˜[WÜ›ÝšY\—ÝÚÙ[‰Ë	ÉÊJNÈYŠ	›ÝšY\OOIÉÊHŽ™\œ›ÜŠ	ö*¶b6ªvaˆ6o¶,v+ö)ö+¶*ˆ6*6a6aÈ6*¶a¶.6ã6aH6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆ	Ú]P˜[P›ÝŽ™š[™Ú]›Ü•\Ù\Š
[
IVÉÚY	×JNÈYŠIÚ]
HŽ™\œ›ÜŠ	ö+v,ö)ö*6*6a6aÈ6-6av)È6*6aÈ6,ö)öav)öa¶aÈ6av*¶-va6a¶ã6,ö*‰ËŒŠNÂˆ	ÝÏJÝš[™ÊWØÛÛ\[žWÜÙ][™×ÙÙ]
	Ø˜[WÚ[›ÚXÙWÜÝ×Ý\›	Ë	ÉÊNÂˆ	™\ÏP˜[P›ÝŽœÙ[™[›ÚXÙJ	Ú]X—ÜÝXœÝŠ
Ýš[™ÊI^[Y[ÉÜ™\]Y\ÝÝ]I×KÌŠK	öaö,¶ã6a¶aÈ6+ö,v+¶b6)ö,ö*ˆ	Ë‰^[Y[ÉÜ™\]Y\ÝÝ˜XÚÚ[™É×K‰È6+ö,H6,ö)öav)öa¶aÈ6+¶-öã6)ö,IË
Ýš[™ÊI^[Y[ÉÚ[›ÚXÙWÜ^[ØY	×K
[
I^[Y[ÉØ[[Ý[	×K	›ÝšY\‹	ÝËÊNÂˆYŠ[\J	™\ÖÉÛÚÉ×JJ^ÈŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑU\ÝÙ\œ›ÜOË˜]×Ü^[ØYOÈÒT‘HYOÈ‹ÊÝš[™ÊJ	™\ÖÉÙ\ØÜš\[Û‰×OÏÉ™\ÖÉÙ\œ›Ü‰×OÏÉÚ[›ÚXÙWÜ™\Ù[™Ù˜Z[Y	ÊKœÛÛ—Ù[˜ÛÙJ	™\Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
[
I^[Y[ÉÚY	×WJNÈŽ™\œ›ÜŠ	ö)ö,v,ö)öa6av+6+ö+È6-vb6,v*¶+v,ö)ö*6a¶)öavb6`v`ˆ6*6b6+ÉËŒŠNÈBˆ	Y\ÜØYÙRYI™\ÖÉÜ™\Ý[	×VÉÛY\ÜØYÙWÚY	×OÏÉ™\ÖÉÛY\ÜØYÙWÚY	×OÏÛ[ÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑUÝ]\ÏIÜ[™[™ÉË[›ÚXÙWÛY\ÜØYÙWÚYOË[›ÚXÙWÜÙ[Ø]S“ÕÊ
K\ÝÙ\œ›ÜS•S˜]×Ü^[ØYOÈÒT‘HYOÈ‹ÉY\ÜØYÙRYœÛÛ—Ù[˜ÛÙJ	™\Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
[
I^[Y[ÉÚY	×WJNÂˆØÛÛ\[žWÛÙÊ
[
I^[Y[ÉÜ™\]Y\ÝÚY	×K
[
IVÉÚY	×K	Ø˜[WÚ[›ÚXÙWÜ™\Ù[	Ë	ö-vb6,v*¶+v,ö)ö*6*6a6aÈ6av+6+ö+ö)öbÈ6)ö,v,ö)öa6-6+ÉËÉÜ^[Y[ÚY	ÏOŠ[
I^[Y[ÉÚY	×K	ÛY\ÜØYÙWÚY	ÏO‰Y\ÜØYÙRYJNÂˆ™]\›ˆÉÛÚÉÏOYK	Ü^[Y[ÚY	ÏOŠ[
I^[Y[ÉÚY	×K	ÜÝ]\ÉÏO‰Ü[™[™ÉË	Ú[›ÚXÙWÜÙ[	ÏOYWNÂŸK˜[ÙKNJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\^[Y[ËÜ™XÛÛ˜Ú[IË[˜Ý[ÛŠ		‹	J^Âˆ	[Z][X^
KZ[ŠL
[
J	–ÉÛ[Z]	×OÏÌÌ
JJNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕŠ‹‹\Ù\—ÚY‹˜XÚÚ[™×ØÛÙH™\]Y\ÝÝ˜XÚÚ[™Ë]H™\]Y\ÝÝ]H”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[È“ÒSˆÛÛ\[žWÜ™\]Y\ÝÈˆÓˆ‹šY\œ™\]Y\ÝÚY“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÓˆšY\‹œ™\]Y\ÝÝ\WÚYÒT‘H›Y]ÙIØ˜[WÝØ[]	ÈS‘œÝ]\ÈSˆ
	Ü[™[™ÉË	Ü™XÚXÚÛÝ]	ÊHS‘
˜[œØXÝ[Û—ÚYTÈ“Õ•SÔˆœ›ÝšY\—Ý˜[œØXÝ[Û—ÚYTÈ“Õ•S
HÔ‘Tˆ–HÓÐSTÐÑJ›\ÝÚ[œ]Z\™YØ]˜Ü™X]YØ]
HTÐÈSRU‹‰[Z]
NÂˆ	Ý]V×NÈ›Ü™XXÚ
	›ÝÜÈ\È	›ÝÊH	Ý]×OVÉÜ^[Y[ÚY	ÏOŠ[
I›ÝÖÉÚY	×WJ×ØÛÛ\[žWÜ^[Y[Ú[œ]Z\™J	›ÝÊNÂˆ™]\›ˆÉÛÚÉÏOYK	ØÛÝ[	ÏO˜ÛÝ[
	Ý]
K	Ú][\ÉÏO‰Ý]NÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÜÝX›Z]	Ë[˜Ý[ÛŠ		‹	J^Âˆ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y

[
J	–ÉÜ™\]Y\ÝÚY	×OÏÌ
K	K˜[ÙJNÈ	ØÜÏWØÛÛ\[žWÜ™\]Z\™YÙØÜ×ÜÝ]J	™\JNÈYŠIØÜÖÉØÛÛ\]I×JHŽ™\œ›ÜŠ	öav+ö)ö,vªH6+ö,v+¶b6)ö,ö*ˆ6a¶)ö`¶-H6)ö,ö*‰ËŒŠNÂˆYŠ	™\VÉÜ^[Y[ÜÝ]\É×HOOIÜZY	ÊHŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6+ö,v+¶b6)ö,ö*ˆ6aöa¶b6,ˆ6*¶(öã6ã6+È6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑUÝ]\ÏIÜ[™[™×Ü™]šY]ÉË\ÝÜÝ]\×Ø]S“ÕÊ
HÒT‘HYOÈ‹É™\VÉÚY	×WJNÂˆØÛÛ\[žWÛÙÊ	™\VÉÚY	×K	VÉÚY	×K	ÜÝX›Z]Y	Ë	ö+ö,v+¶b6)ö,ö*ˆ6*6,v)öã6*6,v,v,öã6a¶aö)öã6ã6)ö,v,ö)öa6-6+ÉÊNÂˆ	œ™\ÚWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y
	™\VÉÚY	×K	K˜[ÙJNÂˆØÛÛ\[žWÛ›ÝYžWØYZ[œÊ	œ™\Ú	ö+ö,v+¶b6)ö,ö*ˆ6av+ö)ö,vªH6+6+öã6+È6*6,v)öã6*6,v,v,öã	Ë	öªv+È6,vaö«öã6,vãˆ	Ë‰œ™\ÚÉÝ˜XÚÚ[™×ØÛÙI×Kˆ—ˆ‹‰ö+¶+öav*Žˆ	ËŠ	œ™\ÚÉÜ™\]Y\ÝÝ\WÝ]I×OÏÉÉÊKÉÙ]™[	ÏO‰ÜÝX›Z]Y	×JNÂˆ™]\›ˆÉÛÚÉÏOYK	ÜÝ]\ÉÏO‰Ü[™[™×Ü™]šY]É×NÂŸK˜[ÙKNJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÛ\Ý	Ë[˜Ý[ÛŠ		‹	J^Âˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕÜ‹šYÜ‹˜XÚÚ[™×ØÛÙKÜ‹œÝ]\ËÜ‹˜[[Ý[Ü‹œ^[Y[ÛY]ÙÜ‹œ^[Y[ÜÝ]\ËÜ‹˜Ü™X]YØ]Ü˜ÛÙH™\]Y\ÝÝ\KÜ]H™\]Y\ÝÝ\WÝ]H”“ÓHÛÛ\[žWÜ™\]Y\ÝÈÜˆ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÜÓˆÜšYXÜ‹œ™\]Y\ÝÝ\WÚYÒT‘HÜ‹\Ù\—ÚYOÈÔ‘Tˆ–HÜ‹šYTÐÈ‹ÉVÉÚY	×WJNÈ™]\›ˆÉÛÚÉÏOYK	Ú][\ÉÏO‰›ÝÜ×NÂŸK˜[ÙKNJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÙ]Z[ÞÚYIË[˜Ý[ÛŠ		‹	J^È	WØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y
	ÉÚY	×K	K˜[ÙJNÈ	ÉÙš[\É×OQŽŽ˜[
”ÑSPÕYØÝ[Y[Ý\Kš[WÛ˜[YKš[WÜ]Z[YWÝ\Kš[WÜÚ^™KÜ™X]YØ]”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘H™\]Y\ÝÚYOÈÔ‘Tˆ–HY‹ÉÉÚY	×WJNÈ	ÉÜ^[Y[É×OQŽŽ˜[
”ÑSPÕYY]Ù[[Ý[XÛ\™YØ[[Ý[Ý]\Ë˜[œØXÝ[Û—ÚY›ÝšY\—Ý˜[œØXÝ[Û—ÚY˜XÚÚ[™×ØÛÙK™XÙZ\Ùš[WÚY™XÙZ\Ùš[WÜ]ZYØ]˜[š×Û˜[YK™Z™XÝ[Û—Ü™X\ÛÛ‹™]šY]×Û›ÝK™\šYšYYØ]Ü™X]YØ]”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÒT‘H™\]Y\ÝÚYOÈÔ‘Tˆ–HYTÐÈ‹ÉÉÚY	×WJNÈ	ÉÛÙÜÉ×OQŽŽ˜[
”ÑSPÕXÝ[Û‹\ØÜš\[Û‹Ü™X]YØ]”“ÓHÛÛ\[žWÜ™\]Y\ÝÛÙÜÈÒT‘H™\]Y\ÝÚYOÈÔ‘Tˆ–HY‹ÉÉÚY	×WJNÈ™]\›ˆÉÛÚÉÏOYK	Ú][IÏO‰NÈK˜[ÙKNJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÛÛ\[žK\™\]Y\ÝÝ\]KÞÚYIË[˜Ý[ÛŠ		‹	J^Âˆ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y

[
IÉÚY	×K	K˜[ÙJNÂˆYŠZ[—Ø\œ˜^J
Ýš[™ÊI™\VÉÜÝ]\É×KÉÙ˜Y	Ë	ÙØÝ[Y[×Ü[™[™ÉË	Ü^[Y[Ü[™[™ÉË	Û™YY×ØÛÜœ™XÝ[Û‰×KYJJHŽ™\œ›ÜŠ	ö)öã6aˆ6+ö,v+¶b6)ö,ö*ˆ6o¶,È6)ö,ˆ6)ö,v,ö)öa6a¶aö)öã6ã6`¶)ö*6a6b6ã6,v)öã6-6a¶ã6,ö*‰ËŒŠNÂˆ	›Ü›OI–ÉÙ›Ü›WÙ]I×OÏÖ×NÈYŠZ\×Ø\œ˜^J	›Ü›JJHŽ™\œ›ÜŠ	ö)ö-öa6)ö.v)ö*ˆ6+ö,v+¶b6)ö,ö*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆŽŽœ[Š•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU›Ü›WÙ]OOËÝ]\ÏRQŠÝ]\ÏIÛ™YY×ØÛÜœ™XÝ[Û‰Ë	ÙØÝ[Y[×Ü[™[™ÉËÝ]\ÊK\]YØ]S“ÕÊ
HÒT‘HYOÈ‹ÚœÛÛ—Ù[˜ÛÙJ	›Ü›K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK
[
I™\VÉÚY	×WJNÂˆØÛÛ\[žWÛÙÊ
[
I™\VÉÚY	×K
[
IVÉÚY	×K	Ý\Ù\—Ý\]Y	Ë	ö)ö-öa6)ö.v)ö*ˆ6+ö,v+¶b6)ö,ö*ˆ6*¶b6,ö-È6ªv)ö,v*6,H6b6ã6,v)öã6-6-6+ÉÊNÂˆ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏOŠ[
I™\VÉÚY	×K	Ý˜XÚÚ[™×ØÛÙIÏO‰™\VÉÝ˜XÚÚ[™×ØÛÙI×K	Ø[[Ý[	ÏOŠ[
I™\VÉØ[[Ý[	×WNÂŸK˜[ÙKNJNÂœ›Ý]J	ÑSUIË	ËØ\KØÛÛ\[žK\™\]Y\ÝÞÚYIË[˜Ý[ÛŠ		‹	J^Âˆ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y

[
IÉÚY	×K	K˜[ÙJNÂˆYŠZ[—Ø\œ˜^J
Ýš[™ÊI™\VÉÜÝ]\É×KÉÙ˜Y	Ë	ÙØÝ[Y[×Ü[™[™ÉË	Ü^[Y[Ü[™[™ÉË	Û™YY×ØÛÜœ™XÝ[Û‰Ë	ØØ[˜Ù[Y	Ë	Ü™Z™XÝY	×KYJJHŽ™\œ›ÜŠ	ö+ö,v+¶b6)ö,ö*ˆ6)ö,v,ö)öa8 #6-6+öaÈ6ã6)È6*¶(öã6ã6+ö-6+öaÈ6`¶)ö*6a6+v,6`H6a¶ã6,ö*‰ËŒŠNÂˆYŠ
Ýš[™ÊI™\VÉÜ^[Y[ÜÝ]\É×OOOIÜZY	ÊHŽ™\œ›ÜŠ	ö+ö,v+¶b6)ö,ö*ˆ6+ö)ö,v)öã6o¶,v+ö)ö+¶*ˆ6*¶(öã6ã6+ö-6+öaÈ6`¶)ö*6a6+v,6`H6a¶ã6,ö*‰ËŒŠNÂˆ	š[\ÏQŽŽ˜[
”ÑSPÕš[WÜ]ÜšYÚ[˜[Ü]›ØÙ\ÜÙYÜ][X›˜Z[Ü]”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘H™\]Y\ÝÚYOÈ‹Ê[
I™\VÉÚY	×WJNÂˆŽŽœÊ
KO˜™YÚ[•˜[œØXÝ[ÛŠ
NÈž^ÂˆŽŽœ[Š‘SUH”“ÓHÛÛ\[žWØØ\™Ü^[Y[ÈÒT‘H™\]Y\ÝÚYOÈ‹Ê[
I™\VÉÚY	×WJNÂˆŽŽœ[Š‘SUH”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÒT‘H™\]Y\ÝÚYOÈ‹Ê[
I™\VÉÚY	×WJNÂˆŽŽœ[Š‘SUH”“ÓHÛÛ\[žWÜ™\]Y\ÝÛÙÜÈÒT‘H™\]Y\ÝÚYOÈ‹Ê[
I™\VÉÚY	×WJNÂˆŽŽœ[Š‘SUH”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘H™\]Y\ÝÚYOÈ‹Ê[
I™\VÉÚY	×WJNÂˆŽŽœ[Š‘SUH”“ÓHÛÛ\[žWÜ™\]Y\ÝÈÒT‘HYOÈ‹Ê[
I™\VÉÚY	×WJNÂˆŽŽœÊ
KO˜ÛÛ[Z]

NÂˆXØ]Ú
›ÝØX›H	J^ÈYŠŽŽœÊ
KOš[•˜[œØXÝ[ÛŠ
JHŽŽœÊ
KOœ›Û˜XÚÊ
NÈ›ÝÈ	NÈBˆ	›ÛÝY\›˜[YJ×ÑT—×ÊK‰ËÜX›XËÉÎÈ›Ü™XXÚ
	š[\È\È	ŠH›Ü™XXÚ
ÉÙš[WÜ]	Ë	ÛÜšYÚ[˜[Ü]	Ë	Ü›ØÙ\ÜÙYÜ]	Ë	Ý[X›˜Z[Ü]	×H\È	Ê^È	™[[š[J
Ýš[™ÊJ	–É×OÏÉÉÊK	ËÉÊNÈYŠ	™[OOIÉÈ	‰ˆÝ—ÜÝ\×ÝÚ]
	™[	Ý\ØYËØÛÛ\[žWÜ™\]Y\ÝËÉÊJH[›[šÊ	›ÛÝ‰™[
NÈBˆ™]\›ˆÉÛÚÉÏOYK	Ù[]Y	ÏOYK	ÚY	ÏOŠ[
I™\VÉÚY	×WNÂŸK˜[ÙKNJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\ÝËÜÝ]ÉË[˜Ý[ÛŠ		‹	J^Âˆ	›ÝÏQŽŽ›Û™J”ÑSPÕÓÕS•

ŠHÝ[ÕSJÝ]\ÏIÜ[™[™×Ü™]šY]ÉÊH[™[™×Ü™]šY]ËÕSJÝ]\ÏIÛ™YY×ØÛÜœ™XÝ[Û‰ÊH™YY×ØÛÜœ™XÝ[Û‹ÕSJÝ]\ÏIØ\›Ý™Y	ÊH\›Ý™YÕSJÝ]\ÏIØÛÛ\]Y	ÊHÛÛ\]YÕSJÝ]\ÏIÜ™Z™XÝY	ÊH™Z™XÝYÕSJ^[Y[ÜÝ]\ÏIÜ[™[™ÉÊH^[Y[Ü[™[™ËÕSJ^[Y[ÜÝ]\ÏIÜZY	ÊHZYØÛÝ[ÓÐSTÐÑJÕSJÐTÑHÒSˆ^[Y[ÜÝ]\ÏIÜZY	ÈSˆ[[Ý[SÑHS‘
K
HZYØ[[Ý[ÕSJYWØ]TÈ“Õ•SS‘YWØ]“ÕÊ
HS‘Ý]\È“ÕSˆ
	ØÛÛ\]Y	Ë	Ü™Z™XÝY	Ë	ØØ[˜Ù[Y	ÊJHÝ™\™YKÕSJUJÜ™X]YØ]
OPÕT‘UJ
JHÙ^WØÛÝ[”“ÓHÛÛ\[žWÜ™\]Y\ÝÈŠNÂˆ	\\ÏQŽŽ˜[
”ÑSPÕ˜ÛÙK]KÓÕS•
Ü‹šY
HÛÝ[”“ÓHÛÛ\[žWÜ™\]Y\ÝÝ\\ÈQ•“ÒSˆÛÛ\[žWÜ™\]Y\ÝÈÜˆÓˆÜ‹œ™\]Y\ÝÝ\WÚY\šYÔ“ÕT–HšYÔ‘Tˆ–HÛÝ[TÐÈŠNÂˆ™]\›ˆÉÛÚÉÏOYK	ÜÝ]ÉÏO‰›ÝÏÎ–×K	Ý\\ÉÏO‰\\×NÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\ÝËÜÛK\ØØ[‰Ë[˜Ý[ÛŠ		‹	J^ÂˆËÈ6,ö)ö+¶*¶)ö,H6+öã6*¶)ö*6ã6,È6+ö,H6av,v+va6aÈ6a¶-v*ö)ö,v*¶`¶)È6)öã6+6)ö+È6avã8 #6-6b6+ö&È6)ö+6,v)öãST‹ÔÒÕÈ6+ö,H6aö,H6+ö,v+¶b6)ö,ö*ˆ6+v,6`H6-6+Ë‚ˆž^Âˆ	Ý\œÏ[X^
KZ[ŠMŽ
[
WØÛÛ\[žWÜÙ][™×ÙÙ]
	ÜÛWÝØ\›š[™×ÚÝ\œÉË
JJNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕÜ‹Š‹Ü]H™\]Y\ÝÝ\WÝ]H”“ÓHÛÛ\[žWÜ™\]Y\ÝÈÜˆ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÜÓˆÜšYXÜ‹œ™\]Y\ÝÝ\WÚYÒT‘HÜ‹™YWØ]TÈ“Õ•SS‘Ü‹œÝ]\È“ÕSˆ
	ØÛÛ\]Y	Ë	Ü™Z™XÝY	Ë	ØØ[˜Ù[Y	ÊHS‘Ü‹™YWØ]QUWÐQ
“ÕÊ
KS•T•SÉÝ\œßHÕTŠHS‘
Ü‹›\ÝÜÛWÛ›ÝYšYYØ]TÈ•SÔˆÜ‹›\ÝÜÛWÛ›ÝYšYYØ]UWÔÕPŠ“ÕÊ
KS•T•SLˆÕTŠJHÔ‘Tˆ–HÜ‹™YWØ]ŠNÂˆXØ]Ú
›ÝØX›H	J^Âˆ\œ›Ü—ÛÙÊ	ØÛÛ\[žHÓH]Y\žH˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÂˆŽ™\œ›ÜŠ	ö)ö+6,v)öã6*6,v,v,öã6avaöa6*ˆ6+ö,v+¶b6)ö,ö*¸ #6aö)È6a¶)öavb6`v`ˆ6*6b6+ÉËL
NÂˆBˆ	›ØÙ\ÜÙYLÂˆ›Ü™XXÚ
	›ÝÜÈ\È	Š^Âˆž^ÈØÛÛ\[žWÛ›ÝYžWØYZ[œÊ	‹	öaö-6+ö)ö,H6avaöa6*ˆ6+ö,v+¶b6)ö,ö*ˆ6av+ö)ö,vªIË	öªv+È6,vaö«öã6,vãˆ	Ë‰–ÉÝ˜XÚÚ[™×ØÛÙI×Kˆ—ˆ‹‰ö+¶+öav*Žˆ	Ë‰–ÉÜ™\]Y\ÝÝ\WÝ]I×Kˆ—ˆ‹‰öavaöa6*Žˆ	ËŠ	–ÉÙYWØ]	×OÏÉÉÊKÉÙ]™[	ÏO‰ÜÛWÝØ\›š[™É×JNÈXØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ØÛÛ\[žHÓH›ÝYžNˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆž^ÈŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU\ÝÜÛWÛ›ÝYšYYØ]S“ÕÊ
HÒT‘HYOÈ‹Ê[
I–ÉÚY	×WJNÈXØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ØÛÛ\[žHÓH[Y\Ý[\ˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈÛÛ[YNÈBˆž^ÈØÛÛ\[žWÛÙÊ	–ÉÚY	×K	VÉÚY	×K	ÜÛWÝØ\›š[™ÉË	öaö-6+ö)ö,H6a¶,¶+öã6ªx #6-6+öaˆ6ã6)È6.v*6b6,H6)ö,ˆ6avaöa6*ˆ6)ö,v,ö)öa6-6+ÉÊNÈXØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ØÛÛ\[žHÓHÙÎˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆ	›ØÙ\ÜÙY
ÊÎÂˆBˆ™]\›ˆÉÛÚÉÏOYK	ØÛÝ[	ÏO‰›ØÙ\ÜÙYNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\ÝÉË[˜Ý[ÛŠ		‹	J^Âˆ	Ý]\Ï]š[J
Ýš[™ÊJ	ÑÑUÉÜÝ]\É×OÏÉÉÊJNÈ	O]š[J
Ýš[™ÊJ	ÑÑUÉÜI×OÏÉÉÊJNÈ	Ý™\™YOJ[
J	ÑÑUÉÛÝ™\™YI×OÏÌ
NÈ	^[Y[]š[J
Ýš[™ÊJ	ÑÑUÉÜ^[Y[ÜÝ]\É×OÏÉÉÊJNÂˆ	Ú\™OVÉÌOLI×NÉ\™ÜÏV×NÈYŠ	Ý]\ÈOOIÉÊ^È	Ú\™V×OIØÜ‹œÝ]\ÏOÉÎÉ\™ÜÖ×OIÝ]\ÎÈHYŠ	^[Y[OOIÉÊ^È	Ú\™V×OIØÜ‹œ^[Y[ÜÝ]\ÏOÉÎÉ\™ÜÖ×OI^[Y[ÈHYŠ	Ý™\™YJ^ÉÚ\™V×OH˜Ü‹™YWØ]TÈ“Õ•SS‘Ü‹™YWØ]“ÕÊ
HS‘Ü‹œÝ]\È“ÕSˆ
	ØÛÛ\]Y	Ë	Ü™Z™XÝY	Ë	ØØ[˜Ù[Y	ÊHŽßHYŠ	HOOIÉÊ^È	Ú\™V×OHŠÜ‹˜XÚÚ[™×ØÛÙHRÑHÈÔˆÜ]HRÑHÈÔˆÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJHRÑHÊHŽÉ\™ÜÏX\œ˜^WÛY\™ÙJ	\™ÜËÈ‰IIH‹‰IIH‹‰IIH—JNÈBˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕÜ‹Š‹Ü˜ÛÙH™\]Y\ÝÝ\WØÛÙKÜ]H™\]Y\ÝÝ\WÝ]KÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJH\Ù\—Û˜[YKÓÓÐU
ÓÐSTÐÑJ\ÜË™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\ÜË›\ÝÛ˜[YK	ÉÊJH\ÜÚYÛ™YÛ˜[YK
Ü‹™YWØ]TÈ“Õ•SS‘Ü‹™YWØ]“ÕÊ
HS‘Ü‹œÝ]\È“ÕSˆ
	ØÛÛ\]Y	Ë	Ü™Z™XÝY	Ë	ØØ[˜Ù[Y	ÊJH\×ÛÝ™\™YH”“ÓHÛÛ\[žWÜ™\]Y\ÝÈÜˆ“ÒSˆÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÜÓˆÜšYXÜ‹œ™\]Y\ÝÝ\WÚYQ•“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšYXÜ‹\Ù\—ÚYQ•“ÒSˆ\Ù\œÈ\ÜÈÓˆ\ÜËšYXÜ‹˜\ÜÚYÛ™YÝÈÒT‘H‹š[\ÙJ	ÈS‘	Ë	Ú\™JKˆˆÔ‘Tˆ–H\×ÛÝ™\™YHTÐËÜ‹šYTÐÈSRUL‹	\™ÜÊNÈ™]\›ˆÉÛÚÉÏOYK	Ú][\ÉÏO‰›ÝÜ×NÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\ÝËÞÚYIË[˜Ý[ÛŠ		‹	J^ÈØÛÛ\[žWÙš[\×ÜØÚ[XWÙ[œÝ\™J
NÈ	WØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y
	ÉÚY	×K	KYJNÈ	ÉÙš[\É×OQŽŽ˜[
”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘H™\]Y\ÝÚYOÈÔ‘Tˆ–HY‹ÉÉÚY	×WJNÈ	ÉÜ^[Y[É×OQŽŽ˜[
”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÒT‘H™\]Y\ÝÚYOÈÔ‘Tˆ–HYTÐÈ‹ÉÉÚY	×WJNÈ	ÉÛÙÜÉ×OQŽŽ˜[
”ÑSPÕŠ‹ÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJH\Ù\—Û˜[YH”“ÓHÛÛ\[žWÜ™\]Y\ÝÛÙÜÈQ•“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšY[\Ù\—ÚYÒT‘H™\]Y\ÝÚYOÈÔ‘Tˆ–HšY‹ÉÉÚY	×WJNÈ™]\›ˆÉÛÚÉÏOYK	Ú][IÏO‰NÈK˜[ÙKQRSŠNÂœ›Ý]J	ÑSUIË	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\ÝËÞÚYIË[˜Ý[ÛŠ		‹	J^Âˆ	YJ[
IÉÚY	×NÈ	™\OQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÈÒT‘HYOÈ‹ÉYJNÈYŠI™\JHŽ™\œ›ÜŠ	ö+ö,v+¶b6)ö,ö*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆ	š[\ÏQŽŽ˜[
”ÑSPÕš[WÜ]ÜšYÚ[˜[Ü]›ØÙ\ÜÙYÜ][X›˜Z[Ü]”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘H™\]Y\ÝÚYOÈ‹ÉYJNÂˆŽŽœÊ
KO˜™YÚ[•˜[œØXÝ[ÛŠ
NÈž^ÂˆŽŽœ[Š‘SUH”“ÓHÛÛ\[žWØØ\™Ü^[Y[ÈÒT‘H™\]Y\ÝÚYOÈ‹ÉYJNÈŽŽœ[Š‘SUH”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÒT‘H™\]Y\ÝÚYOÈ‹ÉYJNÂˆŽŽœ[Š‘SUH”“ÓHÛÛ\[žWÜ™\]Y\ÝÛÙÜÈÒT‘H™\]Y\ÝÚYOÈ‹ÉYJNÈŽŽœ[Š‘SUH”“ÓHÛÛ\[žWÜ™\]Y\ÝÙš[\ÈÒT‘H™\]Y\ÝÚYOÈ‹ÉYJNÈŽŽœ[Š‘SUH”“ÓHÛÛ\[žWÜ™\]Y\ÝÈÒT‘HYOÈ‹ÉYJNÈŽŽœÊ
KO˜ÛÛ[Z]

NÂˆXØ]Ú
›ÝØX›H	J^ÚYŠŽŽœÊ
KOš[•˜[œØXÝ[ÛŠ
JHŽŽœÊ
KOœ›Û˜XÚÊ
NÝ›ÝÈ	NßBˆ	›ÛÝY\›˜[YJ×ÑT—×ÊK‰ËÜX›XËÉÎÈ›Ü™XXÚ
	š[\È\È	ŠH›Ü™XXÚ
ÉÙš[WÜ]	Ë	ÛÜšYÚ[˜[Ü]	Ë	Ü›ØÙ\ÜÙYÜ]	Ë	Ý[X›˜Z[Ü]	×H\È	Ê^É™[[š[J
Ýš[™ÊJ	–É×OÏÉÉÊK	ËÉÊNÚYŠ	™[OOIÉÉ‰œÝ—ÜÝ\×ÝÚ]
	™[	Ý\ØYËØÛÛ\[žWÜ™\]Y\ÝËÉÊJP[›[šÊ	›ÛÝ‰™[
NßBˆ™]\›ˆÉÛÚÉÏOYK	Ù[]Y	ÏOYK	ÚY	ÏO‰YNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\ÝËÞÚYKÜÝ]\ÉË[˜Ý[ÛŠ		‹	J^Âˆ	™\]Y\ÝYJ[
J	ÉÚY	×OÏÌ
NÂˆ	[ÝÙYVÉÙ˜Y	Ë	ÙØÝ[Y[×Ü[™[™ÉË	Ü^[Y[Ü[™[™ÉË	Ü[™[™×Ü™]šY]ÉË	Û™YY×ØÛÜœ™XÝ[Û‰Ë	Ø\›Ý™Y	Ë	Ü™Z™XÝY	Ë	ØÛÛ\]Y	Ë	ØØ[˜Ù[Y	×NÂˆ	˜]ÔÝ]\Ï]š[J
Ýš[™ÊJ	–ÉÜÝ]\É×OÏÉÉÊJNÂˆ	Ý]\Ð[X\Ù\ÏVÂˆ	Ø\›Ý™IÏO‰Ø\›Ý™Y	Ë	ØÛÛ™š\›YY	ÏO‰Ø\›Ý™Y	Ë	ö*¶)öã6ã6+ÉÏO‰Ø\›Ý™Y	Ë	ö*¶(öã6ã6+ÉÏO‰Ø\›Ý™Y	Ëˆ	Ü™Z™XÝ	ÏO‰Ü™Z™XÝY	Ë	ö,v+ÉÏO‰Ü™Z™XÝY	Ëˆ	ØÛÛ\]IÏO‰ØÛÛ\]Y	Ë	ÙÛ™IÏO‰ØÛÛ\]Y	Ë	ö*¶ªvavã6a	ÏO‰ØÛÛ\]Y	Ëˆ	ØØ[˜Ù[	ÏO‰ØØ[˜Ù[Y	Ë	öa6.¶b	ÏO‰ØØ[˜Ù[Y	Ëˆ	ØÛÜœ™XÝ[Û‰ÏO‰Û™YY×ØÛÜœ™XÝ[Û‰Ë	ö)ö-va6)ö+IÏO‰Û™YY×ØÛÜœ™XÝ[Û‰ÂˆNÂˆ	Ý]\ÏIÝ]\Ð[X\Ù\ÖÉ˜]ÔÝ]\×OÏÉ˜]ÔÝ]\ÎÂˆ	›ÝO]š[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉ–ÉØYZ[—Û›ÝI×OÏÉÉÊJNÂˆYŠ	™\]Y\ÝYJHŽ™\œ›ÜŠ	ö-6a¶)ö,öaÈ6+ö,v+¶b6)ö,ö*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆYŠ	Ý]\ÏOOIÉÊHŽ™\œ›ÜŠ	öb6-¶.vã6*ˆ6+6+öã6+È6)ö,v,ö)öa6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆYŠZ[—Ø\œ˜^J	Ý]\Ë	[ÝÙYYJJHŽ™\œ›ÜŠ	öb6-¶.vã6*ˆ6a¶)öav.v*¶*6,H6)ö,ö*Žˆ	Ë‰˜]ÔÝ]\ËŒŠNÂˆYŠ[—Ø\œ˜^J	Ý]\ËÉÜ™Z™XÝY	Ë	ØØ[˜Ù[Y	×KYJI‰‰›ÝOOOIÉÊHŽ™\œ›ÜŠ	ö*6,v)öã6,v+È6ã6)È6a6.¶b6+ö,v+¶b6)ö,ö*¶#6*ö*6*ˆ6*¶b6-¶ã6+H6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂ‚ˆž^Âˆ	QŽŽ›Û™J”ÑSPÕY\Ù\—ÚY˜XÚÚ[™×ØÛÙKÝ]\È”“ÓHÛÛ\[žWÜ™\]Y\ÝÈÒT‘HYOÈ‹É™\]Y\ÝYJNÂˆXØ]Ú
›ÝØX›H	J^Âˆ	™YIÐÔ”ËT‘PQIË‰™\]Y\ÝY‰ËIË™]J	Ö[Y\ÉÊNÂˆ\œ›Ü—ÛÙÊ	™Y‹‰È	Ë‰KO™Ù]Y\ÜØYÙJ
JNÂˆŽ™\œ›ÜŠ	ö+¶b6)öa¶+öaˆ6+ö,v+¶b6)ö,ö*ˆ6a¶)öavb6`v`ˆ6*6b6+Ëˆ6ªv+È6o¶ã6«öã6,vã6+¶-ö)Îˆ	Ë‰™Y‹L
NÂˆBˆYŠI
HŽ™\œ›ÜŠ	ö+ö,v+¶b6)ö,ö*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂ‚ˆ	\›Z[˜[Z[—Ø\œ˜^J	Ý]\ËÉØÛÛ\]Y	Ë	Ü™Z™XÝY	Ë	ØØ[˜Ù[Y	×KYJNÂˆž^ÂˆËÈ6aö,ö*¶aÈ6*¶.¶ã6ã6,H6b6-¶.vã6*ˆ6`v`¶-È6)ö,ˆ6,ö*¶b6a¸ #6aö)öã6`¶-ö.vã6b6*6+öb6aˆ6ªva6ã6+È6+¶)ö,v+6ã6)ö,ö*¶`v)ö+öaÈ6avã8 #6ªva¶+Ë‚ˆŽŽœ[Šˆ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑUÝ]\ÏOËYZ[—Û›ÝOOË\ÝÜÝ]\×Ø]S“ÕÊ
KÛÛ\]YØ]H‹Š	\›Z[˜[ÉÓ“ÕÊ
IÎ‰Ó•S	ÊKˆ‹\]YØ]S“ÕÊ
HÒT‘HYOÈ‹ˆÉÝ]\Ë	›ÝHOOIÉÏÉ›ÝN›[	™\]Y\ÝYBˆ
NÂˆXØ]Ú
›ÝØX›H	J^Âˆ	™YIÐÔ”ËUTUKIË‰™\]Y\ÝY‰ËIË™]J	Ö[Y\ÉÊNÂˆ\œ›Ü—ÛÙÊ	™Y‹‰È	Ë‰KO™Ù]Y\ÜØYÙJ
JNÂˆŽ™\œ›ÜŠ	ö,6+¶ã6,vaÈ6b6-¶.vã6*ˆ6+ö,v+¶b6)ö,ö*ˆ6a¶)öavb6`v`ˆ6*6b6+Ëˆ6ªv+È6o¶ã6«öã6,vã6+¶-ö)Îˆ	Ë‰™Y‹L
NÂˆB‚ˆËÈ6)ö-öa6)ö.v)ö*ˆ6avavã6,¶ã6b6)ö,v+6)ö.v#6.¶ã6,v+vã6)ö*¶ã6b6av,ö*¶`¶a6)ö,ˆ6a¶*¶ã6+6aÈ6)ö-va6ã6,6+¶ã6,vaÈ6avã8 #6-6b6a¶+Ë‚ˆž^ÂˆŽŽœ[Š•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU™]šY]ÙYØžOOË™]šY]ÙYØ]S“ÕÊ
HÒT‘HYOÈ‹Ê[
J	VÉÚY	×OÏÌ
K	™\]Y\ÝYJNÂˆXØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ÐÔ”ËPUQUIË‰™\]Y\ÝY‰È	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆYŠ\œ˜^WÚÙ^WÙ^\ÝÊ	Ø\ÜÚYÛ™YÝÉË	ŠJ^Âˆž^Âˆ	\ÜÚYÛ™YÏJ	–ÉØ\ÜÚYÛ™YÝÉ×OOOIÉß	–ÉØ\ÜÚYÛ™YÝÉ×OOO[[
OÛ[›X^
K
[
I–ÉØ\ÜÚYÛ™YÝÉ×JNÂˆŽŽœ[Š•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU\ÜÚYÛ™YÝÏOÈÒT‘HYOÈ‹É\ÜÚYÛ™YË	™\]Y\ÝYJNÂˆXØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ÐÔ”ËPTÔÒQÓ‹IË‰™\]Y\ÝY‰È	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆB‚ˆž^ÈØÛÛ\[žWÛÙÊ	™\]Y\ÝY
[
J	VÉÚY	×OÏÌ
K	ÜÝ]\×ØÚ[™ÙY	Ë	›ÝHOOIÉÏÉ›ÝN›[ÉÙœ›ÛIÏO‰ÉÜÝ]\É×K	ÝÉÏO‰Ý]\×JNÈBˆØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ÐÔ”ËSÑËIË‰™\]Y\ÝY‰È	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈB‚ˆ	]OIöb6-¶.vã6*ˆ6+ö,v+¶b6)ö,ö*ˆ6-6av)È6*¶.¶ã6ã6,H6ªv,v+ÉÎÂˆ	›ÙOIöªv+È6,vaö«öã6,vãˆ	Ë‰ÉÝ˜XÚÚ[™×ØÛÙI×Kˆ—ˆ‹‰öb6-¶.vã6*Žˆ	Ë—ØÛÛ\[žWÜÝ]\×Ý]J	Ý]\ÊKŠ	›ÝHOOIÉÏÈ—ˆ‹‰ö*¶b6-¶ã6+Nˆ	Ë‰›ÝN‰ÉÊNÂˆ	›ÝYžT^[ØYIÈ	›ÝYžT^[ØYÉÜÝ]\É×OIÝ]\ÎÂˆž^ÈØÛÛ\[žWÛ›ÝYžWÝ\Ù\Š	›ÝYžT^[ØY	]K	›ÙJNÈBˆØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ÐÔ”ËS“ÕQ–KIË‰™\]Y\ÝY‰È	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆž^È\ÚŽ››ÝYžJÊ[
IÉÝ\Ù\—ÚY	×WK	]K	›ÙKÉÝ\IÏO‰ØÛÛ\[žWÜ™\]Y\Ý	Ë	Ü™\]Y\ÝÚY	ÏO‰™\]Y\ÝY	ÜÝ]\ÉÏO‰Ý]\×JNÈBˆØ]Ú
›ÝØX›H	J^È\œ›Ü—ÛÙÊ	ÐÔ”ËTTÒIË‰™\]Y\ÝY‰È	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈB‚ˆ™]\›ˆÉÛÚÉÏOYK	ÜÝ]\ÉÏO‰Ý]\Ë	Ü™\]Y\ÝÚY	ÏO‰™\]Y\ÝYNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\ÝËÞÚYKÜ^[Y[\™]šY]ÉË[˜Ý[ÛŠ		‹	J^Âˆ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y
	ÉÚY	×K	KYJNÈ	^[Y[YJ[
J	–ÉÜ^[Y[ÚY	×OÏÌ
NÈ	XÚ\Ú[ÛI–ÉÙXÚ\Ú[Û‰×OÏÉÉÎÈYŠZ[—Ø\œ˜^J	XÚ\Ú[Û‹ÉØ\›Ý™IË	Ü™Z™XÝ	×KYJJHŽ™\œ›ÜŠ	ö*¶-vavã6aH6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆ	^OQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÒT‘HYOÈS‘™\]Y\ÝÚYOÈ‹É^[Y[Y	™\VÉÚY	×WJNÈYŠI^JHŽ™\œ›ÜŠ	öo¶,v+ö)ö+¶*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆYŠ	XÚ\Ú[ÛOOIØ\›Ý™IÊ^ÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑUÝ]\ÏIÜZY	Ë™\šYšYYØžOOË™\šYšYYØ]S“ÕÊ
K™Z™XÝ[Û—Ü™X\ÛÛS•S™]šY]×Û›ÝOOÈÒT‘HYOÈ‹ÉVÉÚY	×Kš[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉÉÊJOÎ›[	^[Y[YJNÈŽŽ™^XÊ•TUHÛÛ\[žWØØ\™Ü^[Y[ÈÑUÝ]\ÏIÜZY	Ë™]šY]ÙYØžOOË™]šY]ÙYØ]S“ÕÊ
K™Z™XÝÜ™X\ÛÛS•SÜ\˜]Ü—Û›ÝOOÈÒT‘H^[Y[ÚYOÈ‹ÉVÉÚY	×Kš[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉÉÊJOÎ›[	^[Y[YJNÈŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÜÝ]\ÏIÜZY	ËÝ]\ÏIÜ[™[™×Ü™]šY]ÉÈÒT‘HYOÈ‹É™\VÉÚY	×WJNÂˆØÛÛ\[žWÛÙÊ	™\VÉÚY	×K	VÉÚY	×K	ØØ\™Ü^[Y[Ø\›Ý™Y	Ë	öo¶,v+ö)ö+¶*ˆ6ªv)ö,v*¸ #6*6aø #6ªv)ö,v*ˆ6*¶(öã6ã6+È6-6+ÉËÉÜ^[Y[ÚY	ÏO‰^[Y[YJNÈØÛÛ\[žWÛ›ÝYžWÝ\Ù\Š	™\K	öo¶,v+ö)ö+¶*ˆ6+ö,v+¶b6)ö,ö*ˆ6*¶(öã6ã6+È6-6+ÉË	öªv+È6,vaö«öã6,vãˆ	Ë‰™\VÉÝ˜XÚÚ[™×ØÛÙI×K‰Â¶+ö,v+¶b6)ö,ö*ˆ6*6,v)öã6*6,v,v,öã6-6,vªv*ˆ6)ö,v,ö)öa6-6+Ë‰ÊNÂˆ™]\›ˆÉÛÚÉÏOYK	Ü^[Y[ÜÝ]\ÉÏO‰ÜZY	Ë	Ü™\]Y\ÝÜÝ]\ÉÏO‰Ü[™[™×Ü™]šY]É×NÂˆBˆ	™X\ÛÛ]š[J
Ýš[™ÊJ	–ÉÜ™X\ÛÛ‰×OÏÉÉÊJNÈYŠ	™X\ÛÛOOIÉÊHŽ™\œ›ÜŠ	ö.va6*ˆ6,v+È6o¶,v+ö)ö+¶*ˆ6,v)È6b6)ö,v+È6ªva¶ã6+ÉËŒŠNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÜ^[Y[ÈÑUÝ]\ÏIÜ™Z™XÝY	Ë™\šYšYYØžOOË™\šYšYYØ]S“ÕÊ
K™Z™XÝ[Û—Ü™X\ÛÛOË™]šY]×Û›ÝOOÈÒT‘HYOÈ‹ÉVÉÚY	×K	™X\ÛÛ‹š[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉÉÊJOÎ›[	^[Y[YJNÈŽŽ™^XÊ•TUHÛÛ\[žWØØ\™Ü^[Y[ÈÑUÝ]\ÏIÜ™Z™XÝY	Ë™]šY]ÙYØžOOË™]šY]ÙYØ]S“ÕÊ
K™Z™XÝÜ™X\ÛÛOËÜ\˜]Ü—Û›ÝOOÈÒT‘H^[Y[ÚYOÈ‹ÉVÉÚY	×K	™X\ÛÛ‹š[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉÉÊJOÎ›[	^[Y[YJNÈŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑU^[Y[ÜÝ]\ÏIÜ™Z™XÝY	ËÝ]\ÏIÜ^[Y[Ü[™[™ÉÈÒT‘HYOÈ‹É™\VÉÚY	×WJNÂˆØÛÛ\[žWÛÙÊ	™\VÉÚY	×K	VÉÚY	×K	ØØ\™Ü^[Y[Ü™Z™XÝY	Ë	™X\ÛÛ‹ÉÜ^[Y[ÚY	ÏO‰^[Y[YJNÈØÛÛ\[žWÛ›ÝYžWÝ\Ù\Š	™\K	öo¶,v+ö)ö+¶*ˆ6+ö,v+¶b6)ö,ö*ˆ6,v+È6-6+ÉË	öªv+È6,vaö«öã6,vãˆ	Ë‰™\VÉÝ˜XÚÚ[™×ØÛÙI×K‰Â¶.va6*Žˆ	Ë‰™X\ÛÛŠNÂˆ™]\›ˆÉÛÚÉÏOYK	Ü^[Y[ÜÝ]\ÉÏO‰Ü™Z™XÝY	Ë	Ü™\]Y\ÝÜÝ]\ÉÏO‰Ü^[Y[Ü[™[™É×NÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\ÝËÞÚYKÜ™\]Y\ÝXÛÜœ™XÝ[Û‰Ë[˜Ý[ÛŠ		‹	J^Âˆ	™\OWØÛÛ\[žWÜ™\]Y\ÝÛÝÛ™Y
	ÉÚY	×K	KYJNÈ	›ÝO]š[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉÉÊJNÈYŠ	›ÝOOOIÉÊHŽ™\œ›ÜŠ	ö*¶b6-¶ã6+H6)ö-va6)ö+v)ö*ˆ6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÈÑUÝ]\ÏIÛ™YY×ØÛÜœ™XÝ[Û‰Ë™]šY]ÙYØžOOË™]šY]ÙYØ]S“ÕÊ
HÒT‘HYOÈ‹ÉVÉÚY	×K	™\VÉÚY	×WJNÈØÛÛ\[žWÛÙÊ	™\VÉÚY	×K	VÉÚY	×K	ØÛÜœ™XÝ[Û—Ü™\]Y\ÝY	Ë	›ÝK	–ÉÙØÝ[Y[É×OÏÛ[
NÈØÛÛ\[žWÛ›ÝYžWÝ\Ù\Š	™\K	ö+ö,v+¶b6)ö,ö*ˆ6a¶ã6)ö,¶ava¶+È6)ö-va6)ö+H6av+ö)ö,vªH6)ö,ö*‰Ë	öªv+È6,vaö«öã6,vãˆ	Ë‰™\VÉÝ˜XÚÚ[™×ØÛÙI×K‰Â‰Ë‰›ÝJNÈ™]\›ˆÉÛÚÉÏOYK	ÜÝ]\ÉÏO‰Û™YY×ØÛÜœ™XÝ[Û‰×NÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\Ý\Ù][™ÜÉË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÛÚÉÏOYK	ÜÙ][™ÜÉÏO—ØÛÛ\[žWÜÙ][™Ü×Ø[

K	Ý\\ÉÏO‘ŽŽ˜[
”ÑSPÕ
ˆ”“ÓHÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÔ‘Tˆ–HYŠWNÈK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ØÛÛ\[žK\™\]Y\Ý\Ù][™ÜÉË[˜Ý[ÛŠ		‹	J^Âˆ	Ù][™ÜÏI–ÉÜÙ][™ÜÉ×OÏÖ×NÈYŠ\œ˜^WÚÙ^WÙ^\ÝÊ	Ø˜[WÜ›ÝšY\—ÝÚÙ[‰Ë	Ù][™ÜÊJ^È	Ù][™ÜÖÉØ˜[WÜ›ÝšY\—Ú[˜[Y	×OY˜[ÙNÈHYŠZ\×Ø\œ˜^J	Ù][™ÜÊJHŽ™\œ›ÜŠ	ö*¶a¶.6ã6av)ö*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÈ›Ü™XXÚ
	Ù][™ÜÈ\È	ÏO‰Š^ÈYŠ\™Y×ÛX]Ú
	Ë×–ØK^ŒNW×^Ì‹LŒIÚIË
Ýš[™ÊIÊJHÛÛ[YNÈŽŽ™^XÊ’S”ÑT•S•ÈÛÛ\[žWÜ™\]Y\ÝÜÙ][™ÜÊÙ][™×ÚÙ^KÙ][™×Ý˜[YK\]YØžJHSQTÊËËÊHÓˆTPÐUHÑVHTUHÙ][™×Ý˜[YOUSQTÊÙ][™×Ý˜[YJK\]YØžOUSQTÊ\]YØžJH‹ÉËœÛÛ—Ù[˜ÛÙJ	‹”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	VÉÚY	×WJNÈBˆ›Ü™XXÚ

	–ÉÝ\\É×OÏÖ×JH\È	
^ÈYŠ[\J	ÉÚY	×JJHÛÛ[YNÈŽŽ™^XÊ•TUHÛÛ\[žWÜ™\]Y\ÝÝ\\ÈÑU]OOËšXÙOOË[˜X›YOËXY[™WÙ^\ÏOË\ØÜš\[ÛOÈÒT‘HYOÈ‹Ýš[J
Ýš[™ÊIÉÝ]I×JKX^

[
IÉÜšXÙI×JK[\J	ÉÙ[˜X›Y	×JOÌŒKX^
K
[
IÉÙXY[™WÙ^\É×JK	ÉÙ\ØÜš\[Û‰×OÏÛ[
[
IÉÚY	×WJNÈBˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂ‚‹ÊˆOOOOHŒNˆÈ\ÙHˆ[Øš[H]šXÙHX[[Ûš]ÜˆOOOOH
‹Â‹ËÈYÚ]˜Y™šXÈ[™Ú[È]\Ý›Ý\ÜÝYH^TÔSÛˆ]™\žH™\]Y\Ý‚‹ËÈHÚÜTÝH[\ÈÜ[Û˜[ÈÚ]Ý]TÝHÛ›HÛ™HY]Y]HÑSPÕ[œË‚‹ËÈZ\ÜÚ[™ÈX›\ÈÝ[™XÙZ]™HH^\Ý[™ÈY]]™H›ÛÝÝ˜\‚™[˜Ý[ÛˆÚÚ]X\—ÚÝ]ÜØÚ[XWÜ™XYJ\œ˜^H	X›\ÊNˆ›ÛÛÂˆYˆ
IX›\ÊH™]\›ˆYNÂˆ	ØXÚRÙ^OIÚÚ]X\‹œØÚ[XKœ™XYK‰Ëš\Ú
	ÜÚLM‰Ë×ÑT—×Ë‰ß	Ëš[\ÙJ	ß	Ë	X›\ÊJNÂˆYŠ[˜Ý[Û—Ù^\ÝÊ	Ø\ÝWÙ™]Ú	ÊJ^Âˆ	›Ý[™Y˜[ÙNÈ	˜[YOX\ÝWÙ™]Ú
	ØXÚRÙ^K	›Ý[™
NÂˆYŠ	›Ý[™	‰ˆ	˜[YOOO]YJ\™]\›ˆYNÂˆBˆ	X\šÜÏZ[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	X›\ÊK	ÏÉÊJNÂˆ	›ÝÏQŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕX›WÛ˜[YJHTÈˆ”“ÓH[™›Ü›X][Û—ÜØÚ[XKX›\ÂˆÒT‘HX›WÜØÚ[XOQUPTÑJ
HS‘X›WÛ˜[YHSˆ
	X\šÜÊH‹	X›\ÊNÂˆYŠ
[
J	›ÝÖÉÛ‰×OÏÌ
HOOXÛÝ[
	X›\ÊJ\™]\›ˆ˜[ÙNÂˆYŠ[˜Ý[Û—Ù^\ÝÊ	Ø\ÝWÜÝÜ™IÊJP\ÝWÜÝÜ™J	ØXÚRÙ^KYKLŒ
NÂˆ™]\›ˆYNÂŸB™[˜Ý[ÛˆÝŒN—ÚX[ÝX›\Ê
^ÂˆÚÚÛÜ\˜][Û˜[ÜØÚ[XWÜ™\]Z\™J	ÚX[	ÊNÂŸB™[˜Ý[ÛˆÚÚÛZYÜ˜]WÚX[

^ÂˆÚÚÛÜ\˜][Û˜[ÛZYÜ˜][Û—Ø]]Üš^™Y

NÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ[Øš[WÙ]šXÙWÚX[
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ\Ù\—ÚY’QÒS•“Õ•Sˆ]šXÙWÚÙ^HTÒTŠNLJH“Õ•Sˆ\Ý™\œÚ[ÛˆTÒTŠ
H•SˆZ[Ý™\œÚ[ÛˆTÒTŠ
H•Sˆ[™›ÚYÜÙÈS••SˆX[Y˜XÝ\™\ˆTÒTŠL
H•Sˆ[Ù[Û˜[YHTÒTŠML
H•Sˆ]šXÙWÛ˜[YHTÒTŠML
H•Sˆ\ÜÝ]HTÒTŠÌ
H•Sˆ™X\ÛÛˆTÒTŠ
H•Sˆ˜]\žWÛ]™[ÓPSS••Sˆ˜]\žWÜÝ]HÓPSS••SˆÝ×ÜÝÙ\—Û[ÙHS–RS•
JH“Õ•SQUSˆ™]ÛÜš×ØÛÛ›™XÝYS–RS•
JH“Õ•SQUSˆ[\›™]Ü™XXÚX›HS–RS•
JH“Õ•SQUSˆ™]ÛÜš×Ý\HTÒTŠ
H•SˆØØ[Ú\TÒTŠ
H•SˆÝ[ÛY[[ÜžWØž]\È’QÒS••Sˆœ™YWÙ\Ú×Øž]\È’QÒS••SˆÝ[Ù\Ú×Øž]\È’QÒS••Sˆ\WÛÚÈS–RS•
JH“Õ•SQUSˆ\WÛ][˜ÞWÛ\ÈS••Sˆ\WÜÝ]\ÈS••Sˆ[Ûš]Ü—Ý\[YWÜÙXÛÛ™ÈS••SˆØ\\™YØ]UUSQH“Õ•Sˆ™XÙZ]™YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ˜]×Ü^[ØY”ÓÓˆ•SˆS’TUQHÑVH\WÛYÝ\Ù\—Ù]šXÙWÝ[YJ\Ù\—ÚY]šXÙWÚÙ^KØ\\™YØ]
KˆS‘VYÛYÝ\Ù\—Ý[YJ\Ù\—ÚYØ\\™YØ]
KˆS‘VYÛYÚX[
\WÛÚË™]ÛÜš×ØÛÛ›™XÝYØ\\™YØ]
KˆS‘VYÛYÝ™\œÚ[ÛŠ\Ý™\œÚ[Û‹[™›ÚYÜÙËØ\\™YØ]
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ[Øš[WÙ]šXÙWÚX[Û]\Ý
ˆ\Ù\—ÚY’QÒS•“Õ•Sˆ]šXÙWÚÙ^HTÒTŠNLJH“Õ•SˆX[ÚY’QÒS••Sˆ\Ý™\œÚ[ÛˆTÒTŠ
H•Sˆ[™›ÚYÜÙÈS••SˆX[Y˜XÝ\™\ˆTÒTŠL
H•Sˆ[Ù[Û˜[YHTÒTŠML
H•Sˆ˜]\žWÛ]™[ÓPSS••Sˆœ™YWÙ\Ú×Øž]\È’QÒS••Sˆ\WÛÚÈS–RS•
JH“Õ•SQUSˆ\WÛ][˜ÞWÛ\ÈS••Sˆ™]ÛÜš×ØÛÛ›™XÝYS–RS•
JH“Õ•SQUSˆ[\›™]Ü™XXÚX›HS–RS•
JH“Õ•SQUSˆ\ÜÝ]HTÒTŠÌ
H•SˆØ\\™YØ]UUSQH“Õ•Sˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆ’SPT–HÑVJ\Ù\—ÚY]šXÙWÚÙ^JKˆS‘VYÛYÝ[YJØ\\™YØ]
KˆS‘VYÛYØ[\
\WÛÚË™]ÛÜš×ØÛÛ›™XÝY˜]\žWÛ]™[Ø\\™YØ]
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂŸB‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØXÝ]š]KÙ]šXÙKZX[	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒN—ÚX[ÝX›\Ê
NÂˆ	Ø\\™YHY[\J	–ÉØØ\\™YØ]	×JH	‰ˆÝÝ[YJ	–ÉØØ\\™YØ]	×JHÈ]J	ÖK[KYšNœÉËÝÝ[YJ	–ÉØØ\\™YØ]	×JJHˆ]J	ÖK[KYšNœÉÊNÂˆ	]šXÙRÙ^HHš[J
Ýš[™ÊJ	VÉÙ]šXÙWÚY	×HÏÈ	–ÉÙ]šXÙWÚY	×HÏÈ	ÉÊJNÂˆYˆ
	]šXÙRÙ^OOOIÉÊH	]šXÙRÙ^HHÚLJ
	–ÉÛX[Y˜XÝ\™\‰×OÏÉÉÊK‰ß	ËŠ	–ÉÛ[Ù[Û˜[YI×OÏÉÉÊK‰ß	ËŠ	–ÉÙ]šXÙWÛ˜[YI×OÏÉÉÊJNÂˆ	˜[ÈHÂˆ
[
IVÉÚY	×KÝXœÝŠ	]šXÙRÙ^KNLJKÝXœÝŠ
Ýš[™ÊJ	–ÉØ\Ý™\œÚ[Û‰×OÏÉÉÊK
OÎ›[ÝXœÝŠ
Ýš[™ÊJ	–ÉØZ[Ý™\œÚ[Û‰×OÏÉÉÊK
OÎ›[ˆ\ÜÙ]
	–ÉØ[™›ÚYÜÙÉ×JOÊ[
I–ÉØ[™›ÚYÜÙÉ×N›[ÝXœÝŠ
Ýš[™ÊJ	–ÉÛX[Y˜XÝ\™\‰×OÏÉÉÊKL
OÎ›[ÝXœÝŠ
Ýš[™ÊJ	–ÉÛ[Ù[Û˜[YI×OÏÉÉÊKML
OÎ›[ˆÝXœÝŠ
Ýš[™ÊJ	–ÉÙ]šXÙWÛ˜[YI×OÏÉÉÊKML
OÎ›[ÝXœÝŠ
Ýš[™ÊJ	–ÉØ\ÜÝ]I×OÏÉÉÊKÌ
OÎ›[ÝXœÝŠ
Ýš[™ÊJ	–ÉÜ™X\ÛÛ‰×OÏÉÉÊK
OÎ›[ˆ\ÜÙ]
	–ÉØ˜]\žWÛ]™[	×JOÛX^
Z[ŠL
[
I–ÉØ˜]\žWÛ]™[	×JJN›[\ÜÙ]
	–ÉØ˜]\žWÜÝ]I×JOÊ[
I–ÉØ˜]\žWÜÝ]I×N›[Y[\J	–ÉÛÝ×ÜÝÙ\—Û[ÙI×JOÌNŒˆY[\J	–ÉÛ™]ÛÜš×ØÛÛ›™XÝY	×JOÌNŒY[\J	–ÉÚ[\›™]Ü™XXÚX›I×JOÌNŒÝXœÝŠ
Ýš[™ÊJ	–ÉÛ™]ÛÜš×Ý\I×OÏÉÉÊK
OÎ›[ˆÝXœÝŠ
Ýš[™ÊJ	–ÉÛØØ[Ú\	×OÏÉÉÊK
OÎ›[\ÜÙ]
	–ÉÝÝ[ÛY[[ÜžWØž]\É×JOÊ[
I–ÉÝÝ[ÛY[[ÜžWØž]\É×N›[ˆ\ÜÙ]
	–ÉÙœ™YWÙ\Ú×Øž]\É×JOÊ[
I–ÉÙœ™YWÙ\Ú×Øž]\É×N›[\ÜÙ]
	–ÉÝÝ[Ù\Ú×Øž]\É×JOÊ[
I–ÉÝÝ[Ù\Ú×Øž]\É×N›[ˆY[\J	–ÉØ\WÛÚÉ×JOÌNŒ\ÜÙ]
	–ÉØ\WÛ][˜ÞWÛ\É×JOÛX^

[
I–ÉØ\WÛ][˜ÞWÛ\É×JN›[\ÜÙ]
	–ÉØ\WÜÝ]\É×JOÊ[
I–ÉØ\WÜÝ]\É×N›[ˆ\ÜÙ]
	–ÉÛ[Ûš]Ü—Ý\[YWÜÙXÛÛ™É×JOÛX^

[
I–ÉÛ[Ûš]Ü—Ý\[YWÜÙXÛÛ™É×JN›[	Ø\\™YœÛÛ—Ù[˜ÛÙJ	‹”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJBˆNÂˆŽŽœ[Š’S”ÑT•QÓ“Ô‘HS•È[Øš[WÙ]šXÙWÚX[
\Ù\—ÚY]šXÙWÚÙ^K\Ý™\œÚ[Û‹Z[Ý™\œÚ[Û‹[™›ÚYÜÙËX[Y˜XÝ\™\‹[Ù[Û˜[YK]šXÙWÛ˜[YK\ÜÝ]K™X\ÛÛ‹˜]\žWÛ]™[˜]\žWÜÝ]KÝ×ÜÝÙ\—Û[ÙK™]ÛÜš×ØÛÛ›™XÝY[\›™]Ü™XXÚX›K™]ÛÜš×Ý\KØØ[Ú\Ý[ÛY[[ÜžWØž]\Ëœ™YWÙ\Ú×Øž]\ËÝ[Ù\Ú×Øž]\Ë\WÛÚË\WÛ][˜ÞWÛ\Ë\WÜÝ]\Ë[Ûš]Ü—Ý\[YWÜÙXÛÛ™ËØ\\™YØ]˜]×Ü^[ØY
HSQTÊËËËËËËËËËËËËËËËËËËËËËËËËËÊH‹	˜[ÊNÂˆ	X[YJ[
JŽŽ›Û™J”ÑSPÕY”“ÓH[Øš[WÙ]šXÙWÚX[ÒT‘H\Ù\—ÚYOÈS‘]šXÙWÚÙ^OOÈS‘Ø\\™YØ]OÈÔ‘Tˆ–HYTÐÈSRUH‹Ê[
IVÉÚY	×KÝXœÝŠ	]šXÙRÙ^KNLJK	Ø\\™YJVÉÚY	×OÏÌ
NÂˆŽŽœ[Š’S”ÑT•S•È[Øš[WÙ]šXÙWÚX[Û]\Ý
\Ù\—ÚY]šXÙWÚÙ^KX[ÚY\Ý™\œÚ[Û‹[™›ÚYÜÙËX[Y˜XÝ\™\‹[Ù[Û˜[YK˜]\žWÛ]™[œ™YWÙ\Ú×Øž]\Ë\WÛÚË\WÛ][˜ÞWÛ\Ë™]ÛÜš×ØÛÛ›™XÝY[\›™]Ü™XXÚX›K\ÜÝ]KØ\\™YØ]
BˆSQTÊËËËËËËËËËËËËËËÊHÓˆTPÐUHÑVHTUHX[ÚYUSQTÊX[ÚY
K\Ý™\œÚ[ÛUSQTÊ\Ý™\œÚ[ÛŠK[™›ÚYÜÙÏUSQTÊ[™›ÚYÜÙÊKX[Y˜XÝ\™\USQTÊX[Y˜XÝ\™\ŠK[Ù[Û˜[YOUSQTÊ[Ù[Û˜[YJK˜]\žWÛ]™[USQTÊ˜]\žWÛ]™[
Kœ™YWÙ\Ú×Øž]\ÏUSQTÊœ™YWÙ\Ú×Øž]\ÊK\WÛÚÏUSQTÊ\WÛÚÊK\WÛ][˜ÞWÛ\ÏUSQTÊ\WÛ][˜ÞWÛ\ÊK™]ÛÜš×ØÛÛ›™XÝYUSQTÊ™]ÛÜš×ØÛÛ›™XÝY
K[\›™]Ü™XXÚX›OUSQTÊ[\›™]Ü™XXÚX›JK\ÜÝ]OUSQTÊ\ÜÝ]JKØ\\™YØ]USQTÊØ\\™YØ]
H‹ˆÊ[
IVÉÚY	×KÝXœÝŠ	]šXÙRÙ^KNLJK	X[YÝXœÝŠ
Ýš[™ÊJ	–ÉØ\Ý™\œÚ[Û‰×OÏÉÉÊK
OÎ›[\ÜÙ]
	–ÉØ[™›ÚYÜÙÉ×JOÊ[
I–ÉØ[™›ÚYÜÙÉ×N›[ÝXœÝŠ
Ýš[™ÊJ	–ÉÛX[Y˜XÝ\™\‰×OÏÉÉÊKL
OÎ›[ÝXœÝŠ
Ýš[™ÊJ	–ÉÛ[Ù[Û˜[YI×OÏÉÉÊKML
OÎ›[\ÜÙ]
	–ÉØ˜]\žWÛ]™[	×JOÊ[
I–ÉØ˜]\žWÛ]™[	×N›[\ÜÙ]
	–ÉÙœ™YWÙ\Ú×Øž]\É×JOÊ[
I–ÉÙœ™YWÙ\Ú×Øž]\É×N›[Y[\J	–ÉØ\WÛÚÉ×JOÌNŒ\ÜÙ]
	–ÉØ\WÛ][˜ÞWÛ\É×JOÊ[
I–ÉØ\WÛ][˜ÞWÛ\É×N›[Y[\J	–ÉÛ™]ÛÜš×ØÛÛ›™XÝY	×JOÌNŒY[\J	–ÉÚ[\›™]Ü™XXÚX›I×JOÌNŒÝXœÝŠ
Ýš[™ÊJ	–ÉØ\ÜÝ]I×OÏÉÉÊKÌ
OÎ›[	Ø\\™YJNÂˆ™]\›ˆÉÛÚÉÏOYK	ÚX[ÚY	ÏO‰X[Y	Ü™XÙZ]™YØ]	ÏO™]J	ØÉÊWNÂŸJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ù]šXÙKZX[	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒN—ÚX[ÝX›\Ê
NÂˆ	O]š[J
Ýš[™ÊJ	ÑÑUÉÜI×OÏÉÉÊJNÈ	Ú\™OIÌOLIÎÈ	\™ÜÏV×NÂˆYŠ	HOOIÉÊ^È	Ú\™KHˆS‘
ÓÓÐU
\Ë™š\œÝÛ˜[YK	È	Ë\Ë›\ÝÛ˜[YJHRÑHÈÔˆ›[Ù[Û˜[YHRÑHÈÔˆ˜\Ý™\œÚ[ÛˆRÑHÈÔˆ™]šXÙWÚÙ^HRÑHÊHŽÈ	IÉIË‰K‰ÉIÎÈ	\™ÜÏVÉ			NÈBˆ	][\ÏQŽŽ˜[
”ÑSPÕŠ‹ÓÓÐU
\Ë™š\œÝÛ˜[YK	È	Ë\Ë›\ÝÛ˜[YJH\Ù\—Û˜[YK‹]H›ÛWÝ]KˆSQTÕSTQ‘ŠRS•UK˜Ø\\™YØ]“ÕÊ
JHÝ[WÛZ[]\ËˆÐTÑHÒSˆSQTÕSTQ‘ŠRS•UK˜Ø\\™YØ]“ÕÊ
JOŒŒSˆ	ÜÝ[IÈÒSˆ˜\WÛÚÏLÔˆ›™]ÛÜš×ØÛÛ›™XÝYLSˆ	Ù\œ›Ü‰ÈÒSˆ˜˜]\žWÛ]™[TÈ“Õ•SS‘˜˜]\žWÛ]™[MHSˆ	ÝØ\›š[™ÉÈÒSˆ™œ™YWÙ\Ú×Øž]\ÈTÈ“Õ•SS‘™œ™YWÙ\Ú×Øž]\ÏLÍŽÌLLˆSˆ	ÝØ\›š[™ÉÈÒSˆ˜\WÛ][˜ÞWÛ\ÏLSˆ	ÝØ\›š[™ÉÈSÑH	ÛÚÉÈS‘X[ÜÝ]\Âˆ”“ÓH[Øš[WÙ]šXÙWÚX[Û]\Ý“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšY[\Ù\—ÚYQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]\Ëœ›ÛWÚYÒT‘H	Ú\™HÔ‘Tˆ–H˜Ø\\™YØ]TÐÈSRUL‹	\™ÜÊNÂˆ	Ý]ÏQŽŽ›Û™J”ÑSPÕÓÕS•

ŠHÝ[Ù]šXÙ\ËÕSJØ\\™YØ]UWÔÕPŠ“ÕÊ
KS•T•SŒRS•UJJHÝ[WÙ]šXÙ\ËÕSJ\WÛÚÏL
H\WÙ˜Z[YÕSJ™]ÛÜš×ØÛÛ›™XÝYL
HÙ™›[™WÙ]šXÙ\ËÕSJ˜]\žWÛ]™[MJHÝ×Ø˜]\žKÕSJœ™YWÙ\Ú×Øž]\ÏLÍŽÌLLŠHÝ×ÜÝÜ˜YÙK“ÕS‘
U‘Ê\WÛ][˜ÞWÛ\ÊJH]™×Û][˜ÞWÛ\È”“ÓH[Øš[WÙ]šXÙWÚX[Û]\ÝŠNÂˆ™]\›ˆÉÚ][\ÉÏO‰][\Ë	ÜÝ]ÉÏO‰Ý]ÏÎ–×K	ÜÚ]WÝ™\œÚ[Û‰ÏO”ÒUWÕ‘T”ÒSÓ‹	Ø\Ý™\œÚ[Û‰ÏOTÕ‘T”ÒSÓ—NÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ù]šXÙKZX[ÞÝ\Ù\—ÚYKÚ\ÝÜžIË[˜Ý[ÛŠ		‹	J^ÂˆÝŒN—ÚX[ÝX›\Ê
NÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕ
ˆ”“ÓH[Øš[WÙ]šXÙWÚX[ÒT‘H\Ù\—ÚYOÈÔ‘Tˆ–HØ\\™YØ]TÐÈSRUŒ‹Ê[
IÉÝ\Ù\—ÚY	×WJWNÂŸK˜[ÙKQRSŠNÂ‚‚‹ÊˆOOOOOOOOOOOOOOOOHŒNÎˆ6*6,va¶)öavaÈ6*6)ö,¶+öã6+È6b6o¶b6-6-6+¶-öb6-ÈOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÝŒN×Ýš\Ú]ÝX›\Ê
^ÂˆÚÚÛÜ\˜][Û˜[ÜØÚ[XWÜ™\]Z\™J	ÛYØXÞWÝš\Ú]	ÊNÂŸB™[˜Ý[ÛˆÚÚÛZYÜ˜]WÛYØXÞWÝš\Ú]

^ÂˆÚÚÛÜ\˜][Û˜[ÛZYÜ˜][Û—Ø]]Üš^™Y

NÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ[œÜXÝÜ—Û[Ù\È
ˆ\Ù\—ÚY’QÒS•’SPT–HÑVKˆ[ÙHTÒTŠÌ
H“Õ•SQUS	Ø]]ÉËˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆ\]YØžH’QÒS••Sˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS‘VYÚ[œÜXÝÜ—Û[ÙJ[ÙJBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ[™WÝš\Ú]Ü™\ÜÈ
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ\Ù\—ÚY’QÒS•“Õ•Sˆ[™WÚY’QÒS•“Õ•Sˆš\Ú]Ý\HTÒTŠÌ
H“Õ•SQUS	ÙšY[	ËˆÝ\YØ]UUSQH“Õ•Sˆš[š\ÚYØ]UUSQH•Sˆ]ÕP“H“Õ•Sˆ™ÈÕP“H“Õ•SˆXÛ\™YÜ™\Ù[ØÛÝ[S••SˆXÝX[Ü™\Ù[ØÛÝ[S••SˆÝ[Û[™WÝ™ZXÛ\ÈS••Sˆ^\™YÜ™\Ù[ØÛÝ[S••Sˆ™\Ù[Û›ÝXÙWØÛÝ[S••SˆÝ\\š\ÛÜ—Ý\Ù\—ÚY’QÒS••SˆÝ\\š\ÛÜ—ÜØÛÜ™HPÒSPS
‹ŠH•SˆÝ\\š\ÛÜ—Û›ÝHV•Sˆ™\ÜÝ^V•SˆÝ×Ü]TÒTŠL
H“Õ•SˆÝ]\ÈTÒTŠŒ
H“Õ•SQUS	ÜÝX›Z]Y	ËˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆS‘VYÛœ—Ý\Ù\—Ù]J\Ù\—ÚYÝ\YØ]
KˆS‘VYÛœ—Û[™WÙ]J[™WÚYÝ\YØ]
KˆS‘VYÛœ—Ý\WÙ]Jš\Ú]Ý\KÝ\YØ]
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈÝX›Ü™[˜]WÙZ[WÜ™]šY]ÜÈ
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ™]šY]Ù\—ÚY’QÒS•“Õ•SˆÝXš™XÝÝ\Ù\—ÚY’QÒS•“Õ•Sˆ™]šY]×Ù]HUH“Õ•Sˆ[™WÚY’QÒS••Sˆ][™[˜ÙWÜØÛÜ™HPÒSPS
‹ŠH“Õ•SQUSˆÚXÚÛ\ÝÜØÛÜ™HPÒSPS
‹ŠH“Õ•SQUSˆ›ÝXÙWÜØÛÜ™HPÒSPS
‹ŠH“Õ•SQUSˆÛÝ™\˜YÙWÜØÛÜ™HPÒSPS
‹ŠH“Õ•SQUSˆ]X[]WÜØÛÜ™HPÒSPS
‹ŠH“Õ•SQUSˆÝ[ÜØÛÜ™HPÒSPS
ËŠH“Õ•SQUSˆ›ÝHV•SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÙZ[WÜ™]šY]Ê™]šY]Ù\—ÚYÝXš™XÝÝ\Ù\—ÚY™]šY]×Ù]K[™WÚY
KˆS‘VYÜÙ—ÜÝXš™XÝÙ]JÝXš™XÝÝ\Ù\—ÚY™]šY]×Ù]JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂŸB™[˜Ý[ÛˆÝŒN×Ü›ÛWÛ[ÙJ	\Ù\’Y
^ÂˆÝŒN×Ýš\Ú]ÝX›\Ê
NÂˆ	OQŽŽ›Û™J”ÑSPÕ‹]H›ÛWÝ]H”“ÓH\Ù\œÈHQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYÒT‘HKšYOÈ‹Ê[
I\Ù\’YJNÂˆ	›ÛO]š[J
Ýš[™ÊJ	VÉÜ›ÛWÝ]I×OÏÉÉÊJNÂˆ	›ÛS›Ü›O[X—ÜÝÛÝÙ\ŠÝ—Ü™\XÙJÉöb‰Ë	ö`É×KÉöã	Ë	öªI×K	›ÛJK	ÕU‹N	ÊNÂˆ	X[X[QŽŽ›Û™J”ÑSPÕ[ÙH”“ÓH[œÜXÝÜ—Û[Ù\ÈÒT‘H\Ù\—ÚYOÈS‘\×ØXÝ]™OLH‹Ê[
I\Ù\’YJNÂˆYŠ	X[X[	‰ˆ	X[X[ÉÛ[ÙI×HOOIØ]]ÉÊH™]\›ˆ	X[X[ÉÛ[ÙI×NÂˆ	J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH\Ù\—Û[™\ÈÒT‘H\Ù\—ÚYOÈ‹Ê[
I\Ù\’YJVÉÛ‰×OÏÌ
NÂ‚ˆËÈ6a¶`¶-8 #6aö)öã6)ö,v-6+È6*6)öã6+È6o¶ã6-6)ö,ˆ0ªö*6)ö,¶,v,ð®È6*6,v,v,öã6-6b6a¶+ö&È6¡¶b6aˆ0ªö,ö,v*6)ö,¶,v,ð®È6-6)öava6b6)ö¦6aöe0ªö*6)ö,¶,v,ð®È6)ö,ö*‹‚ˆYŠX—ÜÝœÜÊ	›ÛS›Ü›K	ö,ö,v*6)ö,¶,v,ÉÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	ö*6)ö,¶,v,È6)ö,v-6+ÉÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	ö,v)¶ã6,È6)ö+ö)ö,vaÈ6*6)ö,¶,v,öã	ÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	ØÚYYˆ[œÜXÝÜ‰ÊHOOY˜[ÙJH™]\›ˆ	ØÚYY—Ú[œÜXÝÜ‰ÎÂˆYŠX—ÜÝœÜÊ	›ÛS›Ü›K	ö«ö-6*ˆ6avb6*¶b6,vã	ÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	Û[ÝÜˆ]›Û	ÊHOOY˜[ÙJH™]\›ˆ	Û[ÝÜ—Ü]›Û	ÎÂˆYŠX—ÜÝœÜÊ	›ÛS›Ü›K	ö«ö-6*ˆ6+¶b6+ö,vb6ã6ã	ÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	ö*6)ö,¶,v,È6«ö-6*‰ÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	Ý™ZXÛH]›Û	ÊHOOY˜[ÙJH™]\›ˆ	Ý™ZXÛWÜ]›Û	ÎÂˆYŠX—ÜÝœÜÊ	›ÛS›Ü›K	ö*6)ö,¶,v,È6av`¶ã6aIÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	Ü™\ÚY[[œÜXÝÜ‰ÊHOOY˜[ÙJH™]\›ˆ	Ü™\ÚY[Ú[œÜXÝÜ‰ÎÂˆYŠX—ÜÝœÜÊ	›ÛS›Ü›K	öa¶)ö.6,H6+¶-ÉÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	ö,v)¶ã6,È6+¶-ÉÊHOOY˜[ÙH	›ÛS›Ü›OOOIöa¶)ö.6,IÈX—ÜÝœÜÊ	›ÛS›Ü›K	Û[™HÝ\\š\ÛÜ‰ÊHOOY˜[ÙJH™]\›ˆ	Û[™WÜÝ\\š\ÛÜ‰ÎÂˆYŠX—ÜÝœÜÊ	›ÛS›Ü›K	öa¶ã6,vb6ã6)ö+ö)ö,vã	ÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	öªv)ö,v-6a¶)ö,È6)ö+ö)ö,vã	ÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	ØYZ[š\Ý˜]]™IÊHOOY˜[ÙJH™]\›ˆ	ØYZ[š\Ý˜]]™WÝš\Ú]	ÎÂˆYŠX—ÜÝœÜÊ	›ÛS›Ü›K	ö*6)ö,¶,v,ÉÊHOOY˜[ÙHX—ÜÝœÜÊ	›ÛS›Ü›K	Ú[œÜXÝÜ‰ÊHOOY˜[ÙJH™]\›ˆ	LOÉÜ™\ÚY[Ú[œÜXÝÜ‰Î‰Ý™ZXÛWÜ]›Û	ÎÂˆ™]\›ˆ	ÛÝ\‰ÎÂŸB™[˜Ý[ÛˆÝŒN×Û[™WÜÛ˜\ÚÝ
	[™RY
^Âˆ	[™RYJ[
I[™RYÂˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH™ZXÛ\ÈÒT‘H[™WÚYOÈ‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	™\Ù[J[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕK™š]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈHÒT‘HK›[™WÚYOÈS‘K˜Ü™X]YØ]PÕT‘UJ
HS‘K˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJH‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	XÛ\™YI™\Ù[Âˆ	^\™YJ[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕK™š]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈH“ÒSˆš]™\œÈÓˆšYXK™š]™\—ÚYQ•“ÒSˆ™ZXÛWÙš]™\œÈ™Óˆ™™š]™\—ÚYYšYQ•“ÒSˆ™ZXÛ\ÈˆÓˆ‹šY]™™ZXÛWÚYÒT‘HK›[™WÚYOÈS‘K˜Ü™X]YØ]PÕT‘UJ
HS‘K˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJHS‘
ÓÐSTÐÑJ^WÛX×ÜÝ]\Ë	ÉÊHRÑH	Évava¶`¶-‰IÈÔˆÓÐSTÐÑJ›ÜÛX×ÜÝ]\Ë	ÉÊHRÑH	Évava¶`¶-‰IÈÔˆÓÐSTÐÑJ‹XÚÚ[œÜXÝ[Û—Ù^\™K	ÉÊO‰ÉÈS‘‹XÚÚ[œÜXÝ[Û—Ù^\™HUWÑ“Ô“PU
ÕT‘UJ
K	ÉVKÉ[KÉY	ÊHÔˆÓÐSTÐÑJ‹š[œÝ\˜[˜ÙWÙ^\™K	ÉÊO‰ÉÈS‘‹š[œÝ\˜[˜ÙWÙ^\™HUWÑ“Ô“PU
ÕT‘UJ
K	ÉVKÉ[KÉY	ÊJH‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	›ÝXÙPÛÝ[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH›ÝXÙ\Èˆ“ÒSˆ][™[˜Ù\ÈHÓˆK™š]™\—ÚY[‹™š]™\—ÚYÒT‘HK›[™WÚYOÈS‘K˜Ü™X]YØ]PÕT‘UJ
HS‘K˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJHS‘‹˜Ü™X]YØ]QUWÔÕPŠ“ÕÊ
KS•T•SÌVJH‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	[™OQŽŽ›Û™J”ÑSPÕYÛÙKÜšYÚ[‹\Ý[˜][Ûˆ”“ÓH[™\ØÒT‘HYOÈ‹É[™RYJNÂˆ	Ý\\š\ÛÜœÏQŽŽ˜[
”ÑSPÕKšY’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH˜[YK‹]H›ÛWÝ]H”“ÓH\Ù\—Û[™\È[“ÒSˆ\Ù\œÈHÓˆKšY][\Ù\—ÚYQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYÒT‘H[›[™WÚYOÈS‘
‹]HRÑH	Éva¶)ö.6,H6+¶-ÉIÈÔˆ‹]HRÑH	Év*6)ö,¶,v,È6av`¶ã6aIIÊH‹É[™RYJNÂˆ™]\›ˆÉÛ[™IÏO‰[™K	ÝÝ[Û[™WÝ™ZXÛ\ÉÏO‰Ý[	ØÝ\œ™[Ü™\Ù[ØÛÝ[	ÏO‰™\Ù[	ÙXÛ\™YÜ™\Ù[ØÛÝ[	ÏO‰XÛ\™Y	Ù^\™YÜ™\Ù[ØÛÝ[	ÏO‰^\™Y	Ü™\Ù[Û›ÝXÙWØÛÝ[	ÏO‰›ÝXÙPÛÝ[	ÝÙ^WØ][™[˜ÙWØÛÝ[	ÏO‰™\Ù[	ÜÝ\\š\ÛÜœÉÏO‰Ý\\š\ÛÜœ×NÂŸB™[˜Ý[ÛˆÝŒNLWÛ[™WÜÛ˜\ÚÝÊ\œ˜^H	[™RYË	\Ù\’Y[[
^Âˆ	YÏX\œ˜^WÝ˜[Y\Ê\œ˜^WÝ[š\]YJ\œ˜^WÛX\
	Ú[˜[	Ë	[™RYÊJJNÂˆYŠIYÊ\™]\›ˆ×NÂˆ	OZ[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	YÊK	ÏÉÊJNÂˆ	ÛÝ[\œÏWÝŒNLWÛZ\ÜÚ[Û—Û[™WØÛÝ[\œÊ	YÊNÉÝ]V×NÂˆ›Ü™XXÚ
	YÈ\È	Y
^Âˆ	ÏIÛÝ[\œÖÉYNÂˆ	Ý]ÉYOVÉÛ[™IÏO›[	ÝÝ[Ý™ZXÛ\ÉÏO‰ÖÉÝÝ[Û[™WÝ™ZXÛ\É×K	Ü™\Ù[ØÛÝ[	ÏO‰ÖÉØÝ\œ™[Ü™\Ù[ØÛÝ[	×K	ØÚXÚÙYØÛÝ[	ÏOŒ	Û›ÝXÙWØÛÝ[	ÏOŒˆ	Ù^\™YÜ™\Ù[ØÛÝ[	ÏO‰ÖÉÙ^\™YÜ™\Ù[ØÛÝ[	×K	ÜÝXœØÜš\[Û—ÙXÜ™\Ù[ØÛÝ[	ÏO‰ÖÉÙXØÛÝ[	×K	ØÛÝ™\˜YÙWÜ\˜Ù[	ÏOŒŒ	ÝÙ^WÝš\Ú]	ÏO›[NÂˆBˆ›Ü™XXÚ
ŽŽ˜[
”ÑSPÕYÛÙKÜšYÚ[‹\Ý[˜][Ûˆ”“ÓH[™\ØÒT‘HYSˆ
	JH‹	YÊH\È	›ÝÊIÝ]Ê[
I›ÝÖÉÚY	×WVÉÛ[™I×OI›ÝÎÂˆËÈS’SÓˆ™\Ù\™\ÈHÛ™ZXÛK[[™HÔˆ][™YYš]™\ˆ[K[˜ÛY[™ÂˆËÈÝX›Z\ÜÚ[ÛœÈÚÜÙH™ZXÛH\ÈZ\ÜÚ[™ËˆÛÝ[XXÚ™ZXÛKÙš]™\ˆÙ^HÛ˜ÙK‚ˆ	ÚXÚÙYQŽŽ˜[
”ÑSPÕ]Ë›[™WÚYÓÕS•
TÕSÕ]Ë™ZXÛWÚÙ^JHˆ”“ÓH
ˆÑSPÕ‹›[™WÚYÓÐSTÐÑJÜË™ZXÛWÚYÜË™š]™\—ÚY
H™ZXÛWÚÙ^H”“ÓHÚXÚÛ\ÝÜÝX›Z\ÜÚ[ÛœÈÜÈ“ÒSˆ™ZXÛ\ÈˆÓˆ‹šYXÜË™ZXÛWÚYˆÒT‘H‹›[™WÚYSˆ
	JHS‘ÜË˜Ü™X]YØ]PÕT‘UJ
HS‘ÜË˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJBˆS’SÓˆSˆÑSPÕK›[™WÚYÓÐSTÐÑJÜË™ZXÛWÚYÜË™š]™\—ÚY
H™ZXÛWÚÙ^H”“ÓHÚXÚÛ\ÝÜÝX›Z\ÜÚ[ÛœÈÜÈ“ÒSˆ][™[˜Ù\ÈHÓˆK™š]™\—ÚYXÜË™š]™\—ÚYˆÒT‘HK›[™WÚYSˆ
	JHS‘ÜË˜Ü™X]YØ]PÕT‘UJ
HS‘ÜË˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJBˆS‘K˜Ü™X]YØ]PÕT‘UJ
HS‘K˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJBˆ
H]ÈÔ“ÕT–H]Ë›[™WÚY‹\œ˜^WÛY\™ÙJ	YË	YÊJNÂˆ›Ü™XXÚ
	ÚXÚÙY\È	›ÝÊIÝ]Ê[
I›ÝÖÉÛ[™WÚY	×WVÉØÚXÚÙYØÛÝ[	×OJ[
I›ÝÖÉÛ‰×NÂˆ	›ÝXÙ\ÏQŽŽ˜[
”ÑSPÕK›[™WÚYÓÕS•
TÕSÕšY
Hˆ”“ÓH›ÝXÙ\È“ÒSˆ][™[˜Ù\ÈHÓˆK™š]™\—ÚY[™š]™\—ÚYˆÒT‘HK›[™WÚYSˆ
	JHS‘˜Ü™X]YØ]PÕT‘UJ
HS‘˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJBˆS‘K˜Ü™X]YØ]PÕT‘UJ
HS‘K˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJHÔ“ÕT–HK›[™WÚY‹	YÊNÂˆ›Ü™XXÚ
	›ÝXÙ\È\È	›ÝÊIÝ]Ê[
I›ÝÖÉÛ[™WÚY	×WVÉÛ›ÝXÙWØÛÝ[	×OJ[
I›ÝÖÉÛ‰×NÂˆYŠ	\Ù\’Y
^Âˆ	š\Ú]ÏQŽŽ˜[
”ÑSPÕK›[™WÚYKšYKœÝ]\ËK˜[Y]YK˜[Y][Û—Ü\˜Ù[KœÝ\YØ]K™š[š\ÚYØ]”“ÓHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈBˆ“ÒSˆ
ÑSPÕ[™WÚYPV
Y
HY”“ÓHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈÒT‘H\Ù\—ÚYOÈS‘[™WÚYSˆ
	JBˆS‘Ý\YØ]PÕT‘UJ
HS‘Ý\YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJHÔ“ÕT–H[™WÚY
H]\ÝÓˆ]\ÝšY[KšY‹\œ˜^WÛY\™ÙJÊ[
I\Ù\’YK	YÊJNÂˆ›Ü™XXÚ
	š\Ú]È\È	›ÝÊ^ÉYJ[
I›ÝÖÉÛ[™WÚY	×NÝ[œÙ]
	›ÝÖÉÛ[™WÚY	×JNÉÝ]ÉYVÉÝÙ^WÝš\Ú]	×OI›ÝÎßBˆBˆ›Ü™XXÚ
	Ý]\È	‰›ÝÊI›ÝÖÉØÛÝ™\˜YÙWÜ\˜Ù[	×OWÝŒNLWÜÝ
	›ÝÖÉØÚXÚÙYØÛÝ[	×K	›ÝÖÉÝÝ[Ý™ZXÛ\É×JNÂˆ[œÙ]
	›ÝÊNÂˆ™]\›ˆ	Ý]ÂŸB™[˜Ý[ÛˆÝŒNLWÛ[™WÜÛ˜\ÚÝ
	[™RY	\Ù\’Y[[
^Âˆ	[™RYJ[
I[™RYÂˆ	[™OQŽŽ›Û™J”ÑSPÕYÛÙKÜšYÚ[‹\Ý[˜][Ûˆ”“ÓH[™\ØÒT‘HYOÈ‹É[™RYJNÂˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH™ZXÛ\ÈÒT‘H[™WÚYOÈ‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	™\Ù[J[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕš]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈÒT‘H[™WÚYOÈS‘UJÜ™X]YØ]
OPÕT‘UJ
H‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	ÚXÚÙYJ[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕÓÐSTÐÑJÜË™ZXÛWÚYÜË™š]™\—ÚY
JHˆ”“ÓHÚXÚÛ\ÝÜÝX›Z\ÜÚ[ÛœÈÜÈQ•“ÒSˆ™ZXÛ\ÈˆÓˆ‹šYXÜË™ZXÛWÚYˆÒT‘HUJÜË˜Ü™X]YØ]
OPÕT‘UJ
HS‘
‹›[™WÚYOÈÔˆVTÕÊÑSPÕH”“ÓH][™[˜Ù\ÈHÒT‘HK™š]™\—ÚYXÜË™š]™\—ÚYS‘K›[™WÚYOÈS‘UJK˜Ü™X]YØ]
OPÕT‘UJ
JJH‹É[™RY	[™RYJVÉÛ‰×OÏÌ
NÂˆ	›ÝXÙ\ÏJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH›ÝXÙ\ÈÒT‘HUJ˜Ü™X]YØ]
OPÕT‘UJ
HS‘VTÕÊÑSPÕH”“ÓH][™[˜Ù\ÈHÒT‘HK™š]™\—ÚY[™š]™\—ÚYS‘K›[™WÚYOÈS‘UJK˜Ü™X]YØ]
OPÕT‘UJ
JH‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	^\™YJ[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕK™š]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈH“ÒSˆš]™\œÈÓˆšYXK™š]™\—ÚYQ•“ÒSˆ™ZXÛWÙš]™\œÈ™Óˆ™™š]™\—ÚYYšYQ•“ÒSˆ™ZXÛ\ÈˆÓˆ‹šY]™™ZXÛWÚYˆÒT‘HK›[™WÚYOÈS‘UJK˜Ü™X]YØ]
OPÕT‘UJ
HS‘
ÓÐSTÐÑJ^WÛX×ÜÝ]\Ë	ÉÊHRÑH	Évava¶`¶-‰IÈÔˆÓÐSTÐÑJ›ÜÛX×ÜÝ]\Ë	ÉÊHRÑH	Évava¶`¶-‰IÈÔˆ
ÓÐSTÐÑJ‹XÚÚ[œÜXÝ[Û—Ù^\™K	ÉÊO‰ÉÈS‘‹XÚÚ[œÜXÝ[Û—Ù^\™OUWÑ“Ô“PU
ÕT‘UJ
K	ÉVKÉ[KÉY	ÊJHÔˆ
ÓÐSTÐÑJ‹š[œÝ\˜[˜ÙWÙ^\™K	ÉÊO‰ÉÈS‘‹š[œÝ\˜[˜ÙWÙ^\™OUWÑ“Ô“PU
ÕT‘UJ
K	ÉVKÉ[KÉY	ÊJJH‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	XJ[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕK™š]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈH“ÒSˆš]™\œÈÓˆšYXK™š]™\—ÚYÒT‘HK›[™WÚYOÈS‘UJK˜Ü™X]YØ]
OPÕT‘UJ
BˆS‘VTÕÊÑSPÕH”“ÓHš[ÈˆÒT‘H
‹™š]™\—ÚYYšYÔˆ‹›˜][Û˜[ÚYY›˜][Û˜[ÚY
HS‘
‹œÝ]\ÈTÈ•SÔˆ‹œÝ]\È“ÕRÑH	Évo¶,v+ö)ö+¶*‰IÊJH‹É[™RYJVÉÛ‰×OÏÌ
NÂˆ	š\Ú]I\Ù\’YÑŽŽ›Û™J”ÑSPÕYÝ]\Ë˜[Y]Y˜[Y][Û—Ü\˜Ù[Ý\YØ]š[š\ÚYØ]”“ÓHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈÒT‘H\Ù\—ÚYOÈS‘[™WÚYOÈS‘UJÝ\YØ]
OPÕT‘UJ
HÔ‘Tˆ–HYTÐÈSRUH‹Ê[
I\Ù\’Y	[™RYJN›[Âˆ™]\›ˆÉÛ[™IÏO‰[™K	ÝÝ[Ý™ZXÛ\ÉÏO‰Ý[	Ü™\Ù[ØÛÝ[	ÏO‰™\Ù[	ØÚXÚÙYØÛÝ[	ÏO‰ÚXÚÙY	Û›ÝXÙWØÛÝ[	ÏO‰›ÝXÙ\Ëˆ	Ù^\™YÜ™\Ù[ØÛÝ[	ÏO‰^\™Y	ÜÝXœØÜš\[Û—ÙXÜ™\Ù[ØÛÝ[	ÏO‰X	ØÛÝ™\˜YÙWÜ\˜Ù[	ÏO—ÝŒNLWÜÝ
	ÚXÚÙY	Ý[
K	ÝÙ^WÝš\Ú]	ÏO‰š\Ú]Î›[NÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KÝš\Ú]\›ÙÜ˜[IË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	›ÙÏWÝŒNLWÛZ\ÜÚ[Û—Ü›ÙÜ™\ÜÊ	JNÂˆ	[™RYÏX\œ˜^WÛX\
	Ú[˜[	Ë\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ[™WÚY”“ÓH\Ù\—Û[™\ÈÒT‘H\Ù\—ÚYOÈ‹Ê[
IVÉÚY	×WJK	Û[™WÚY	ÊJNÂˆ	Û˜\ÚÝÏWÝŒNLWÛ[™WÜÛ˜\ÚÝÊ	[™RYË	VÉÚY	×JNÂˆ	[™\ÏX\œ˜^WÛX\
[˜Ý[ÛŠ	Y
H\ÙH
	Û˜\ÚÝÊ^È™]\›ˆ	Û˜\ÚÝÖÉYNÈK	[™RYÊNÂˆ™]\›ˆÉÛ[ÙIÏO‰›ÙÖÉÜ›ÛWÚÙ^I×K	Ù]IÏO™]J	ÖK[KY	ÊK	ÜÝ[[X\žIÏO‰›ÙÖÉÜÝ[[X\žI×K	Ý\™Ù]ÉÏO‰›ÙÖÉÝ\™Ù]É×K	Û[™\ÉÏO‰[™\×NÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÛ[™K]š\Ú]ËÛ[™KÞÛ[™WÚYKÜÛ˜\ÚÝ	Ë[˜Ý[ÛŠ		‹	J^Âˆ	YÏ]\Ù\—Û[™WÚYÊ	JNÈ	YJ[
IÉÛ[™WÚY	×NÂˆYŠ\×Ø\œ˜^J	YÊH	‰ˆZ[—Ø\œ˜^J	Y\œ˜^WÛX\
	Ú[˜[	Ë	YÊKYJJHŽ™\œ›ÜŠ	ö)öã6aˆ6+¶-È6+ö,H6av+v+öb6+öaÈ6+ö,ö*¶,v,öã6-6av)È6a¶ã6,ö*‰ËÊNÂˆ™]\›ˆÝŒN×Û[™WÜÛ˜\ÚÝ
	Y
NÂŸJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÛ[™K]š\Ú]ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒN×Ýš\Ú]ÝX›\Ê
NÂˆ	YJ[
J	–ÉÛ[™WÚY	×OÏÌ
NÈYŠIY
HŽ™\œ›ÜŠ	ö)öa¶*¶+¶)ö*6+¶-È6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ	YÏ]\Ù\—Û[™WÚYÊ	JNÈYŠ\×Ø\œ˜^J	YÊH	‰ˆZ[—Ø\œ˜^J	Y\œ˜^WÛX\
	Ú[˜[	Ë	YÊKYJJHŽ™\œ›ÜŠ	ö)öã6aˆ6+¶-È6+ö,H6av+v+öb6+öaÈ6+ö,ö*¶,v,öã6-6av)È6a¶ã6,ö*‰ËÊNÂˆÉ]	™×O]˜[YÙ[Ê	–ÉÛ]	×OÏÛ[	–ÉÛ™É×OÏÛ[
NÈYŠ	]OO[[
HŽ™\œ›ÜŠ	öavb6`¶.vã6*ˆ6avªv)öa¶ã6av.v*¶*6,H6a6)ö,¶aH6)ö,ö*‰ËŒŠNÂˆ	Ý\Ý][Û—Ø]ÜÚ[
	]	™ËÉYKX^
K
[
WÜ™\WÜÙ][™Ê	Û[™WÝš\Ú]Ù^˜WÜ˜Y]\×ÛIËL
JJNÈYŠIÝ
HŽ™\œ›ÜŠ	ö*6,v)öã6*ö*6*ˆ6*6)ö,¶+öã6+È6*6)öã6+È6+ö,H6av+v+öb6+öaÈ6+¶-È6ã6)È6)öã6,ö*¶«ö)öaÈ6(¶aˆ6+v-¶b6,H6+ö)ö-6*¶aÈ6*6)ö-6ã6+ÉËÊNÂˆYŠ[\J	–ÉÜÝ×Ù]I×JHÝœÜÊ
Ýš[™ÊI–ÉÜÝ×Ù]I×K	Ù]Nš[XYÙIÊHOOL
HŽ™\œ›ÜŠ	ö*ö*6*ˆ6av,ö*¶`¶ã6aH6*¶-vb6ã6,H6)ö,ˆ6+öb6,v*6ã6aˆ6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ	Ï[X^

[
WÜ™\WÜÙ][™Ê	Û[™WÝš\Ú]ÜÝ×ÝÚY	ËLŽ
JNÈ	O[X^
ÍKZ[ŠL
[
WÜ™\WÜÙ][™Ê	Û[™WÝš\Ú]ÜÝ×Ü]X[]IËÌ
JJNÂˆ	]SYYXNŽœØ]™P˜\ÙM
	–ÉÜÝ×Ù]I×K	Û[™WÝš\Ú]ÉË	Ë	JNÂˆ	Û˜\WÝŒN×Û[™WÜÛ˜\ÚÝ
	Y
NÈ	XÝX[[X^

[
J	–ÉØXÝX[Ü™\Ù[ØÛÝ[	×OÏÌ
JNÂˆ	YQŽŽš[œÙ\
’S”ÑT•S•È[™WÝš\Ú]Ü™\ÜÊ\Ù\—ÚY[™WÚYš\Ú]Ý\KÝ\YØ]š[š\ÚYØ]]™ËXÛ\™YÜ™\Ù[ØÛÝ[XÝX[Ü™\Ù[ØÛÝ[Ý[Û[™WÝ™ZXÛ\Ë^\™YÜ™\Ù[ØÛÝ[™\Ù[Û›ÝXÙWØÛÝ[™\ÜÝ^Ý×Ü]Ý]\ÊHSQTÊËËË“ÕÊ
K“ÕÊ
KËËËËËËËËË	ÜÝX›Z]Y	ÊH‹Ê[
IVÉÚY	×K	YÝŒN×Ü›ÛWÛ[ÙJ	VÉÚY	×JK	]	™Ë
[
IÛ˜\ÉÙXÛ\™YÜ™\Ù[ØÛÝ[	×K	XÝX[
[
IÛ˜\ÉÝÝ[Û[™WÝ™ZXÛ\É×K
[
IÛ˜\ÉÙ^\™YÜ™\Ù[ØÛÝ[	×K
[
IÛ˜\ÉÜ™\Ù[Û›ÝXÙWØÛÝ[	×Kš[J
Ýš[™ÊJ	–ÉÜ™\ÜÝ^	×OÏÉÉÊJK	]JNÂˆ™]\›ˆÉÚY	ÏO‰Y	ÜÛ˜\ÚÝ	ÏO‰Û˜\	ÙY™™\™[˜ÙIÏO‰XÝX[J[
IÛ˜\ÉÙXÛ\™YÜ™\Ù[ØÛÝ[	×WNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KÛ[™K]š\Ú]ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒN×Ýš\Ú]ÝX›\Ê
NÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕ‹Š‹˜ÛÙH[™WØÛÙK›ÜšYÚ[‹™\Ý[˜][Ûˆ”“ÓH[™WÝš\Ú]Ü™\ÜÈˆ“ÒSˆ[™\ØÓˆšY]‹›[™WÚYÒT‘H‹\Ù\—ÚYOÈÔ‘Tˆ–H‹œÝ\YØ]TÐÈSRUŒ‹Ê[
IVÉÚY	×WJWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Û[™K]š\Ú]ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒN×Ýš\Ú]ÝX›\Ê
NÈ	œ›ÛOIÑÑUÉÙœ›ÛI×OÏÙ]J	ÖK[KLIÊNÈ	ÏIÑÑUÉÝÉ×OÏÙ]J	ÖK[KY	ÊNÈ	ZYJ[
J	ÑÑUÉÝ\Ù\—ÚY	×OÏÌ
NÈ	\O]š[J
Ýš[™ÊJ	ÑÑUÉÝ\I×OÏÉÉÊJNÂˆ	Ú\™OH‘UJ‹œÝ\YØ]
H‘UÑQSˆÈS‘ÈŽÈ	\™ÜÏVÉœ›ÛK	×NÈYŠ	ZY
^ÉÚ\™KHˆS‘‹\Ù\—ÚYOÈŽÉ\™ÜÖ×OIZYßHYŠ	\HOOIÉÊ^ÉÚ\™KHˆS‘‹š\Ú]Ý\OOÈŽÉ\™ÜÖ×OI\NßBˆ	][\ÏQŽŽ˜[
”ÑSPÕ‹Š‹˜ÛÙH[™WØÛÙK›ÜšYÚ[‹™\Ý[˜][Û‹ÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YK‹]H›ÛWÝ]K
‹˜XÝX[Ü™\Ù[ØÛÝ[]‹™XÛ\™YÜ™\Ù[ØÛÝ[
H™\Ù[˜ÙWÙY™™\™[˜ÙH”“ÓH[™WÝš\Ú]Ü™\ÜÈˆ“ÒSˆ[™\ØÓˆšY]‹›[™WÚY“ÒSˆ\Ù\œÈHÓˆKšY]‹\Ù\—ÚYQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYÒT‘H	Ú\™HÔ‘Tˆ–H‹œÝ\YØ]TÐÈ‹	\™ÜÊNÂˆ	Ý[[X\žOQŽŽ˜[
”ÑSPÕ‹\Ù\—ÚYÓÓÐU
K™š\œÝÛ˜[YK	È	ËK›\ÝÛ˜[YJH\Ù\—Û˜[YK‹]H›ÛWÝ]KÓÕS•

ŠHš\Ú]ËÓÕS•
TÕSÕ‹›[™WÚY
Hš\Ú]YÛ[™\ËÕSJ‹˜XÝX[Ü™\Ù[ØÛÝ[
HXÝX[Ü™\Ù[ÕSJP”Ê‹˜XÝX[Ü™\Ù[ØÛÝ[]‹™XÛ\™YÜ™\Ù[ØÛÝ[
JHÝ[ÙY™™\™[˜ÙH”“ÓH[™WÝš\Ú]Ü™\ÜÈˆ“ÒSˆ\Ù\œÈHÓˆKšY]‹\Ù\—ÚYQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYÒT‘H	Ú\™HÔ“ÕT–H‹\Ù\—ÚYK™š\œÝÛ˜[YKK›\ÝÛ˜[YK‹]HÔ‘Tˆ–Hš\Ú]ÈTÐÈ‹	\™ÜÊNÂˆ™]\›ˆÉÚ][\ÉÏO‰][\Ë	ÜÝ[[X\žIÏO‰Ý[[X\žWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹Ú[œÜXÝÜ‹[[ÙKÞÝ\Ù\—ÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÝŒN×Ýš\Ú]ÝX›\Ê
NÈ	[ÙOI–ÉÛ[ÙI×OÏÉØ]]ÉÎÈYŠZ[—Ø\œ˜^J	[ÙKÉØ]]ÉË	Ü™\ÚY[Ú[œÜXÝÜ‰Ë	Ý™ZXÛWÜ]›Û	Ë	Û[ÝÜ—Ü]›Û	×KYJJHŽ™\œ›ÜŠ	öa¶b6.H6a¶)öav.v*¶*6,IËŒŠNÂˆŽŽœ[Š’S”ÑT•S•È[œÜXÝÜ—Û[Ù\Ê\Ù\—ÚY[ÙK\]YØžJHSQTÊËËÊHÓˆTPÐUHÑVHTUH[ÙOUSQTÊ[ÙJK\]YØžOUSQTÊ\]YØžJH‹Ê[
IÉÝ\Ù\—ÚY	×K	[ÙK
[
IVÉÚY	×WJNÈ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜÝX›Ü™[˜]KYZ[K\™]šY]ÜÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒN×Ýš\Ú]ÝX›\Ê
NÈ	ÚYJ[
J	–ÉÜÝXš™XÝÝ\Ù\—ÚY	×OÏÌ
NÈYŠIÚY
HŽ™\œ›ÜŠ	öa¶ã6,vb6ã6,¶ã6,vav+6avb6.vaÈ6)öa¶*¶+¶)ö*6a¶-6+öaÈ6)ö,ö*‰ËŒŠNÂˆ	˜[ÏV×NÈ›Ü™XXÚ
ÉØ][™[˜ÙWÜØÛÜ™IË	ØÚXÚÛ\ÝÜØÛÜ™IË	Û›ÝXÙWÜØÛÜ™IË	ØÛÝ™\˜YÙWÜØÛÜ™IË	Ü]X[]WÜØÛÜ™I×H\È	ÊI˜[ÖÉ×O[X^
Z[ŠŒ
›Ø]
J	–É×OÏÌ
JJNÂˆ	Ý[X\œ˜^WÜÝ[J	˜[ÊNÈŽŽœ[Š’S”ÑT•S•ÈÝX›Ü™[˜]WÙZ[WÜ™]šY]ÜÊ™]šY]Ù\—ÚYÝXš™XÝÝ\Ù\—ÚY™]šY]×Ù]K[™WÚY][™[˜ÙWÜØÛÜ™KÚXÚÛ\ÝÜØÛÜ™K›ÝXÙWÜØÛÜ™KÛÝ™\˜YÙWÜØÛÜ™K]X[]WÜØÛÜ™KÝ[ÜØÛÜ™K›ÝJHSQTÊËËÕT‘UJ
KËËËËËËËËÊHÓˆTPÐUHÑVHTUH][™[˜ÙWÜØÛÜ™OUSQTÊ][™[˜ÙWÜØÛÜ™JKÚXÚÛ\ÝÜØÛÜ™OUSQTÊÚXÚÛ\ÝÜØÛÜ™JK›ÝXÙWÜØÛÜ™OUSQTÊ›ÝXÙWÜØÛÜ™JKÛÝ™\˜YÙWÜØÛÜ™OUSQTÊÛÝ™\˜YÙWÜØÛÜ™JK]X[]WÜØÛÜ™OUSQTÊ]X[]WÜØÛÜ™JKÝ[ÜØÛÜ™OUSQTÊÝ[ÜØÛÜ™JK›ÝOUSQTÊ›ÝJH‹Ê[
IVÉÚY	×K	ÚY	–ÉÛ[™WÚY	×OÏÛ[	˜[ÖÉØ][™[˜ÙWÜØÛÜ™I×K	˜[ÖÉØÚXÚÛ\ÝÜØÛÜ™I×K	˜[ÖÉÛ›ÝXÙWÜØÛÜ™I×K	˜[ÖÉØÛÝ™\˜YÙWÜØÛÜ™I×K	˜[ÖÉÜ]X[]WÜØÛÜ™I×K	Ý[š[J
Ýš[™ÊJ	–ÉÛ›ÝI×OÏÉÉÊJWJNÈ™]\›ˆÉÛÚÉÏOYK	ÝÝ[ÜØÛÜ™IÏO‰Ý[NÂŸJNÂ‚‹ÊˆOOOOOOOOOOOOOOOOHŒNLKÝŒNLŽˆ6avb6*¶b6,H6av(öavb6,vã6*ˆ6b6)ö`¶.vã
6aöax #6«ö)öaH6*6)È6a¶,ö+¶aöe›ÙJHOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
^ÂˆÚÚÛÜ\˜][Û˜[ÜØÚ[XWÜ™\]Z\™J	ÛZ\ÜÚ[Û‰ÊNÂŸB‹ËÈ\Þ[Y[[Û›HZYÜ˜][ÛŽÈ™]™\ˆ[›ÚÙYžHH›Ý]HÜˆÜ›Ûˆ[™\‹‚™[˜Ý[ÛˆÚÚÛZYÜ˜]WÛZ\ÜÚ[ÛŠ
^ÂˆÚÚÛÜ\˜][Û˜[ÛZYÜ˜][Û—Ø]]Üš^™Y

NÂˆÝ]XÈ	Û™OY˜[ÙNÈYŠ	Û™JH™]\›ŽÈ	Û™O]YNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—ÛY]šX×ØØ][ÙÈ
ˆY]šX×ÚÙ^HTÒTŠL
H“Õ•Sˆ]HTÒTŠMJH“Õ•Sˆ[š]TÒTŠÌ
H“Õ•SQUS	Ü\˜Ù[	Ëˆ\XØX›WÜ›Û\ÈÓ‘ÕV•Sˆ\ØÜš\[ÛˆV•Sˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆÛÜÛÜ™\ˆS•“Õ•SQUSˆ’SPT–HÑVH
Y]šX×ÚÙ^JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—Ý[\]\È
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ]HTÒTŠMJH“Õ•Sˆ›ÛWÚÙ^HTÒTŠL
H“Õ•Sˆ\š[ÙTÒTŠŒ
H“Õ•SQUS	ÙZ[IËˆ›Û™WÚYS••Sˆ\×ÙY˜][S–RS•
JH“Õ•SQUSKˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆY™™XÝ]™WÙœ›ÛHUH•SˆY™™XÝ]™WÝÈUH•SˆÜ™X]YØžHS••SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆÑVHYÛZ\ÜÚ[Û—Ý[\]\×Ü›ÛWÜ\š[Ù
›ÛWÚÙ^K\š[Ù\×ØXÝ]™JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—Ý[\]WÝ\™Ù]È
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ[\]WÚY’QÒS•“Õ•SˆY]šX×ÚÙ^HTÒTŠL
H“Õ•Sˆ\™Ù]Ü\˜Ù[PÒSPS
‹ŠH“Õ•SQUSˆÙZYÚPÒSPS
ŠH“Õ•SQUSKˆ\×Ü™\]Z\™YS–RS•
JH“Õ•SQUSKˆZ[š[][WØÛÝ[S••SˆÛÛ™šYÈÓ‘ÕV•SˆS’TUQHÑVH\WÛZ\ÜÚ[Û—Ý[\]WÛY]šXÈ
[\]WÚYY]šX×ÚÙ^JKˆÑVHYÛ]Ý[\]H
[\]WÚY
KÑVHYÛ]ÛY]šXÈ
Y]šX×ÚÙ^JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšY\È
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ\Ù\—ÚYS•“Õ•Sˆ\š[ÙTÒTŠŒ
H“Õ•SQUS	ÙZ[IËˆ]HTÒTŠMJH•Sˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆY™™XÝ]™WÙœ›ÛHUH•SˆY™™XÝ]™WÝÈUH•SˆÜ™X]YØžHS••SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÝ\Ù\—ÛZ\ÜÚ[Û—Ü\š[Ù
\Ù\—ÚY\š[Ù
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšYWÝ\™Ù]È
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆÝ™\œšYWÚY’QÒS•“Õ•SˆY]šX×ÚÙ^HTÒTŠL
H“Õ•Sˆ\™Ù]Ü\˜Ù[PÒSPS
‹ŠH“Õ•SQUSˆÙZYÚPÒSPS
ŠH“Õ•SQUSKˆ\×Ü™\]Z\™YS–RS•
JH“Õ•SQUSKˆZ[š[][WØÛÝ[S••SˆÛÛ™šYÈÓ‘ÕV•SˆS’TUQHÑVH\WÝ\Ù\—ÛÝ™\œšYWÛY]šXÈ
Ý™\œšYWÚYY]šX×ÚÙ^JKˆÑVHYÝ[[ÝÛÝ™\œšYH
Ý™\œšYWÚY
KÑVHYÝ[[ÝÛY]šXÈ
Y]šX×ÚÙ^JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈ
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ\Ù\—ÚYS•“Õ•Sˆ[™WÚYS•“Õ•Sˆ›ÛWÛ[ÙHTÒTŠ
H“Õ•SˆÝ\YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆš[š\ÚYØ]UUSQH•SˆÝ\Û]PÒSPS
LÊH•SÝ\Û™ÈPÒSPS
LÊH•Sˆš[š\ÚÛ]PÒSPS
LÊH•Sš[š\ÚÛ™ÈPÒSPS
LÊH•SˆÝ\ÜÝ×Ù]HÓ‘ÕV•Sˆš[š\ÚÜÝ×Ù]HÓ‘ÕV•Sˆ™\ÜÝ^V•SˆXÝX[Ü™\Ù[ØÛÝ[S••SˆÝ]\ÈTÒTŠÌ
H“Õ•SQUS	Ú[—Ü›ÙÜ™\ÜÉËˆ˜[Y]YS–RS•
JH“Õ•SQUSˆ˜[Y][Û—Ü\˜Ù[PÒSPS
‹ŠH“Õ•SQUSˆ˜[Y][Û—Ù]Z[ÈÓ‘ÕV•SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆÑVHYÛ]œ×Ý\Ù\—ÜÝ\Y
\Ù\—ÚYÝ\YØ]
KˆÑVHYÛ]œ×Û[™WÜÝ\Y
[™WÚYÝ\YØ]
KˆÑVHYÛ]œ×Ý\Ù\—Û[™WÜÝ]\È
\Ù\—ÚY[™WÚYÝ]\ÊBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—ÙZ[WÜ›ÙÜ™\ÜÈ
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ\Ù\—ÚYS•“Õ•Sˆ›ÙÜ™\Ü×Ù]HUH“Õ•Sˆ›ÛWÚÙ^HTÒTŠL
H“Õ•SˆZ\ÜÚ[Û—ÜÛÝ\˜ÙHTÒTŠL
H•SˆZ\ÜÚ[Û—ÚY’QÒS••Sˆ\ÜÚYÛ™YÛ[™\×ØÛÝ[S•“Õ•SQUSˆš\Ú]YÛ[™\×ØÛÝ[S•“Õ•SQUSˆ˜[Y]YÛ[™\×ØÛÝ[S•“Õ•SQUSˆ\™Ù]ÚœÛÛˆÓ‘ÕV•SˆXÝX[ÚœÛÛˆÓ‘ÕV•Sˆ›ÙÜ™\Ü×ÚœÛÛˆÓ‘ÕV•SˆÙZYÚYØXÚY]™[Y[PÒSPS
ËŠH“Õ•SQUSˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÛYÝ\Ù\—Ù]H
\Ù\—ÚY›ÙÜ™\Ü×Ù]JKˆÑVHYÛYÙ]WÜ›ÛH
›ÙÜ™\Ü×Ù]K›ÛWÚÙ^JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—Ý[Y[[™WÙ]™[È
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ\Ù\—ÚYS•“Õ•Sˆ[™WÚYS••Sˆš\Ú]ÜÙ\ÜÚ[Û—ÚY’QÒS••Sˆ]™[Ý\HTÒTŠL
H“Õ•Sˆ\™Ù]Ý\HTÒTŠL
H•Sˆ\™Ù]ÚY’QÒS••Sˆ]HTÒTŠMJH“Õ•Sˆ]Z[ÈÓ‘ÕV•Sˆ]PÒSPS
LÊH•S™ÈPÒSPS
LÊH•SˆØØÝ\œ™YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆÑVHYÛ]WÝ\Ù\—ÛØØÝ\œ™Y
\Ù\—ÚYØØÝ\œ™YØ]
KˆÑVHYÛ]WÛ[™WÛØØÝ\œ™Y
[™WÚYØØÝ\œ™YØ]
KˆÑVHYÛ]WÝš\Ú]
š\Ú]ÜÙ\ÜÚ[Û—ÚY
KˆÑVHYÛ]WÙ]™[Ý\H
]™[Ý\JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—Ù^XÝ][Û—ÜÙ][™ÜÈ
ˆÙ][™×ÚÙ^HTÒTŠL
H“Õ•SˆÙ][™×Ý˜[YHV•Sˆ\]YØžHS••Sˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆ’SPT–HÑVH
Ù][™×ÚÙ^JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂ‚ˆ	ÙYYÏQŽŽœÊ
NÈ	ÙYYËO˜™YÚ[•˜[œØXÝ[ÛŠ
NÂˆžHÂˆËÈ6*6,6,H6ã6ªx #6*6)ö,vaöe6ªv)ö*¶)öa6b6«È6av.vã6)ö,vaö)È
6)ö«ö,H6+¶)öa6ã6*6)ö-6+ÊBˆYˆ
QŽŽ›Û™J”ÑSPÕY]šX×ÚÙ^H”“ÓHZ\ÜÚ[Û—ÛY]šX×ØØ][ÙÈSRUHŠJHÂˆ	Y]šXÜÈHÂˆÉÙš]™\—Ø][™[˜ÙWÜ\˜Ù[	Ë	ö*ö*6*ˆ6+v-¶b6,H6,v)öa¶a¶+ö«ö)öa‰Ë	Ü\˜Ù[	ËLKˆÉÝ™ZXÛWØÚXÚÛ\ÝÜ\˜Ù[	Ë	ö*¶ªvavã6a6¡¶ªx #6a6ã6,ö*ˆ6+¶b6+ö,vb6aö)ÉË	Ü\˜Ù[	ËŒKˆÉÙ^\™YÛ›ÝXÙWÜ\˜Ù[	Ë	ö*¶,6ªv,H6)ö.v*¶*6)ö,v)ö*ˆ6ava¶`¶-¶ã	Ë	Ü\˜Ù[	ËÌKˆÉÜÝXœØÜš\[Û—ÙXÛ›ÝXÙWÜ\˜Ù[	Ë	ö*¶,6ªv,H6*6+öaöã6(¶*6b6a¶av)öa‰Ë	Ü\˜Ù[	ËKˆÉØ\ÜÚYÛ™YÛ[™\×Ýš\Ú]Ü\˜Ù[	Ë	ö*6)ö,¶+öã6+È6+¶-öb6-È6*¶+¶-vã6-x #6ã6)ö`v*¶aÉË	Ü\˜Ù[	ËLKˆÉÜÝX›Ü™[˜]WÜ™]šY]×Ü\˜Ù[	Ë	ö*6,v,v,öã6.vava6ªv,v+È6a¶ã6,vb6aö)öã6,¶ã6,vav+6avb6.vaÉË	Ü\˜Ù[	ËŒKˆÉÜÝ][Û—Ýš\Ú]Ü\˜Ù[	Ë	ö*6)ö,¶+öã6+È6)öã6,ö*¶«ö)öaø #6aö)È6b6o¶)öã6)öa¶aø #6aö)ÉË	Ü\˜Ù[	ËÌKˆÉÙ[™ÜÚYÜ™\Ü	Ë	ö«ö,¶)ö,v-6o¶)öã6)öaˆ6-6ã6`v*‰Ë	Ü\˜Ù[	ËKˆNÂˆ›Ü™XXÚ
	Y]šXÜÈ\È	JHÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—ÛY]šX×ØØ][ÙÊY]šX×ÚÙ^K]K[š]ÛÜÛÜ™\‹\×ØXÝ]™JHSQTÊËËËËJBˆÓˆTPÐUHÑVHTUH]OUSQTÊ]JK[š]USQTÊ[š]
KÛÜÛÜ™\USQTÊÛÜÛÜ™\ŠH‹ÉVÌK	VÌWK	VÌ—K	VÌ×WJNÂˆBˆBˆËÈ6*6,6,H6ã6ªx #6*6)ö,vaöe6)öa6«öb6aö)öã6o¶ã6-8 #6`v,v-ˆ6aö,H6,öav*ˆ
6)ö«ö,H6+¶)öa6ã6*6)ö-6+ÊBˆYˆ
QŽŽ›Û™J”ÑSPÕY”“ÓHZ\ÜÚ[Û—Ý[\]\ÈSRUHŠJHÂˆ	Y˜][ÈHÂˆ	Û[™WÜÝ\\š\ÛÜ‰ÈOˆÉö)öa6«öb6ã6,vb6,¶)öa¶aÈ6a¶)ö.6,H6+¶-ÉËÂˆÉÙš]™\—Ø][™[˜ÙWÜ\˜Ù[	ËKWKÉÝ™ZXÛWØÚXÚÛ\ÝÜ\˜Ù[	ËÌKKWKˆÉÙ^\™YÛ›ÝXÙWÜ\˜Ù[	ËL‹WKÉÜÝXœØÜš\[Û—ÙXÛ›ÝXÙWÜ\˜Ù[	ËL‹WKÉÙ[™ÜÚYÜ™\Ü	ËLKWKˆWKˆ	Û[ÝÜ—Ü]›Û	ÈOˆÉö)öa6«öb6ã6,vb6,¶)öa¶aÈ6«ö-6*ˆ6avb6*¶b6,vã	ËÂˆÉØ\ÜÚYÛ™YÛ[™\×Ýš\Ú]Ü\˜Ù[	ËÌ‹WKÉÙš]™\—Ø][™[˜ÙWÜ\˜Ù[	ËKWKÉÝ™ZXÛWØÚXÚÛ\ÝÜ\˜Ù[	ËKKKWKˆÉÙ^\™YÛ›ÝXÙWÜ\˜Ù[	ËL‹WKÉÜÝXœØÜš\[Û—ÙXÛ›ÝXÙWÜ\˜Ù[	ËL‹WKÉÜÝ][Û—Ýš\Ú]Ü\˜Ù[	ËÌKWKÉÙ[™ÜÚYÜ™\Ü	ËLKWKˆWKˆ	Ý™ZXÛWÜ]›Û	ÈOˆÉö)öa6«öb6ã6,vb6,¶)öa¶aÈ6*6)ö,¶,v,È6«ö-6*ˆ6+¶b6+ö,vb6ã6ã	ËÂˆÉØ\ÜÚYÛ™YÛ[™\×Ýš\Ú]Ü\˜Ù[	ËÌ‹WKÉÙš]™\—Ø][™[˜ÙWÜ\˜Ù[	ËÍKKWKÉÝ™ZXÛWØÚXÚÛ\ÝÜ\˜Ù[	ËKKKWKˆÉÙ^\™YÛ›ÝXÙWÜ\˜Ù[	ËL‹WKÉÜÝXœØÜš\[Û—ÙXÛ›ÝXÙWÜ\˜Ù[	ËL‹WKÉÜÝX›Ü™[˜]WÜ™]šY]×Ü\˜Ù[	ËL‹WKÉÙ[™ÜÚYÜ™\Ü	ËLKWKˆWKˆ	Ü™\ÚY[Ú[œÜXÝÜ‰ÈOˆÉö)öa6«öb6ã6,vb6,¶)öa¶aÈ6*6)ö,¶,v,È6av`¶ã6aIËÂˆÉÙš]™\—Ø][™[˜ÙWÜ\˜Ù[	ËKWKÉÝ™ZXÛWØÚXÚÛ\ÝÜ\˜Ù[	ËÌKKWKÉÙ^\™YÛ›ÝXÙWÜ\˜Ù[	ËL‹WKˆÉÜÝXœØÜš\[Û—ÙXÛ›ÝXÙWÜ\˜Ù[	ËL‹WKÉÜÝX›Ü™[˜]WÜ™]šY]×Ü\˜Ù[	ËL‹WKÉÙ[™ÜÚYÜ™\Ü	ËLKWKˆWKˆ	ØÚYY—Ú[œÜXÝÜ‰ÈOˆÉö)öa6«öb6ã6,vb6,¶)öa¶aÈ6,ö,v*6)ö,¶,v,ÉËÂˆÉØ\ÜÚYÛ™YÛ[™\×Ýš\Ú]Ü\˜Ù[	ËÌKWKÉÜÝX›Ü™[˜]WÜ™]šY]×Ü\˜Ù[	ËŒËWKÉÙ[™ÜÚYÜ™\Ü	ËLKWKˆWKˆNÂˆ›Ü™XXÚ
	Y˜][È\È	›ÛRÙ^HOˆ	
HÂˆ	YHŽŽš[œÙ\
’S”ÑT•S•ÈZ\ÜÚ[Û—Ý[\]\Ê]K›ÛWÚÙ^K\š[Ù\×ÙY˜][\×ØXÝ]™JHSQTÊËË	ÙZ[IËKJH‹ÉÌK	›ÛRÙ^WJNÂˆ›Ü™XXÚ
	ÌWH\È	
HÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—Ý[\]WÝ\™Ù]Ê[\]WÚYY]šX×ÚÙ^K\™Ù]Ü\˜Ù[ÙZYÚ\×Ü™\]Z\™Y
HSQTÊËËËËÊH‹ˆÉY	ÌK	ÌWK	Ì—K	Ì×WJNÂˆBˆBˆBˆËÈ6*6,6,H6ã6ªx #6*6)ö,vaöe6*¶a¶.6ã6av)ö*ˆ6)ö+6,v)öã6av(öavb6,vã6*‚ˆYˆ
QŽŽ›Û™J”ÑSPÕÙ][™×ÚÙ^H”“ÓHZ\ÜÚ[Û—Ù^XÝ][Û—ÜÙ][™ÜÈSRUHŠJHÂˆ	YœÈHÉÝš\Ú]ÛZ[—Ù\˜][Û—ÛZ[]\ÉÏO‰ÌL	Ë	Ýš\Ú]ÛZ[—ØÚXÚÙYÜ\˜Ù[	ÏO‰ÍIË	Ýš\Ú]Ü™\]Z\™WÜÝ\ÜÝÉÏO‰Ù˜[ÙIËˆ	Ýš\Ú]Ü™\]Z\™WÙš[š\ÚÜÝÉÏO‰ÝYIË	Ýš\Ú]Ü™\]Z\™WÙ[™Ü™\Ü	ÏO‰ÝYIË	Ýš\Ú]ÙÙ[×Ù^˜WÜ˜Y]\×ÛIÏO‰ÍÍIËˆ	Ýš\Ú]ÜÝ×ÝÚY	ÏO‰ÌLŽ	Ë	Ýš\Ú]ÜÝ×Ü]X[]IÏO‰ÍÌ	×NÂˆ›Ü™XXÚ
	YœÈ\È	ÏO‰ŠHŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—Ù^XÝ][Û—ÜÙ][™ÜÊÙ][™×ÚÙ^KÙ][™×Ý˜[YJHSQTÊËÊHÓˆTPÐUHÑVHTUHÙ][™×ÚÙ^O\Ù][™×ÚÙ^H‹ÉË	—JNÂˆBˆ	ÙYYËO˜ÛÛ[Z]

NÂˆHØ]Ú
›ÝØX›H	JHÈYŠ	ÙYYËOš[•˜[œØXÝ[ÛŠ
JIÙYYËOœ›Û˜XÚÊ
NÈ›ÝÈ	NÈBŸB‚™[˜Ý[ÛˆÝŒNLWÜÙ][™Ê	Ù^K	˜[˜XÚÊ^Âˆ	ˆHŽŽ›Û™J”ÑSPÕÙ][™×Ý˜[YH”“ÓHZ\ÜÚ[Û—Ù^XÝ][Û—ÜÙ][™ÜÈÒT‘HÙ][™×ÚÙ^OOÈ‹ÉÙ^WJNÂˆ™]\›ˆ	ˆÈ	–ÉÜÙ][™×Ý˜[YI×Hˆ	˜[˜XÚÎÂŸB‚™[˜Ý[ÛˆÝŒŒM×ØÛÛÙ^\ÝÊ	X›K	ÛÛ[[Š^ÂˆžHÈ™]\›ˆ
›ÛÛ
QŽŽ›Û™J”ÑSPÕÓÓSS—ÓSQH”“ÓH[™›Ü›X][Û—ÜØÚ[XKÓÓSS”ÈÒT‘HP“WÔÐÒSPOQUPTÑJ
HS‘P“WÓSQOOÈS‘ÓÓSS—ÓSQOOÈ‹ÉX›K	ÛÛ[[—JNÈBˆØ]Ú
›ÝØX›H	JHÈ™]\›ˆ˜[ÙNÈBŸB™[˜Ý[ÛˆÝŒŒM×Ýš\Ú]ÜØÚ[XJ
^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆÚÚÛÜ\˜][Û˜[ÜØÚ[XWÜ™\]Z\™J	Ýš\Ú]	ÊNÂŸB‹ËÈ\Þ[Y[[Û›HZYÜ˜][ÛŽÈ™]™\ˆ[›ÚÙYžHH›Ý]HÜˆÜ›Ûˆ[™\‹‚™[˜Ý[ÛˆÚÚÛZYÜ˜]WÝš\Ú]

^ÂˆÚÚÛÜ\˜][Û˜[ÛZYÜ˜][Û—Ø]]Üš^™Y

NÂˆËÈ˜\ÙHZ\ÜÚ[ÛˆZYÜ˜][Ûˆ\È\™›Ü›YYš\œÝžHH\Þ[Y[[›™\‹‚ˆ	YÏVÂˆ	ÜÝ\ÜÝ×Ü]	ÏOˆ•TÒTŠL
H•S‹	Ùš[š\ÚÜÝ×Ü]	ÏOˆ•TÒTŠL
H•S‹ˆ	ÜÝ\ØXØÝ\˜XÞIÏOˆ‘PÒSPS
ŠH•S‹	Ùš[š\ÚØXØÝ\˜XÞIÏOˆ‘PÒSPS
ŠH•S‹ˆ	ÜÝ\Ü›ÝšY\‰ÏOˆ•TÒTŠÌ
H•S‹	Ùš[š\ÚÜ›ÝšY\‰ÏOˆ•TÒTŠÌ
H•S‹ˆ	ØÚXÚÙYØÛÝ[	ÏOˆ’S•“Õ•SQUS‹	Ø][™[˜ÙWØÛÝ[	ÏOˆ’S•“Õ•SQUS‹ˆ	Û›ÝXÙWØÛÝ[	ÏOˆ’S•“Õ•SQUS‹	ØÛÝ™\˜YÙWÜ\˜Ù[	ÏOˆ‘PÒSPS
‹ŠH“Õ•SQUS‚ˆNÂˆ›Ü™XXÚ
	YÈ\È	ÏO‰YŠ^ÈYŠQŽŽ›Û™J”ÑSPÕÓÓSS—ÓSQH”“ÓH[™›Ü›X][Û—ÜØÚ[XKÓÓSS”ÈÒT‘HP“WÔÐÒSPOQUPTÑJ
HS‘P“WÓSQOIÛZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÉÈS‘ÓÓSS—ÓSQOOÈ‹É×JJHŽŽœ[ŠSTˆP“HZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈQÓÓSSˆ	Ø	YˆŠNÈBˆYŠQŽŽ›Û™J”ÑSPÕS‘VÓSQH”“ÓH[™›Ü›X][Û—ÜØÚ[XK”ÕUTÕPÔÈÒT‘HP“WÔÐÒSPOQUPTÑJ
HS‘P“WÓSQOIÛZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÉÈS‘S‘VÓSQOIÚYÛ]œ×Ù^WÜÝ]\ÉÈŠJ^ÂˆŽŽœ[ŠSTˆP“HZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈQS‘VYÛ]œ×Ù^WÜÝ]\Ê\Ù\—ÚY[™WÚYÝ\YØ]Ý]\ÊHŠNÂˆBŸB™[˜Ý[ÛˆÝŒŒM×ÜØ]™WÝš\Ú]ÜÝÊ	]K	›Û\IÛZ\ÜÚ[Û—Ýš\Ú]ÉÊ^ÂˆYŠI]JH™]\›ˆ[ÂˆYŠÝœÜÊ
Ýš[™ÊI]K	Ù]Nš[XYÙIÊHOOL
HŽ™\œ›ÜŠ	ö`v,vav*ˆ6*¶-vb6ã6,H6*6)ö,¶+öã6+È6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆ	Ï[X^

[
WÝŒNLWÜÙ][™Ê	Ýš\Ú]ÜÝ×ÝÚY	ËLŽ
JNÂˆ	O[X^
ÍKZ[ŠL
[
WÝŒNLWÜÙ][™Ê	Ýš\Ú]ÜÝ×Ü]X[]IËÌ
JJNÂˆ™]\›ˆYYXNŽœØ]™P˜\ÙM
	]K	›Û\‹	Ë	JNÂŸB™[˜Ý[ÛˆÝŒŒM×Û[™WØÚXÚÙYØÛÝ[
	[™RY	\Ù\’Y	œ›ÛO[[	Ï[[
^Âˆ	Ú\™OH˜ÜË\Ù\—ÚYOÈS‘
‹›[™WÚYOÈÔˆVTÕÊÑSPÕH”“ÓH][™[˜Ù\ÈHÒT‘HK™š]™\—ÚYXÜË™š]™\—ÚYS‘K›[™WÚYOÈS‘UJK˜Ü™X]YØ]
OQUJÜË˜Ü™X]YØ]
JJHŽÂˆ	\™ÜÏVÊ[
I\Ù\’Y
[
I[™RY
[
I[™RYNÂˆYŠ	œ›ÛJ^È	Ú\™KHˆS‘ÜË˜Ü™X]YØ]OÈŽÈ	\™ÜÖ×OIœ›ÛNÈBˆYŠ	Ê^È	Ú\™KHˆS‘ÜË˜Ü™X]YØ]OÈŽÈ	\™ÜÖ×OIÎÈBˆ™]\›ˆ
[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕÓÐSTÐÑJÜË™ZXÛWÚYÜË™š]™\—ÚY
JHˆ”“ÓHÚXÚÛ\ÝÜÝX›Z\ÜÚ[ÛœÈÜÈQ•“ÒSˆ™ZXÛ\ÈˆÓˆ‹šYXÜË™ZXÛWÚYÒT‘H	Ú\™H‹	\™ÜÊVÉÛ‰×OÏÌ
NÂŸB™[˜Ý[ÛˆÝŒŒM×Û[™WÝ\Ù\—ØÛÝ[Ê	[™RY	\Ù\’Y	œ›ÛO[[	Ï[[
^Âˆ	]ÏH\Ù\—ÚYOÈS‘[™WÚYOÈŽÈ	XOVÊ[
I\Ù\’Y
[
I[™RYNÂˆ	ÏH›‹\Ù\—ÚYOÈS‘VTÕÊÑSPÕH”“ÓH][™[˜Ù\ÈHÒT‘HK™š]™\—ÚY[‹™š]™\—ÚYS‘K›[™WÚYOÈS‘UJK˜Ü™X]YØ]
OQUJ‹˜Ü™X]YØ]
JHŽÈ	˜OVÊ[
I\Ù\’Y
[
I[™RYNÂˆYŠ	œ›ÛJ^É]ËHˆS‘Ü™X]YØ]OÈŽÉXV×OIœ›ÛNÉËHˆS‘‹˜Ü™X]YØ]OÈŽÉ˜V×OIœ›ÛNßBˆYŠ	Ê^É]ËHˆS‘Ü™X]YØ]OÈŽÉXV×OIÎÉËHˆS‘‹˜Ü™X]YØ]OÈŽÉ˜V×OIÎßBˆ™]\›ˆÂˆ	Ø][™[˜ÙWØÛÝ[	ÏOŠ[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕš]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈÒT‘H	]È‹	XJVÉÛ‰×OÏÌ
Kˆ	Û›ÝXÙWØÛÝ[	ÏOŠ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH›ÝXÙ\ÈˆÒT‘H	È‹	˜JVÉÛ‰×OÏÌ
KˆNÂŸB‚‹ËÈ6,öav*ˆ6av)6*ö,H6ªv)ö,v*6,H6*6,v)öã6avb6*¶b6,H6av(öavb6,vã6*Žˆ6)ö,ˆ6aöav)öaˆ6*¶-6+¶ã6-HŒNÈ6)ö,ö*¶`v)ö+öaÈ6avã8 #6ªva¶+È6*¶)È6*6)È6*6`¶ã6aöe6,ö)öav)öa¶aÈ6aöax #6,v)ö,ö*¶)È6*6av)öa¶+Â™[˜Ý[ÛˆÝŒNLWÜ›ÛWÚÙ^J	\Ù\’Y
^È™]\›ˆÝŒN×Ü›ÛWÛ[ÙJ	\Ù\’Y
NÈB‚™[˜Ý[ÛˆÝŒNLWÙY™™XÝ]™WÛZ\ÜÚ[ÛŠ	K	\š[ÙIÙZ[IÊ^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	ZYJ[
IVÉÚY	×NÂˆ	ÝˆHŽŽ›Û™J”ÑSPÕ
ˆ”“ÓH\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšY\ÈÒT‘H\Ù\—ÚYOÈS‘\š[ÙOÈS‘\×ØXÝ]™OLBˆS‘
Y™™XÝ]™WÙœ›ÛHTÈ•SÔˆY™™XÝ]™WÙœ›ÛOPÕT‘UJ
JHS‘
Y™™XÝ]™WÝÈTÈ•SÔˆY™™XÝ]™WÝÏPÕT‘UJ
JBˆÔ‘Tˆ–H\]YØ]TÐÈSRUH‹ÉZY	\š[ÙJNÂˆ	šÈHÝŒNLWÜ›ÛWÚÙ^J	ZY
NÂˆYˆ
	ÝŠHÂˆ	\™Ù]ÈHŽŽ˜[
”ÑSPÕŠ‹Ë]KË[š]Ë™\ØÜš\[Ûˆ”“ÓH\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšYWÝ\™Ù]Èˆ“ÒSˆZ\ÜÚ[Û—ÛY]šX×ØØ][ÙÈÈÓˆË›Y]šX×ÚÙ^O]›Y]šX×ÚÙ^HÒT‘HÝ™\œšYWÚYOÈÔ‘Tˆ–HËœÛÜÛÜ™\ˆ‹ÉÝ–ÉÚY	×WJNÂˆ™]\›ˆÉÜÛÝ\˜ÙIÏO‰Ý\Ù\—ÛÝ™\œšYIË	Ü›ÛWÚÙ^IÏO‰šË	ÛZ\ÜÚ[Û‰ÏO‰Ý‹	Ý\™Ù]ÉÏO‰\™Ù]×NÂˆBˆ	›Û™RYH	VÉÞ›Û™WÚY	×HÏÈ[Âˆ	HŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHZ\ÜÚ[Û—Ý[\]\ÈÒT‘H›ÛWÚÙ^OOÈS‘\š[ÙOÈS‘\×ØXÝ]™OLBˆS‘
Y™™XÝ]™WÙœ›ÛHTÈ•SÔˆY™™XÝ]™WÙœ›ÛOPÕT‘UJ
JHS‘
Y™™XÝ]™WÝÈTÈ•SÔˆY™™XÝ]™WÝÏPÕT‘UJ
JBˆÔ‘Tˆ–H
›Û™WÚYTÈ“Õ•SS‘›Û™WÚYOÊHTÐË\×ÙY˜][TÐË\]YØ]TÐÈSRUH‹ÉšË	\š[Ù	›Û™RYJNÂˆYˆ
I
H™]\›ˆÉÜÛÝ\˜ÙIÏO‰Û›Û™IË	Ü›ÛWÚÙ^IÏO‰šË	ÛZ\ÜÚ[Û‰ÏO›[	Ý\™Ù]ÉÏO–×WNÂˆ	\™Ù]ÈHŽŽ˜[
”ÑSPÕŠ‹Ë]KË[š]Ë™\ØÜš\[Ûˆ”“ÓHZ\ÜÚ[Û—Ý[\]WÝ\™Ù]Èˆ“ÒSˆZ\ÜÚ[Û—ÛY]šX×ØØ][ÙÈÈÓˆË›Y]šX×ÚÙ^O]›Y]šX×ÚÙ^HÒT‘H[\]WÚYOÈÔ‘Tˆ–HËœÛÜÛÜ™\ˆ‹ÉÉÚY	×WJNÂˆ™]\›ˆÉÜÛÝ\˜ÙIÏO‰Ü›ÛWÝ[\]IË	Ü›ÛWÚÙ^IÏO‰šË	ÛZ\ÜÚ[Û‰ÏO‰	Ý\™Ù]ÉÏO‰\™Ù]×NÂŸB‚™[˜Ý[ÛˆÝŒNLWÜÝX›Ü™[˜]WÚYÊ	ZY
^ÂˆËÈ6o¶ã6av)öã6-6*¶ªv,v)ö,v-6b6a¶+öaÈ
‘”ÊH6+ö,H6*6aø #6+6)öãÒU‘PÕT”ÒU‘H8 %6¡¶b6aˆ6*6,öã6)ö,vã6)ö,ˆ6aö)ö,ö*¸ #6aö)öã6)ö-6*¶,v)öªvãˆËÈ6a¶,ö+¶aöe6`¶+öã6avã8 #6*¶,H^TÔSÓX\šXQˆ6+ö)ö,va¶+È6ªvaÈ6)ö,ˆÕvaö)öã6*6)ö,¶«ö-6*¶ã6o¶-6*¶ã6*6)öa¶ã6a¶avã8 #6ªva¶a¶+È6b6*6)ö.v*È6+¶-ö)öã6ívì6ìˆËÈ6+ö,H6aöavaöe[™Ú[6aö)öã6avb6*¶b6,H6av(öavb6,vã6*ˆ6avã8 #6-6+È
6¡¶b6aˆ6)öã6aˆ6*¶)ö*6.H6*6,v)öã6aö,H6ªv)ö,v*6,H6-v+ö)È6,¶+öaÈ6avã8 #6-6b6+ÊK‚ˆ	[V×NÈ	œ›ÛY\VÊ[
IZYNÈ	ÝX\™LÂˆÚ[H
	œ›ÛY\ˆ	‰ˆ	ÝX\™L
HÂˆ	ÝX\™
ÊÎÂˆ	OZ[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	œ›ÛY\ŠK	ÏÉÊJNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕY”“ÓH\Ù\œÈÒT‘HX[˜YÙ\—ÚYSˆ
	JH‹	œ›ÛY\ŠNÂˆ	™^V×NÂˆ›Ü™XXÚ
	›ÝÜÈ\È	ŠHÈ	YJ[
I–ÉÚY	×NÈYŠZ[—Ø\œ˜^J	Y	[YJJHÈ	[×OIYÈ	™^×OIYÈHBˆ	œ›ÛY\I™^ÂˆBˆ™]\›ˆ	[ÂŸB™[˜Ý[ÛˆÝŒNLWÜÝX›Ü™[˜]WØÛÝ[
	ZY
^È™]\›ˆÛÝ[
ÝŒNLWÜÝX›Ü™[˜]WÚYÊ	ZY
JNÈB‚‹ËÈ™]ÚÛ›HHÛÝ[\œÈÛÛœÝ[YYžHZ\ÜÚ[Ûˆ›ÙÜ™\ÜËÛ˜ÙH›Üˆ[\ÜÚYÛ™Y[™\Ë‚‹ËÈH[š\Ú]Û˜\ÚÝ[ÛÈØYÈ›ÝXÙ\ËÝ\\š\ÛÜœÈ[™[™HY]Y]H]‹ËÈ\ÈØ[Ý[][ÛˆÙ\È›Ý\ÙNÈØ[[™È]\ˆ[™HXYH\™ÙH\ÜÚYÛ›Y[ÈÛÝË‚™[˜Ý[ÛˆÝŒNLWÛZ\ÜÚ[Û—Û[™WØÛÝ[\œÊ\œ˜^H	[™RYÊ^Âˆ	YÏX\œ˜^WÝ˜[Y\Ê\œ˜^WÝ[š\]YJ\œ˜^WÛX\
	Ú[˜[	Ë	[™RYÊJJNÂˆYŠIYÊ\™]\›ˆ×NÂˆ	OZ[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	YÊK	ÏÉÊJNÂˆ	Ý]V×NÂˆ›Ü™XXÚ
	YÈ\È	Y
IÝ]ÉYOVÉØÝ\œ™[Ü™\Ù[ØÛÝ[	ÏOŒ	ÝÝ[Û[™WÝ™ZXÛ\ÉÏOŒ	Ù^\™YÜ™\Ù[ØÛÝ[	ÏOŒ	ÙXØÛÝ[	ÏOŒNÂˆ	]Y\šY\ÏVÂˆ	ÝÝ[Û[™WÝ™ZXÛ\ÉÏOˆ”ÑSPÕ[™WÚYÓÕS•

ŠHˆ”“ÓH™ZXÛ\ÈÒT‘H[™WÚYSˆ
	JHÔ“ÕT–H[™WÚY‹ˆ	ØÝ\œ™[Ü™\Ù[ØÛÝ[	ÏOˆ”ÑSPÕK›[™WÚYÓÕS•
TÕSÕK™š]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈHÒT‘HK›[™WÚYSˆ
	JHS‘K˜Ü™X]YØ]PÕT‘UJ
HS‘K˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJHÔ“ÕT–HK›[™WÚY‹ˆ	Ù^\™YÜ™\Ù[ØÛÝ[	ÏOˆ”ÑSPÕK›[™WÚYÓÕS•
TÕSÕK™š]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈH“ÒSˆš]™\œÈÓˆšYXK™š]™\—ÚYQ•“ÒSˆ™ZXÛWÙš]™\œÈ™Óˆ™™š]™\—ÚYYšYQ•“ÒSˆ™ZXÛ\ÈˆÓˆ‹šY]™™ZXÛWÚYˆÒT‘HK›[™WÚYSˆ
	JHS‘K˜Ü™X]YØ]PÕT‘UJ
HS‘K˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJHS‘
ÓÐSTÐÑJ^WÛX×ÜÝ]\Ë	ÉÊHRÑH	Évava¶`¶-‰IÈÔˆÓÐSTÐÑJ›ÜÛX×ÜÝ]\Ë	ÉÊHRÑH	Évava¶`¶-‰IÈÔˆÓÐSTÐÑJ‹XÚÚ[œÜXÝ[Û—Ù^\™K	ÉÊO‰ÉÈS‘‹XÚÚ[œÜXÝ[Û—Ù^\™OUWÑ“Ô“PU
ÕT‘UJ
K	ÉVKÉ[KÉY	ÊHÔˆÓÐSTÐÑJ‹š[œÝ\˜[˜ÙWÙ^\™K	ÉÊO‰ÉÈS‘‹š[œÝ\˜[˜ÙWÙ^\™OUWÑ“Ô“PU
ÕT‘UJ
K	ÉVKÉ[KÉY	ÊJHÔ“ÕT–HK›[™WÚY‹ˆ	ÙXØÛÝ[	ÏOˆ”ÑSPÕK›[™WÚYÓÕS•
TÕSÕK™š]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈH“ÒSˆš]™\œÈÓˆšYXK™š]™\—ÚYÒT‘HK›[™WÚYSˆ
	JHS‘K˜Ü™X]YØ]PÕT‘UJ
HS‘K˜Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJBˆS‘
VTÕÊÑSPÕH”“ÓHš[ÈˆÒT‘H‹™š]™\—ÚYYšYS‘
‹œÝ]\ÈTÈ•SÔˆ‹œÝ]\È“ÕRÑH	Évo¶,v+ö)ö+¶*‰IÊJHÔˆVTÕÊÑSPÕH”“ÓHš[ÈˆÒT‘H‹›˜][Û˜[ÚYY›˜][Û˜[ÚYS‘
‹œÝ]\ÈTÈ•SÔˆ‹œÝ]\È“ÕRÑH	Évo¶,v+ö)ö+¶*‰IÊJJHÔ“ÕT–HK›[™WÚY‚ˆNÂˆ›Ü™XXÚ
	]Y\šY\È\È	Ù^OO‰Ü[
^Âˆ›Ü™XXÚ
ŽŽ˜[
	Ü[	YÊH\È	›ÝÊ^Âˆ	YJ[
I›ÝÖÉÛ[™WÚY	×NÂˆYŠ\ÜÙ]
	Ý]ÉYJJIÝ]ÉYVÉÙ^WOJ[
I›ÝÖÉÛ‰×NÂˆBˆBˆ™]\›ˆ	Ý]ÂŸB™[˜Ý[ÛˆÝŒNLWØXÝX[ÛY]šXÜÊ	J^Âˆ	ZYJ[
IVÉÚY	×NÂˆ	[™RYÈH\œ˜^WÛX\
	Ú[˜[	Ë\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ[™WÚY”“ÓH\Ù\—Û[™\ÈÒT‘H\Ù\—ÚYOÈ‹ÉZYJK	Û[™WÚY	ÊJNÂˆ	[™PÛÝ[\œÏWÝŒNLWÛZ\ÜÚ[Û—Û[™WØÛÝ[\œÊ	[™RYÊNÂˆ	™\Ù[Ý[LÈ	Ý[™ZXÛ\ÏLÈ	^\™YÝ[LÈ	XÝ[LÂˆ›Ü™XXÚ
	[™RYÈ\È	Y
HÂˆ	Û˜\H	[™PÛÝ[\œÖÉYNÂˆ	™\Ù[Ý[
ÏH
[
IÛ˜\ÉØÝ\œ™[Ü™\Ù[ØÛÝ[	×NÂˆ	Ý[™ZXÛ\È
ÏH
[
IÛ˜\ÉÝÝ[Û[™WÝ™ZXÛ\É×NÂˆ	^\™YÝ[
ÏH
[
IÛ˜\ÉÙ^\™YÜ™\Ù[ØÛÝ[	×NÂˆ	XÝ[
ÏH
[
IÛ˜\ÉÙXØÛÝ[	×NÂˆBˆ	]H
[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕš]™\—ÚY
Hˆ”“ÓH][™[˜Ù\ÈÒT‘H\Ù\—ÚYOÈS‘Ü™X]YØ]PÕT‘UJ
HS‘Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJH‹ÉZYJVÉÛ‰×HÏÈ
NÂˆ	ÚXÚÜÈH
[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕÓÐSTÐÑJ™ZXÛWÚYš]™\—ÚY
JHˆ”“ÓHÚXÚÛ\ÝÜÝX›Z\ÜÚ[ÛœÈÒT‘H\Ù\—ÚYOÈS‘Ü™X]YØ]PÕT‘UJ
HS‘Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJH‹ÉZYJVÉÛ‰×HÏÈ
NÂˆ	›ÝXÙPÛÝ[ÏQŽŽ›Û™J”ÑSPÕÓÕS•

ŠH‹ˆÓÕS•
ÐTÑHÒSˆ›ÙHRÑH	Évava¶`¶-‰IÈÔˆ›ÙHRÑH	Év)ö.v*¶*6)ö,IIÈSˆHS‘
H^\™YˆÓÕS•
ÐTÑHÒSˆ›ÙHRÑH	Év(¶*6b6a¶av)öa‰IÈÔˆ›ÙHRÑH	Év*6+öaöªv)ö,IIÈSˆHS‘
HXˆ”“ÓH›ÝXÙ\ÈÒT‘H\Ù\—ÚYOÈS‘Ü™X]YØ]PÕT‘UJ
HS‘Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJH‹ÉZYJNÂˆ	›ÝXÙ\ÏJ[
I›ÝXÙPÛÝ[ÖÉÛ‰×NÉ^\™Y›ÝXÙ\ÏJ[
I›ÝXÙPÛÝ[ÖÉÙ^\™Y	×NÉX›ÝXÙ\ÏJ[
I›ÝXÙPÛÝ[ÖÉÙX	×NÂˆ	š\Ú]ÛÝ[ÏQŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕÐTÑHÒSˆÝ]\ÏIÜÝX›Z]Y	ÈSˆ[™WÚYS‘
HÝX›Z]YˆÓÕS•
TÕSÕÐTÑHÒSˆ˜[Y]YLHSˆ[™WÚYS‘
H˜[Y]Yˆ”“ÓHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈÒT‘H\Ù\—ÚYOÈS‘Ý\YØ]PÕT‘UJ
HS‘Ý\YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJH‹ÉZYJNÂˆ	š\Ú]ÏJ[
Iš\Ú]ÛÝ[ÖÉÜÝX›Z]Y	×NÉ˜[Yš\Ú]ÏJ[
Iš\Ú]ÛÝ[ÖÉÝ˜[Y]Y	×NÂˆ	™]šY]ÜÈH
[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕÝXš™XÝÝ\Ù\—ÚY
Hˆ”“ÓHÝX›Ü™[˜]WÙZ[WÜ™]šY]ÜÈÒT‘H™]šY]Ù\—ÚYOÈS‘™]šY]×Ù]OPÕT‘UJ
H‹ÉZYJVÉÛ‰×HÏÈ
NÂˆ	™\ÜÈH
[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH™\ÜÈÒT‘HÙ[™\—ÚYOÈS‘Ü™X]YØ]PÕT‘UJ
HS‘Ü™X]YØ]UWÐQ
ÕT‘UJ
KS•T•SHVJHS‘
ÝXš™XÝRÑH	Évo¶)öã6)öaˆ6-6ã6`v*‰IÈÔˆ›ÙHRÑH	Évo¶)öã6)öaˆ6-6ã6`v*‰IÊH‹ÉZYJVÉÛ‰×HÏÈ
NÂˆ	ÝXœÈHÝŒNLWÜÝX›Ü™[˜]WØÛÝ[
	ZY
NÂˆ	[›ÛZ[˜]ÜœÈHÂˆ	Ùš]™\—Ø][™[˜ÙWÜ\˜Ù[	ÏO‰™\Ù[Ý[Îˆ	Ý[™ZXÛ\Ëˆ	Ý™ZXÛWØÚXÚÛ\ÝÜ\˜Ù[	ÏO‰™\Ù[Ý[Îˆ	Ý[™ZXÛ\Ëˆ	Ù^\™YÛ›ÝXÙWÜ\˜Ù[	ÏO‰^\™YÝ[ˆ	ÜÝXœØÜš\[Û—ÙXÛ›ÝXÙWÜ\˜Ù[	ÏO‰XÝ[ˆ	Ø\ÜÚYÛ™YÛ[™\×Ýš\Ú]Ü\˜Ù[	ÏO˜ÛÝ[
	[™RYÊKˆ	ÜÝX›Ü™[˜]WÜ™]šY]×Ü\˜Ù[	ÏO‰ÝXœËˆ	ÜÝ][Û—Ýš\Ú]Ü\˜Ù[	ÏO˜ÛÝ[
	[™RYÊKˆ	Ù[™ÜÚYÜ™\Ü	ÏOŒKˆNÂˆ	ÛÝ[ÈHÂˆ	Ùš]™\—Ø][™[˜ÙWÜ\˜Ù[	ÏO‰]ˆ	Ý™ZXÛWØÚXÚÛ\ÝÜ\˜Ù[	ÏO‰ÚXÚÜËˆ	Ù^\™YÛ›ÝXÙWÜ\˜Ù[	ÏO‰^\™Y›ÝXÙ\Ëˆ	ÜÝXœØÜš\[Û—ÙXÛ›ÝXÙWÜ\˜Ù[	ÏO‰X›ÝXÙ\Ëˆ	Ø\ÜÚYÛ™YÛ[™\×Ýš\Ú]Ü\˜Ù[	ÏO‰˜[Yš\Ú]Ëˆ	ÜÝX›Ü™[˜]WÜ™]šY]×Ü\˜Ù[	ÏO‰™]šY]ÜËˆ	ÜÝ][Û—Ýš\Ú]Ü\˜Ù[	ÏO‰š\Ú]Ëˆ	Ù[™ÜÚYÜ™\Ü	ÏO‰™\ÜÏŒÌNŒˆNÂˆ™]\›ˆÉÛ[™\ÉÏO‰[™RYË	ØÛÝ[ÉÏO‰ÛÝ[Ë	Ù[›ÛZ[˜]ÜœÉÏO‰[›ÛZ[˜]ÜœËˆ	Ü˜]ÉÏO–ÉÜ™\Ù[ÝÝ[	ÏO‰™\Ù[Ý[	ÝÝ[Ý™ZXÛ\ÉÏO‰Ý[™ZXÛ\Ë	Û›ÝXÙ\ÉÏO‰›ÝXÙ\Ë	Ýš\Ú]YÛ[™\ÉÏO‰š\Ú]Ë	Ý˜[Y]YÛ[™\ÉÏO‰˜[Yš\Ú]Ë	ÜÝX›Ü™[˜]\ÉÏO‰ÝXœ×WNÂŸB‚™[˜Ý[ÛˆÝŒNLWÜÝ
	‹	
^È	J›Ø]
IÈ™]\›ˆ	ŒÈZ[ŠL›Ý[™


›Ø]
I‹É
JŒL
KÌL
HˆŒÈB‹ËÈ6a¶,vav)öa8 #6,ö)ö,¶ã6o¶)ö,v)öav*¶,vaö)öã6*¶)ö,vã6+¶d6+ö,vã6)ö`v*¶ã6)ö,ˆ6o¶a¶aˆ6¡¶b6aˆ6*6.v-¶ã6)ö,ˆ6)öa¶*¶+¶)ö*6«ö,vaö)öã6*¶)ö,vã6+ˆ6+¶,vb6+6ã6-6av,öã6*6)È6)ö,öa6-‹ËÈ6avã8 #6+öaöa¶+È
6av*öa0ªöìví6ì6íKöì6íKöìvì0®ÊH6b6a6ã6ªvb6)¶,vã8 #6aö)öãÔS6)öã6aˆ6av)ö¦6b6a6*6aÈ6`v,vav*ˆ6avã6a6)ö+öã0ªÖVVVKSSKQ0®È6a¶ã6)ö,ˆ6+ö)ö,va¶+ö#‹ËÈ6)öã6aˆ6*¶)ö*6.H
6+ö`¶ã6`¶)öbÈ6aöax #6)öa6«öb6*6)È6a¶,vav)öa8 #6,ö)ö,¶aö)öã6av-6)ö*6aÈ6ªvaÈ6)ö,ˆ6`¶*6a6+ö,H6*6+¶-8 #6aö)öã6+öã6«ö,H6)öã6aˆ6`v)öã6a6)ö,ö*¶`v)ö+öaÂ‹ËÈ6avã8 #6-6+öa¶+ÊH6aö,H6+öb6`v,vav*ˆ6,v)È6avã8 #6o¶,6ã6,v+È6b6aöavã6-6aÈ6avã6a6)ö+öã6*6,vavã8 #6«ö,v+ö)öa¶+Ë‚™[˜Ý[ÛˆÝŒNLWÛ›Ü›WÙ]J	‹	˜[˜XÚÏ[[
^Âˆ	ˆHš[J
Ýš[™ÊIŠNÂˆYˆ
	ˆOOH	ÉÊH™]\›ˆ	˜[˜XÚÎÂˆ	ˆHÝ—Ü™\XÙJ	ËÉË	ËIË	ŠNÂˆYˆ
™Y×ÛX]Ú
	Ë×ŠÍJKJÌKŸJKJÌKŸJIÉË	‹	JH	‰ˆ
[
IVÌWHMÌ
HÂˆÉÞK	ÛK	ÙHH˜[[WÝ×ÙÜ™YÛÜšX[Š
[
IVÌWK
[
IVÌ—K
[
IVÌ×JNÂˆ™]\›ˆÜš[Š	ÉLIL™IL™	Ë	ÞK	ÛK	Ù
NÂˆBˆ	ÈHÝÝ[YJ	ŠNÂˆ™]\›ˆ	ÈÈ]J	ÖK[KY	Ë	ÊHˆ	˜[˜XÚÎÂŸB‚™[˜Ý[ÛˆÝŒNLWÛZ\ÜÚ[Û—Ü›ÙÜ™\ÜÊ	J^Âˆ	Y™ˆHÝŒNLWÙY™™XÝ]™WÛZ\ÜÚ[ÛŠ	K	ÙZ[IÊNÂˆ	XÝHÝŒNLWØXÝX[ÛY]šXÜÊ	JNÂˆ	ÙZYÚÝ[OLŒÈ	ØÛÜ™TÝ[OLŒÈ	\™Ù]ÏV×NÂˆ›Ü™XXÚ

	Y™–ÉÝ\™Ù]É×HÎˆ×JH\È	
HÂˆ	ZÈH	ÉÛY]šX×ÚÙ^I×NÂˆ	XÝX[H	XÝÉØÛÝ[É×VÉZ×HÏÈÂˆ	[ˆH	XÝÉÙ[›ÛZ[˜]ÜœÉ×VÉZ×HÏÈÂˆ	XÝX[\˜Ù[H
	ZÏOOIÙ[™ÜÚYÜ™\Ü	ÊHÈ
	XÝX[ÈLˆ
HˆÝŒNLWÜÝ
	XÝX[	[ŠNÂˆ	\™Ù]H
›Ø]
J	ÉÝ\™Ù]Ü\˜Ù[	×HÏÈ
NÂˆ	XÚY]™[Y[H	\™Ù]ŒÈZ[ŠL	XÝX[\˜Ù[É\™Ù]
ŒL
HˆLÂˆ	ÈH
›Ø]
J	ÉÝÙZYÚ	×HÏÈJNÂˆ	ÙZYÚÝ[H
ÏH	ÎÈ	ØÛÜ™TÝ[H
ÏH	XÚY]™[Y[
‰ÎÂˆ	\™Ù]Ö×HH	
ÈÂˆ	ØXÝX[ØÛÝ[	ÏO‰XÝX[	Ù[›ÛZ[˜]Ü—ØÛÝ[	ÏO‰[‹	ØXÝX[Ü\˜Ù[	ÏO‰XÝX[\˜Ù[ˆ	ØXÚY]™[Y[Ü\˜Ù[	ÏOœ›Ý[™
	XÚY]™[Y[
ŒL
KÌLˆ	Ü™[XZ[š[™×ØÛÝ[	ÏO›X^

[
XÙZ[
	[Š‰\™Ù]ÌL
HH	XÝX[
KˆNÂˆBˆ	ÙZYÚYH	ÙZYÚÝ[HÈ›Ý[™
	ØÛÜ™TÝ[KÉÙZYÚÝ[JŒL
KÌLˆŒÂˆYˆ
	Y™–ÉÛZ\ÜÚ[Û‰×JHÂˆ	\™Ù]œÛÛˆHœÛÛ—Ù[˜ÛÙJ\œ˜^WØÛÛ[[Š	\™Ù]Ë	Ý\™Ù]Ü\˜Ù[	Ë	ÛY]šX×ÚÙ^IÊK”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJNÂˆ	XÝX[œÛÛˆHœÛÛ—Ù[˜ÛÙJ	XÝÉØÛÝ[É×K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJNÂˆ	›ÙÜ™\ÜÒœÛÛˆHœÛÛ—Ù[˜ÛÙJ\œ˜^WØÛÛ[[Š	\™Ù]Ë	ØXÚY]™[Y[Ü\˜Ù[	Ë	ÛY]šX×ÚÙ^IÊK”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJNÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—ÙZ[WÜ›ÙÜ™\ÜÊ\Ù\—ÚY›ÙÜ™\Ü×Ù]K›ÛWÚÙ^KZ\ÜÚ[Û—ÜÛÝ\˜ÙKZ\ÜÚ[Û—ÚY\ÜÚYÛ™YÛ[™\×ØÛÝ[š\Ú]YÛ[™\×ØÛÝ[˜[Y]YÛ[™\×ØÛÝ[\™Ù]ÚœÛÛ‹XÝX[ÚœÛÛ‹›ÙÜ™\Ü×ÚœÛÛ‹ÙZYÚYØXÚY]™[Y[
BˆSQTÊËÕT‘UJ
KËËËËËËËËËÊBˆÓˆTPÐUHÑVHTUH›ÛWÚÙ^OUSQTÊ›ÛWÚÙ^JKZ\ÜÚ[Û—ÜÛÝ\˜ÙOUSQTÊZ\ÜÚ[Û—ÜÛÝ\˜ÙJKZ\ÜÚ[Û—ÚYUSQTÊZ\ÜÚ[Û—ÚY
Kˆ\ÜÚYÛ™YÛ[™\×ØÛÝ[USQTÊ\ÜÚYÛ™YÛ[™\×ØÛÝ[
Kš\Ú]YÛ[™\×ØÛÝ[USQTÊš\Ú]YÛ[™\×ØÛÝ[
K˜[Y]YÛ[™\×ØÛÝ[USQTÊ˜[Y]YÛ[™\×ØÛÝ[
Kˆ\™Ù]ÚœÛÛUSQTÊ\™Ù]ÚœÛÛŠKXÝX[ÚœÛÛUSQTÊXÝX[ÚœÛÛŠK›ÙÜ™\Ü×ÚœÛÛUSQTÊ›ÙÜ™\Ü×ÚœÛÛŠKÙZYÚYØXÚY]™[Y[USQTÊÙZYÚYØXÚY]™[Y[
H‹ˆÊ[
IVÉÚY	×K	Y™–ÉÜ›ÛWÚÙ^I×K	Y™–ÉÜÛÝ\˜ÙI×K	Y™–ÉÛZ\ÜÚ[Û‰×VÉÚY	×KÛÝ[
	XÝÉÛ[™\É×JK	XÝÉÜ˜]É×VÉÝš\Ú]YÛ[™\É×K	XÝÉÜ˜]É×VÉÝ˜[Y]YÛ[™\É×Kˆ	\™Ù]œÛÛ‹	XÝX[œÛÛ‹	›ÙÜ™\ÜÒœÛÛ‹	ÙZYÚYJNÂˆBˆžHÈÝŒNMWØ\WÙZ[WÜØÛÜš[™Ê	K	XÝ	Y™‹	ÙZYÚY
NÈHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ÜØÛÜš[™È˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆ™]\›ˆ	Y™ˆ
ÈÉØ\ÜÚYÛ™YÛ[™\ÉÏO˜ÛÝ[
	XÝÉÛ[™\É×JK	Ý\™Ù]ÉÏO‰\™Ù]Ë	ØXÝX[ØÛÝ[ÉÏO‰XÝÉØÛÝ[É×K	Ù[›ÛZ[˜]ÜœÉÏO‰XÝÉÙ[›ÛZ[˜]ÜœÉ×Kˆ	ÜÝ[[X\žIÏO‰XÝÉÜ˜]É×H
ÈÉÝÙZYÚYØXÚY]™[Y[	ÏO‰ÙZYÚYWNÂŸB‚œ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KÛZ\ÜÚ[ÛœËÙY™™XÝ]™IË[˜Ý[ÛŠ		‹	J^Âˆ™]\›ˆÝŒNLWÙY™™XÝ]™WÛZ\ÜÚ[ÛŠ	K
Ýš[™ÊJ	ÑÑUÉÜ\š[Ù	×HÏÈ	ÙZ[IÊJNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KÛZ\ÜÚ[ÛœËÝÙ^IË[˜Ý[ÛŠ		‹	J^Âˆ™]\›ˆÝŒNLWÛZ\ÜÚ[Û—Ü›ÙÜ™\ÜÊ	JNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KÛZ\ÜÚ[Û‹][Y[[™IË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	]HHÝŒNLWÛ›Ü›WÙ]J	ÑÑUÉÙ]I×HÏÈ[]J	ÖK[KY	ÊJNÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕKŠ‹˜ÛÙH[™WØÛÙK›ÜšYÚ[‹™\Ý[˜][Ûˆ”“ÓHZ\ÜÚ[Û—Ý[Y[[™WÙ]™[ÈBˆQ•“ÒSˆ[™\ØÓˆšYYK›[™WÚYÒT‘HK\Ù\—ÚYOÈS‘UJK›ØØÝ\œ™YØ]
OOÈÔ‘Tˆ–HK›ØØÝ\œ™YØ]TÐÈ‹Ê[
IVÉÚY	×K	]WJWNÂŸJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÛZ\ÜÚ[Û‹][Y[[™KÙ]™[	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	\HHš[J
Ýš[™ÊJ	–ÉÙ]™[Ý\I×HÏÈ	ÉÊJNÈ	]HHš[J
Ýš[™ÊJ	–ÉÝ]I×HÏÈ	ÉÊJNÂˆYˆ
X—ÜÝ›[Š	\JOˆX—ÜÝ›[Š	]JOŠHŽ™\œ›ÜŠ	ö,vb6ã6+ö)ö+È6a¶)öav.v*¶*6,H6)ö,ö*‰Ë
NÂˆ	YHŽŽš[œÙ\
’S”ÑT•S•ÈZ\ÜÚ[Û—Ý[Y[[™WÙ]™[Ê\Ù\—ÚY[™WÚY]™[Ý\K\™Ù]Ý\K\™Ù]ÚY]K]Z[Ë]™ÊHSQTÊËËËËËËËËÊH‹ˆÊ[
IVÉÚY	×K	–ÉÛ[™WÚY	×HÏÈ[	\K	–ÉÝ\™Ù]Ý\I×HÏÈ[	–ÉÝ\™Ù]ÚY	×HÏÈ[	]KˆœÛÛ—Ù[˜ÛÙJ	–ÉÙ]Z[É×HÏÈ™]ÈÝÛ\ÜÊ
K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	–ÉÛ]	×HÏÈ[	–ÉÛ™É×HÏÈ[JNÂˆŽšœÛÛŠÉÚY	ÏO‰YKŒJNÂŸJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KÛZ\ÜÚ[Û‹]š\Ú]ËÜÝ\	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒŒM×Ýš\Ú]ÜØÚ[XJ
NÂˆ	YJ[
J	–ÉÛ[™WÚY	×OÏÌ
NÈYŠIY
HŽ™\œ›ÜŠ	ö)öa¶*¶+¶)ö*6+¶-È6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ	YÏ]\Ù\—Û[™WÚYÊ	JNÈYŠ\×Ø\œ˜^J	YÊH	‰ˆZ[—Ø\œ˜^J	Y\œ˜^WÛX\
	Ú[˜[	Ë	YÊKYJJHŽ™\œ›ÜŠ	ö)öã6aˆ6+¶-È6+ö,H6av+v+öb6+öaÈ6+ö,ö*¶,v,öã6-6av)È6a¶ã6,ö*‰ËÊNÂˆÉ]	™×O]˜[YÙ[Ê	–ÉÛ]	×OÏÛ[	–ÉÛ™É×OÏÛ[
NÈYŠ	]OO[[
HŽ™\œ›ÜŠ	öavb6`¶.vã6*ˆ6avªv)öa¶ã6av.v*¶*6,H6a6)ö,¶aH6)ö,ö*‰ËŒŠNÂˆ	XØÝ\˜XÞOZ\ÜÙ]
	–ÉØXØÝ\˜XÞI×JOÛX^

›Ø]
I–ÉØXØÝ\˜XÞI×JN›[Âˆ	X^XØÝ\˜XÞO[X^
Œ
[
WÝŒNLWÜÙ][™Ê	Ýš\Ú]ÛX^ÛØØ][Û—ØXØÝ\˜XÞWÛIËLŒ
JNÂˆYŠ	XØÝ\˜XÞHOO[[	‰ˆ	XØÝ\˜XÞO‰X^XØÝ\˜XÞJHŽ™\œ›ÜŠ	ö+ö`¶*ˆ6avb6`¶.vã6*ˆ6*6,v)öã6-6,vb6.H6*6)ö,¶+öã6+È6ªv)ö`vã6a¶ã6,ö*‹ˆ6¡¶a¶+È6a6+v.6aÈ6+ö,H6`v-¶)öã6*6)ö,ˆ6ava¶*¶.6,H6*6av)öa¶ã6+Ë‰ËŒŠNÂˆ	^˜O[X^

[
WÝŒNLWÜÙ][™Ê	Ýš\Ú]ÙÙ[×Ù^˜WÜ˜Y]\×ÛIËÍJJNÂˆ	™[˜ÙO\Ý][Û—Ø]ÜÚ[
	]	™ËÉYK	^˜JNÂˆYŠI™[˜ÙJHŽ™\œ›ÜŠ	ö*6,v)öã6-6,vb6.H6*6)ö,¶+öã6+È6*6)öã6+È6+ö,H6av+v+öb6+öaÈ6+¶-È6ã6)È6)öã6,ö*¶«ö)öaÈ6(¶aˆ6+v-¶b6,H6+ö)ö-6*¶aÈ6*6)ö-6ã6+ÉËÊNÂˆ	™\]Z\™TÝÏWÝŒNLWÜÙ][™Ê	Ýš\Ú]Ü™\]Z\™WÜÝ\ÜÝÉË	Ù˜[ÙIÊOOOIÝYIÎÂˆYŠ	™\]Z\™TÝÈ	‰ˆ[\J	–ÉÜÝ×Ù]I×JJHŽ™\œ›ÜŠ	ö*¶-vb6ã6,H6-6,vb6.H6*6)ö,¶+öã6+È6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ	ÝÔ]HY[\J	–ÉÜÝ×Ù]I×JO×ÝŒŒM×ÜØ]™WÝš\Ú]ÜÝÊ	–ÉÜÝ×Ù]I×K	ÛZ\ÜÚ[Û—Ýš\Ú]ËÜÝ\	ÊN›[Âˆ	^\Ý[™ÏQŽŽ›Û™J”ÑSPÕYÝ\YØ]”“ÓHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈÒT‘H\Ù\—ÚYOÈS‘[™WÚYOÈS‘Ý]\ÏIÚ[—Ü›ÙÜ™\ÜÉÈÔ‘Tˆ–HYTÐÈSRUH‹Ê[
IVÉÚY	×K	YJNÂˆYŠ	^\Ý[™ÊH™]\›ˆÉÛÚÉÏOYK	ÚY	ÏOŠ[
I^\Ý[™ÖÉÚY	×K	ÜÝ\YØ]	ÏO‰^\Ý[™ÖÉÜÝ\YØ]	×K	Ø[™XYWÜÝ\Y	ÏOYWNÂˆ	YQŽŽš[œÙ\
’S”ÑT•S•ÈZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÊ\Ù\—ÚY[™WÚY›ÛWÛ[ÙKÝ\Û]Ý\Û™ËÝ\ÜÝ×Ü]Ý\ØXØÝ\˜XÞKÝ\Ü›ÝšY\‹Ý]\ÊHSQTÊËËËËËËËË	Ú[—Ü›ÙÜ™\ÜÉÊH‹ˆÊ[
IVÉÚY	×K	YÝŒNLWÜ›ÛWÚÙ^J	VÉÚY	×JK	]	™Ë	ÝÔ]	XØÝ\˜XÞKÝXœÝŠ
Ýš[™ÊJ	–ÉÜ›ÝšY\‰×OÏÉÉÊKÌ
OÎ›[JNÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—Ý[Y[[™WÙ]™[Ê\Ù\—ÚY[™WÚYš\Ú]ÜÙ\ÜÚ[Û—ÚY]™[Ý\K]K]Z[Ë]™ÊHSQTÊËËË	Ýš\Ú]ÜÝ\Y	Ë	ö-6,vb6.H6*6)ö,¶+öã6+È6+¶-ÉËËËÊH‹ˆÊ[
IVÉÚY	×K	Y	YœÛÛ—Ù[˜ÛÙJÉÜ›ÛWÛ[ÙIÏO—ÝŒNLWÜ›ÛWÚÙ^J	VÉÚY	×JK	ÙÙ[Ù™[˜ÙIÏO‰™[˜ÙVÉÛ˜[YI×OÏÛ[	ØXØÝ\˜XÞIÏO‰XØÝ\˜XÞWK”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	]	™×JNÂˆŽšœÛÛŠÉÛÚÉÏOYK	ÚY	ÏO‰Y	ÜÝ\YØ]	ÏO™]J	ØÉÊK	ÙÙ[ÉÏO–ÉÛ˜[YIÏO‰™[˜ÙVÉÛ˜[YI×OÏÛ[K	ØXØÝ\˜XÞIÏO‰XØÝ\˜XÞWKŒJNÂŸJNÂ‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KÛZ\ÜÚ[Û‹]š\Ú]ËÙš[š\Ú	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒŒM×Ýš\Ú]ÜØÚ[XJ
NÂˆ	ÚYJ[
J	–ÉÜÙ\ÜÚ[Û—ÚY	×OÏÌ
NÈYŠIÚY
HŽ™\œ›ÜŠ	ö-6a¶)ö,öaÈ6*6)ö,¶+öã6+È6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆ	ÏQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈÒT‘HYOÈS‘\Ù\—ÚYOÈS‘Ý]\ÏIÚ[—Ü›ÙÜ™\ÜÉÈ‹ÉÚY
[
IVÉÚY	×WJNÂˆYŠIÊHŽ™\œ›ÜŠ	ö*6)ö,¶+öã6+È6`v.v)öa6ã6)ö`v*ˆ6a¶-6+È6ã6)È6`¶*6a6)öbÈ6o¶)öã6)öaˆ6ã6)ö`v*¶aÈ6)ö,ö*‰Ë
NÂˆÉ]	™×O]˜[YÙ[Ê	–ÉÛ]	×OÏÛ[	–ÉÛ™É×OÏÛ[
NÈYŠ	]OO[[
HŽ™\œ›ÜŠ	öavb6`¶.vã6*ˆ6avªv)öa¶ã6av.v*¶*6,H6a6)ö,¶aH6)ö,ö*‰ËŒŠNÂˆ	XØÝ\˜XÞOZ\ÜÙ]
	–ÉØXØÝ\˜XÞI×JOÛX^

›Ø]
I–ÉØXØÝ\˜XÞI×JN›[Âˆ	X^XØÝ\˜XÞO[X^
Œ
[
WÝŒNLWÜÙ][™Ê	Ýš\Ú]ÛX^ÛØØ][Û—ØXØÝ\˜XÞWÛIËLŒ
JNÂˆYŠ	XØÝ\˜XÞHOO[[	‰ˆ	XØÝ\˜XÞO‰X^XØÝ\˜XÞJHŽ™\œ›ÜŠ	ö+ö`¶*ˆ6avb6`¶.vã6*ˆ6*6,v)öã6o¶)öã6)öaˆ6*6)ö,¶+öã6+È6ªv)ö`vã6a¶ã6,ö*‹ˆ6¡¶a¶+È6a6+v.6aÈ6+ö,H6`v-¶)öã6*6)ö,ˆ6ava¶*¶.6,H6*6av)öa¶ã6+Ë‰ËŒŠNÂˆ	™[˜ÙO\Ý][Û—Ø]ÜÚ[
	]	™ËÊ[
IÖÉÛ[™WÚY	×WKX^

[
WÝŒNLWÜÙ][™Ê	Ýš\Ú]ÙÙ[×Ù^˜WÜ˜Y]\×ÛIËÍJJJNÂˆYŠI™[˜ÙJHŽ™\œ›ÜŠ	ö*6,v)öã6o¶)öã6)öaˆ6*6)ö,¶+öã6+È6*6)öã6+È6+ö,H6av+v+öb6+öaÈ6+¶-È6ã6)È6)öã6,ö*¶«ö)öaÈ6(¶aˆ6+v-¶b6,H6+ö)ö-6*¶aÈ6*6)ö-6ã6+ÉËÊNÂˆ	™\]Z\™TÝÏWÝŒNLWÜÙ][™Ê	Ýš\Ú]Ü™\]Z\™WÙš[š\ÚÜÝÉË	ÝYIÊOOOIÝYIÎÂˆ	™\]Z\™T™\ÜWÝŒNLWÜÙ][™Ê	Ýš\Ú]Ü™\]Z\™WÙ[™Ü™\Ü	Ë	ÝYIÊOOOIÝYIÎÂˆ	™\Ü]š[J
Ýš[™ÊJ	–ÉÜ™\ÜÝ^	×OÏÉÉÊJNÂˆYŠ	™\]Z\™TÝÈ	‰ˆ[\J	–ÉÜÝ×Ù]I×JJHŽ™\œ›ÜŠ	ö*¶-vb6ã6,H6av,ö*¶`¶ã6aH6o¶)öã6)öaˆ6*6)ö,¶+öã6+È6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆYŠ	™\]Z\™T™\Ü	‰ˆ	™\ÜOOIÉÊHŽ™\œ›ÜŠ	ö«ö,¶)ö,v-6o¶)öã6)öaˆ6*6)ö,¶+öã6+È6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ	ÝÔ]HY[\J	–ÉÜÝ×Ù]I×JO×ÝŒŒM×ÜØ]™WÝš\Ú]ÜÝÊ	–ÉÜÝ×Ù]I×K	ÛZ\ÜÚ[Û—Ýš\Ú]ËÙš[š\Ú	ÊN›[Âˆ	š[š\Ú]Y]J	ÖK[KYšNœÉÊNÂˆ	Û˜\WÝŒN×Û[™WÜÛ˜\ÚÝ

[
IÖÉÛ[™WÚY	×JNÂˆ	ÚXÚÙYWÝŒŒM×Û[™WØÚXÚÙYØÛÝ[

[
IÖÉÛ[™WÚY	×K
[
IVÉÚY	×K	ÖÉÜÝ\YØ]	×K	š[š\Ú]
NÂˆ	ÜÏWÝŒŒM×Û[™WÝ\Ù\—ØÛÝ[Ê
[
IÖÉÛ[™WÚY	×K
[
IVÉÚY	×K	ÖÉÜÝ\YØ]	×K	š[š\Ú]
NÂˆ	[[X^
K
[
J	Û˜\ÉØÝ\œ™[Ü™\Ù[ØÛÝ[	×OÎ‰Û˜\ÉÝÝ[Û[™WÝ™ZXÛ\É×JJNÂˆ	ÚXÚÙYÝWÝŒNLWÜÝ
	ÚXÚÙY	[ŠNÂˆ	\˜][Û[X^

ÝÝ[YJ	š[š\Ú]
K\ÝÝ[YJ	ÖÉÜÝ\YØ]	×JJKÍŒ
NÂˆ	Z[‘\˜][Û[X^

›Ø]
WÝŒNLWÜÙ][™Ê	Ýš\Ú]ÛZ[—Ù\˜][Û—ÛZ[]\ÉËL
JNÂˆ	Z[ÚXÚÙY[X^

›Ø]
WÝŒNLWÜÙ][™Ê	Ýš\Ú]ÛZ[—ØÚXÚÙYÜ\˜Ù[	ËJJNÂˆ	XÝX[[X^

[
J	–ÉØXÝX[Ü™\Ù[ØÛÝ[	×OÏÌ
JNÂˆ	ÚXÚÜÏVÉÙÙ[ÉÏOYK	ØXØÝ\˜XÞIÏO‰XØÝ\˜XÞOOO[[	XØÝ\˜XÞOIX^XØÝ\˜XÞK	Ù\˜][Û‰ÏO‰\˜][ÛIZ[‘\˜][Û‹	ØÚXÚÙY	ÏO‰ÚXÚÙYÝIZ[ÚXÚÙY	ÜÝÉÏOˆI™\]Z\™TÝßHIÝÔ]	Ü™\Ü	ÏOˆI™\]Z\™T™\Ü	™\ÜOOIÉ×NÂˆ	\ÜÏXÛÝ[
\œ˜^WÙš[\Š	ÚXÚÜÊJNÈ	˜[Y][Û\›Ý[™
	\ÜËÛX^
KÛÝ[
	ÚXÚÜÊJJŒL
KÌLÈ	˜[Y]YI\ÜÏOOXÛÝ[
	ÚXÚÜÊNÂˆ	]Z[ÏVÉØÚXÚÜÉÏO‰ÚXÚÜË	Ù\˜][Û—ÛZ[]\ÉÏOœ›Ý[™
	\˜][Û‹JK	ØÚXÚÙYÜ\˜Ù[	ÏO‰ÚXÚÙYÝ	ÛZ[š[][\ÉÏO–ÉÙ\˜][Û—ÛZ[]\ÉÏO‰Z[‘\˜][Û‹	ØÚXÚÙYÜ\˜Ù[	ÏO‰Z[ÚXÚÙY	ÛX^ØXØÝ\˜XÞWÛIÏO‰X^XØÝ\˜XÞWK	ÙÙ[Ù™[˜ÙIÏO‰™[˜ÙVÉÛ˜[YI×OÏÛ[NÂˆŽŽœ[Š•TUHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈÑUš[š\ÚYØ]OËš[š\ÚÛ]OËš[š\ÚÛ™ÏOËš[š\ÚÜÝ×Ü]OËš[š\ÚØXØÝ\˜XÞOOËš[š\ÚÜ›ÝšY\OË™\ÜÝ^OËXÝX[Ü™\Ù[ØÛÝ[OËÚXÚÙYØÛÝ[OË][™[˜ÙWØÛÝ[OË›ÝXÙWØÛÝ[OËÛÝ™\˜YÙWÜ\˜Ù[OËÝ]\ÏIÜÝX›Z]Y	Ë˜[Y]YOË˜[Y][Û—Ü\˜Ù[OË˜[Y][Û—Ù]Z[ÏOË\]YØ]S“ÕÊ
HÒT‘HYOÈ‹ˆÉš[š\Ú]	]	™Ë	ÝÔ]	XØÝ\˜XÞKÝXœÝŠ
Ýš[™ÊJ	–ÉÜ›ÝšY\‰×OÏÉÉÊKÌ
OÎ›[	™\Ü	XÝX[	ÚXÚÙY	ÜÖÉØ][™[˜ÙWØÛÝ[	×K	ÜÖÉÛ›ÝXÙWØÛÝ[	×K	ÚXÚÙYÝ	˜[Y]YÌNŒ	˜[Y][Û‹œÛÛ—Ù[˜ÛÙJ	]Z[Ë”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	ÚYJNÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—Ý[Y[[™WÙ]™[Ê\Ù\—ÚY[™WÚYš\Ú]ÜÙ\ÜÚ[Û—ÚY]™[Ý\K]K]Z[Ë]™ÊHSQTÊËËË	Ýš\Ú]Ùš[š\ÚY	Ë	öo¶)öã6)öaˆ6*6)ö,¶+öã6+È6+¶-ÉËËËÊH‹ˆÊ[
IVÉÚY	×K
[
IÖÉÛ[™WÚY	×K	ÚYœÛÛ—Ù[˜ÛÙJÉÝ˜[Y]Y	ÏO‰˜[Y]Y	Ý˜[Y][Û—Ü\˜Ù[	ÏO‰˜[Y][Û‹	Ù\˜][Û—ÛZ[]\ÉÏOœ›Ý[™
	\˜][Û‹JK	ØÚXÚÙYØÛÝ[	ÏO‰ÚXÚÙY	Ø][™[˜ÙWØÛÝ[	ÏO‰ÜÖÉØ][™[˜ÙWØÛÝ[	×K	Û›ÝXÙWØÛÝ[	ÏO‰ÜÖÉÛ›ÝXÙWØÛÝ[	×K	ØXÝX[Ü™\Ù[ØÛÝ[	ÏO‰XÝX[K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJK	]	™×JNÂˆ™]\›ˆÉÛÚÉÏOYK	Ý˜[Y]Y	ÏO‰˜[Y]Y	Ý˜[Y][Û—Ü\˜Ù[	ÏO‰˜[Y][Û‹	Ý˜[Y][Û—Ù]Z[ÉÏO‰]Z[Ë	ÜÛ˜\ÚÝ	ÏO‰Û˜\
ÖÉØÚXÚÙYØÛÝ[	ÏO‰ÚXÚÙY	Ø][™[˜ÙWØÛÝ[	ÏO‰ÜÖÉØ][™[˜ÙWØÛÝ[	×K	Û›ÝXÙWØÛÝ[	ÏO‰ÜÖÉÛ›ÝXÙWØÛÝ[	×K	ØÛÝ™\˜YÙWÜ\˜Ù[	ÏO‰ÚXÚÙYÝK	ÙY™™\™[˜ÙIÏO‰XÝX[J[
IÛ˜\ÉØÝ\œ™[Ü™\Ù[ØÛÝ[	×WNÂŸJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KÛZ\ÜÚ[Û‹]š\Ú]ËÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÝŒŒM×Ýš\Ú]ÜØÚ[XJ
NÂˆ	›ÝÏQŽŽ›Û™J”ÑSPÕËŠ‹˜ÛÙH[™WØÛÙK›ÜšYÚ[‹™\Ý[˜][Ûˆ”“ÓHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈÈ“ÒSˆ[™\ØÓˆšY\Ë›[™WÚYÒT‘HËšYOÈS‘Ë\Ù\—ÚYOÈ‹Ê[
IÉÚY	×K
[
IVÉÚY	×WJNÂˆYŠI›ÝÊHŽ™\œ›ÜŠ	ö*6)ö,¶+öã6+È6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆYŠY[\J	›ÝÖÉÝ˜[Y][Û—Ù]Z[É×JH	‰ˆ\×ÜÝš[™Ê	›ÝÖÉÝ˜[Y][Û—Ù]Z[É×JJH	›ÝÖÉÝ˜[Y][Û—Ù]Z[É×OZœÛÛ—ÙXÛÙJ	›ÝÖÉÝ˜[Y][Û—Ù]Z[É×KYJOÎ–×NÂˆ™]\›ˆÉÚ][IÏO‰›Ý×NÂŸJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KÜÝX›Ü™[˜]\ËÙZ[IË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	ÝX’YÈHÝŒNLWÜÝX›Ü™[˜]WÚYÊ
[
IVÉÚY	×JNÂˆYˆ
IÝX’YÊHÈ™]\›ˆÉÚ][\ÉÏO–×WNÈBˆ	HH[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	ÝX’YÊK	ÏÉÊJNÂˆ	›ÝÜÈHŽŽ˜[
”ÑSPÕËšYÓÓÐU
Ë™š\œÝÛ˜[YK	È	ËË›\ÝÛ˜[YJH˜[YK‹]H›ÛWÝ]KˆÓÐSTÐÑJKÙZYÚYØXÚY]™[Y[
HÙZYÚYØXÚY]™[Y[ˆÓÐSTÐÑJKš\Ú]YÛ[™\×ØÛÝ[
Hš\Ú]YÛ[™\×ØÛÝ[ˆÓÐSTÐÑJK˜[Y]YÛ[™\×ØÛÝ[
H˜[Y]YÛ[™\×ØÛÝ[ˆ‹Ý[ÜØÛÜ™H™]šY]×ÜØÛÜ™Bˆ”“ÓH\Ù\œÈÈQ•“ÒSˆ›Û\ÈˆÓˆ‹šY\Ëœ›ÛWÚYˆQ•“ÒSˆZ\ÜÚ[Û—ÙZ[WÜ›ÙÜ™\ÜÈHÓˆK\Ù\—ÚY\ËšYS‘Kœ›ÙÜ™\Ü×Ù]OPÕT‘UJ
BˆQ•“ÒSˆÝX›Ü™[˜]WÙZ[WÜ™]šY]ÜÈˆÓˆ‹œÝXš™XÝÝ\Ù\—ÚY\ËšYS‘‹œ™]šY]Ù\—ÚYOÈS‘‹œ™]šY]×Ù]OPÕT‘UJ
BˆÒT‘HËšYSˆ
	JBˆÔ‘Tˆ–H‹›]™[TÐËË›\ÝÛ˜[YH‹\œ˜^WÛY\™ÙJÊ[
IVÉÚY	×WK	ÝX’YÊJNÂˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜ×NÂŸJNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹YZ[K\\™›Ü›X[˜ÙIË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	]HHÝŒNLWÛ›Ü›WÙ]J	ÑÑUÉÙ]I×HÏÈ[]J	ÖK[KY	ÊJNÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕKŠ‹ÓÓÐU
\Ë™š\œÝÛ˜[YK	È	Ë\Ë›\ÝÛ˜[YJH\Ù\—Û˜[YK‹]H›ÛWÝ]Bˆ”“ÓHZ\ÜÚ[Û—ÙZ[WÜ›ÙÜ™\ÜÈH“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšY[K\Ù\—ÚYS‘\Ëš\×ØXÝ]™OLHQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]\Ëœ›ÛWÚYˆÒT‘HKœ›ÙÜ™\Ü×Ù]OOÈÔ‘Tˆ–HKÙZYÚYØXÚY]™[Y[TÐË\Ë›\ÝÛ˜[YH‹É]WJWNÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹]š\Ú]\™\Ü	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	œ›ÛHHÝŒNLWÛ›Ü›WÙ]J	ÑÑUÉÙœ›ÛI×HÏÈ[]J	ÖK[KLIÊJNÈ	ÈHÝŒNLWÛ›Ü›WÙ]J	ÑÑUÉÝÉ×HÏÈ[]J	ÖK[KY	ÊJNÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕ‹Š‹ÓÓÐU
\Ë™š\œÝÛ˜[YK	È	Ë\Ë›\ÝÛ˜[YJH\Ù\—Û˜[YK‹]H›ÛWÝ]K˜ÛÙH[™WØÛÙK›ÜšYÚ[‹™\Ý[˜][Û‹ˆSQTÕSTQ‘ŠRS•UK‹œÝ\YØ]‹™š[š\ÚYØ]
H\˜][Û—ÛZ[]\Âˆ”“ÓHZ\ÜÚ[Û—Ýš\Ú]ÜÙ\ÜÚ[ÛœÈˆ“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšY]‹\Ù\—ÚYS‘\Ëš\×ØXÝ]™OLHQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]\Ëœ›ÛWÚY“ÒSˆ[™\ØÓˆšY]‹›[™WÚYˆÒT‘HUJ‹œÝ\YØ]
H‘UÑQSˆÈS‘ÈÔ‘Tˆ–H‹œÝ\YØ]TÐÈ‹Éœ›ÛK	×JWNÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹Y^XÝ][Û‹\Ù][™ÜÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕ
ˆ”“ÓHZ\ÜÚ[Û—Ù^XÝ][Û—ÜÙ][™ÜÈÔ‘Tˆ–HÙ][™×ÚÙ^HŠWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔU	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹Y^XÝ][Û‹\Ù][™ÜÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	][\ÈH\×Ø\œ˜^J	–ÉÚ][\É×HÏÈ[
HÈ	–ÉÚ][\É×Hˆ×NÂˆ›Ü™XXÚ
	][\È\È	
HÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—Ù^XÝ][Û—ÜÙ][™ÜÊÙ][™×ÚÙ^KÙ][™×Ý˜[YK\]YØžJHSQTÊËËÊBˆÓˆTPÐUHÑVHTUHÙ][™×Ý˜[YOUSQTÊÙ][™×Ý˜[YJK\]YØžOUSQTÊ\]YØžJH‹ˆÊÝš[™ÊJ	ÉÜÙ][™×ÚÙ^I×HÏÈ	ÉÊK
Ýš[™ÊJ	ÉÜÙ][™×Ý˜[YI×HÏÈ	ÉÊK
[
IVÉÚY	×WJNÂˆBˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹[Y]šXÜÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ™]\›ˆŽŽ˜[
”ÑSPÕ
ˆ”“ÓHZ\ÜÚ[Û—ÛY]šX×ØØ][ÙÈÒT‘H\×ØXÝ]™OLHÔ‘Tˆ–HÛÜÛÜ™\ˆŠNÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹][\]\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	ÈHŽŽ˜[
”ÑSPÕ
ˆ”“ÓHZ\ÜÚ[Û—Ý[\]\ÈÔ‘Tˆ–H›ÛWÚÙ^K\š[Ù\]YØ]TÐÈŠNÂˆ›Ü™XXÚ
	È\È	‰
HÂˆ	ÉÝ\™Ù]É×HHŽŽ˜[
”ÑSPÕ]›Y]šX×ÚÙ^K]\™Ù]Ü\˜Ù[]ÙZYÚ]š\×Ü™\]Z\™Y]›Z[š[][WØÛÝ[ˆ”“ÓHZ\ÜÚ[Û—Ý[\]WÝ\™Ù]È]“ÒSˆZ\ÜÚ[Û—ÛY]šX×ØØ][ÙÈÈÓˆË›Y]šX×ÚÙ^O[]›Y]šX×ÚÙ^BˆÒT‘H][\]WÚYOÈÔ‘Tˆ–HËœÛÜÛÜ™\ˆ‹ÉÉÚY	×WJNÂˆBˆ™]\›ˆ	ÎÂŸK˜[ÙKQRSŠNÂ™[˜Ý[ÛˆÝŒNLWÝ˜[Y]WÛZ\ÜÚ[Û—Ý\™Ù]Ê\œ˜^H	\™Ù]ÊNˆ›ÚYÂˆYˆ
I\™Ù]ÈÛÝ[
	\™Ù]ÊOŒÌ
HŽ™\œ›ÜŠ	ö*6ã6aˆ6ã6ªH6*¶)È6ìöì6aö+ö`H6*¶.v,vã6`H6ªva¶ã6+Ë‰ËŒŠNÂˆ	[ÝÙYX\œ˜^WØÛÛ[[ŠŽŽ˜[
	ÔÑSPÕY]šX×ÚÙ^H”“ÓHZ\ÜÚ[Û—ÛY]šX×ØØ][ÙÈÒT‘H\×ØXÝ]™OLIÊK	ÛY]šX×ÚÙ^IÊNÉÙY[V×NÂˆ›Ü™XXÚ
	\™Ù]È\È	\™Ù]
^ÂˆYŠZ\×Ø\œ˜^J	\™Ù]
JRŽ™\œ›ÜŠ	ö,ö)ö+¶*¶)ö,H6aö+ö`H6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆ	Ù^OI\™Ù]ÉÛY]šX×ÚÙ^I×OÏÉÉÎÂˆYŠZ[—Ø\œ˜^J	Ù^K	[ÝÙYYJ_\ÜÙ]
	ÙY[–ÉÙ^WJJRŽ™\œ›ÜŠ	ö-6)ö+¶-H6a¶)öav.v*¶*6,H6ã6)È6*¶ªv,v)ö,vã6)ö,ö*‹‰ËŒŠNÂˆ	ÙY[–ÉÙ^WO]YNÂˆ›Ü™XXÚ
ÉÝ\™Ù]Ü\˜Ù[	ÏOŒL	ÝÙZYÚ	ÏOŒLH\È	šY[O‰X^
^Âˆ	˜[YOI\™Ù]ÉšY[OÏÊ	šY[OOIÝÙZYÚ	ÏÌN›[
NÂˆYŠZ\×Û[Y\šXÊ	˜[YJ_Z\×Ùš[š]J
›Ø]
I˜[YJ_
›Ø]
I˜[YO
›Ø]
I˜[YO‰X^
	šY[OOIÝÙZYÚ	É‰Š›Ø]
I˜[YOOOLŒ
JRŽ™\œ›ÜŠ	ö+ö,v-v+È6aö+ö`H6ã6)È6b6,¶aˆ6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆBˆYŠ\ÜÙ]
	\™Ù]ÉÛZ[š[][WØÛÝ[	×JH	‰ˆ
š[\—Ý˜\Š	\™Ù]ÉÛZ[š[][WØÛÝ[	×K’ST—ÕSQUWÒS•
OOOY˜[ÙH
[
I\™Ù]ÉÛZ[š[][WØÛÝ[	×O
JRŽ™\œ›ÜŠ	ö+v+ö)ö`¶a6*¶.v+ö)ö+È6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆBŸBœ›Ý]J	ÔU	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹][\]\ËÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	^\Ý[™ÏQŽŽ›Û™J	ÔÑSPÕ
ˆ”“ÓHZ\ÜÚ[Û—Ý[\]\ÈÒT‘HYOÉËÊ[
IÉÚY	×WJNÂˆYŠI^\Ý[™ÊRŽ™\œ›ÜŠ	ö)öa6«öb6ã6)ö`v*ˆ6a¶-6+Ë‰Ë
NÂˆ	]O]š[J
Ýš[™ÊJ	–ÉÝ]I×OÏÉÉÊJNÉ\™Ù]ÏI–ÉÝ\™Ù]É×OÏÖ×NÂˆYŠX—ÜÝ›[Š	]JOŸX—ÜÝ›[Š	]JOŒNL_Z\×Ø\œ˜^J	\™Ù]ÊJRŽ™\œ›ÜŠ	ö.va¶b6)öaˆ6ã6)È6)öaö+ö)ö`H6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆÝŒNLWÝ˜[Y]WÛZ\ÜÚ[Û—Ý\™Ù]Ê	\™Ù]ÊNÂˆËÈY][™È™]Z[œÈH›ÛK\š[ÙY™™XÝ]™H]\È[™›Û™HÙˆ\È[\]K‚ˆŽŽœÊ
KO˜™YÚ[•˜[œØXÝ[ÛŠ
NÂˆž^ÂˆŽŽœ[Š	ÕTUHZ\ÜÚ[Û—Ý[\]\ÈÑU]OOË\×ÙY˜][OË\×ØXÝ]™OOË\]YØ]S“ÕÊ
HÒT‘HYOÉËÉ]KY[\J	–ÉÚ\×ÙY˜][	×JOÌNŒY[\J	–ÉÚ\×ØXÝ]™I×JOÌNŒ
[
IÉÚY	×WJNÂˆŽŽœ[Š	ÑSUH”“ÓHZ\ÜÚ[Û—Ý[\]WÝ\™Ù]ÈÒT‘H[\]WÚYOÉËÊ[
IÉÚY	×WJNÂˆ›Ü™XXÚ
	\™Ù]È\È	
QŽŽœ[Š	ÒS”ÑT•S•ÈZ\ÜÚ[Û—Ý[\]WÝ\™Ù]Ê[\]WÚYY]šX×ÚÙ^K\™Ù]Ü\˜Ù[ÙZYÚ\×Ü™\]Z\™YZ[š[][WØÛÝ[
HSQTÊËËËËËÊIËÊ[
IÉÚY	×K	ÉÛY]šX×ÚÙ^I×K
›Ø]
IÉÝ\™Ù]Ü\˜Ù[	×K
›Ø]
J	ÉÝÙZYÚ	×OÏÌJKY[\J	ÉÚ\×Ü™\]Z\™Y	×JOÌNŒ	ÉÛZ[š[][WØÛÝ[	×OÏÛ[JNÂˆŽŽœÊ
KO˜ÛÛ[Z]

NÂˆXØ]Ú
›ÝØX›H	J^ÚYŠŽŽœÊ
KOš[•˜[œØXÝ[ÛŠ
JQŽŽœÊ
KOœ›Û˜XÚÊ
NÝ›ÝÈ	NßBˆ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏOŠ[
IÉÚY	×WNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹][\]\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	]HHš[J
Ýš[™ÊJ	–ÉÝ]I×HÏÈ	ÉÊJNÈYˆ
X—ÜÝ›[Š	]JOŠHŽ™\œ›ÜŠ	ö.va¶b6)öaˆ6)öa6«öb6)öa6,¶)öavã6)ö,ö*‰Ë
NÂˆ	›ÛRÙ^HH
Ýš[™ÊJ	–ÉÜ›ÛWÚÙ^I×HÏÈ	ÉÊNÂˆYˆ
Z[—Ø\œ˜^J	›ÛRÙ^KÉÛ[™WÜÝ\\š\ÛÜ‰Ë	Û[ÝÜ—Ü]›Û	Ë	Ý™ZXÛWÜ]›Û	Ë	Ü™\ÚY[Ú[œÜXÝÜ‰Ë	ØÚYY—Ú[œÜXÝÜ‰×KYJJHŽ™\œ›ÜŠ	ö,öav*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰Ë
NÂˆ	\š[ÙH[—Ø\œ˜^J	–ÉÜ\š[Ù	×HÏÈ	ÙZ[IËÉÙZ[IË	ÝÙYZÛIË	Û[ÛI×KYJHÈ	–ÉÜ\š[Ù	×Hˆ	ÙZ[IÎÂˆ	\™Ù]ÈH\×Ø\œ˜^J	–ÉÝ\™Ù]É×HÏÈ[
HÈ	–ÉÝ\™Ù]É×Hˆ×NÂˆYˆ
I\™Ù]ÊHŽ™\œ›ÜŠ	ö+v+ö)ö`¶a6ã6ªH6aö+ö`H6*6)öã6+È6*¶.v,vã6`H6-6b6+ÉË
NÂˆÝŒNLWÝ˜[Y]WÛZ\ÜÚ[Û—Ý\™Ù]Ê	\™Ù]ÊNÂˆŽŽœÊ
KO˜™YÚ[•˜[œØXÝ[ÛŠ
NÂˆžHÂˆ	YHŽŽš[œÙ\
’S”ÑT•S•ÈZ\ÜÚ[Û—Ý[\]\Ê]K›ÛWÚÙ^K\š[Ù›Û™WÚY\×ÙY˜][\×ØXÝ]™KY™™XÝ]™WÙœ›ÛKY™™XÝ]™WÝËÜ™X]YØžJHSQTÊËËËËËËËËÊH‹ˆÉ]K	›ÛRÙ^K	\š[Ù	–ÉÞ›Û™WÚY	×HÏÈ[Y[\J	–ÉÚ\×ÙY˜][	×JOÌNŒ\œ˜^WÚÙ^WÙ^\ÝÊ	Ú\×ØXÝ]™IË	ŠOÊY[\J	–ÉÚ\×ØXÝ]™I×JOÌNŒ
NŒKˆ	–ÉÙY™™XÝ]™WÙœ›ÛI×HÏÈ[	–ÉÙY™™XÝ]™WÝÉ×HÏÈ[
[
IVÉÚY	×WJNÂˆ›Ü™XXÚ
	\™Ù]È\È	
HÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—Ý[\]WÝ\™Ù]Ê[\]WÚYY]šX×ÚÙ^K\™Ù]Ü\˜Ù[ÙZYÚ\×Ü™\]Z\™YZ[š[][WØÛÝ[
HSQTÊËËËËËÊH‹ˆÉY
Ýš[™ÊIÉÛY]šX×ÚÙ^I×K
›Ø]
IÉÝ\™Ù]Ü\˜Ù[	×K
›Ø]
J	ÉÝÙZYÚ	×HÏÈJKY[\J	ÉÚ\×Ü™\]Z\™Y	×JOÌNŒ	ÉÛZ[š[][WØÛÝ[	×HÏÈ[JNÂˆBˆŽŽœÊ
KO˜ÛÛ[Z]

NÂˆHØ]Ú
›ÝØX›H	JHÈYˆ
ŽŽœÊ
KOš[•˜[œØXÝ[ÛŠ
JHŽŽœÊ
KOœ›Û˜XÚÊ
NÈ›ÝÈ	NÈBˆŽšœÛÛŠÉÚY	ÏO‰YKŒJNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑSUIË	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹][\]\ËÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆŽŽœ[Š‘SUH”“ÓHZ\ÜÚ[Û—Ý[\]\ÈÒT‘HYOÈ‹Ê[
IÉÚY	×WJNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂ‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ý\Ù\‹[Z\ÜÚ[Û‹[Ý™\œšY\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	Ú\™OIÌOLIÎÈ	\™ÜÏV×NÂˆYˆ
Y[\J	ÑÑUÉÝ\Ù\—ÚY	×JJHÈ	Ú\™OIÛË\Ù\—ÚYOÉÎÈ	\™ÜÏVÊ[
IÑÑUÉÝ\Ù\—ÚY	×WNÈBˆ	›ÝÜÈHŽŽ˜[
”ÑSPÕËŠ‹ÓÓÐU
\Ë™š\œÝÛ˜[YK	È	Ë\Ë›\ÝÛ˜[YJH\Ù\—Û˜[YH”“ÓH\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšY\ÈÂˆ“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšY[Ë\Ù\—ÚYÒT‘H	Ú\™HÔ‘Tˆ–HË\]YØ]TÐÈ‹	\™ÜÊNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	‰ŠHÂˆ	–ÉÝ\™Ù]É×HHŽŽ˜[
”ÑSPÕY]šX×ÚÙ^K\™Ù]Ü\˜Ù[ÙZYÚ\×Ü™\]Z\™YZ[š[][WØÛÝ[”“ÓH\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšYWÝ\™Ù]ÈÒT‘HÝ™\œšYWÚYOÈ‹É–ÉÚY	×WJNÂˆBˆ™]\›ˆ	›ÝÜÎÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔU	Ë	ËØ\KØYZ[‹Ý\Ù\‹[Z\ÜÚ[Û‹[Ý™\œšY\ËÞÝ\Ù\—ÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	\š[ÙH[—Ø\œ˜^J	–ÉÜ\š[Ù	×HÏÈ	ÙZ[IËÉÙZ[IË	ÝÙYZÛIË	Û[ÛI×KYJHÈ	–ÉÜ\š[Ù	×Hˆ	ÙZ[IÎÂˆ	\™Ù]ÈH\×Ø\œ˜^J	–ÉÝ\™Ù]É×HÏÈ[
HÈ	–ÉÝ\™Ù]É×Hˆ×NÂˆYˆ
I\™Ù]ÊHŽ™\œ›ÜŠ	ö+v+ö)ö`¶a6ã6ªH6aö+ö`H6*6)öã6+È6*¶.v,vã6`H6-6b6+ÉË
NÂˆŽŽœÊ
KO˜™YÚ[•˜[œØXÝ[ÛŠ
NÂˆžHÂˆŽŽœ[Š’S”ÑT•S•È\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšY\Ê\Ù\—ÚY\š[Ù]K\×ØXÝ]™KY™™XÝ]™WÙœ›ÛKY™™XÝ]™WÝËÜ™X]YØžJHSQTÊËËËËËËÊBˆÓˆTPÐUHÑVHTUH]OUSQTÊ]JK\×ØXÝ]™OUSQTÊ\×ØXÝ]™JKY™™XÝ]™WÙœ›ÛOUSQTÊY™™XÝ]™WÙœ›ÛJKY™™XÝ]™WÝÏUSQTÊY™™XÝ]™WÝÊH‹ˆÊ[
IÉÝ\Ù\—ÚY	×K	\š[Ù	–ÉÝ]I×HÏÈ[\œ˜^WÚÙ^WÙ^\ÝÊ	Ú\×ØXÝ]™IË	ŠOÊY[\J	–ÉÚ\×ØXÝ]™I×JOÌNŒ
NŒK	–ÉÙY™™XÝ]™WÙœ›ÛI×HÏÈ[	–ÉÙY™™XÝ]™WÝÉ×HÏÈ[
[
IVÉÚY	×WJNÂˆ	ÚYH
[
QŽŽ›Û™J”ÑSPÕY”“ÓH\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšY\ÈÒT‘H\Ù\—ÚYOÈS‘\š[ÙOÈ‹Ê[
IÉÝ\Ù\—ÚY	×K	\š[ÙJVÉÚY	×NÂˆŽŽœ[Š‘SUH”“ÓH\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšYWÝ\™Ù]ÈÒT‘HÝ™\œšYWÚYOÈ‹ÉÚYJNÂˆ›Ü™XXÚ
	\™Ù]È\È	
HÂˆŽŽœ[Š’S”ÑT•S•È\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšYWÝ\™Ù]ÊÝ™\œšYWÚYY]šX×ÚÙ^K\™Ù]Ü\˜Ù[ÙZYÚ\×Ü™\]Z\™YZ[š[][WØÛÝ[
HSQTÊËËËËËÊH‹ˆÉÚY
Ýš[™ÊIÉÛY]šX×ÚÙ^I×K
›Ø]
IÉÝ\™Ù]Ü\˜Ù[	×K
›Ø]
J	ÉÝÙZYÚ	×HÏÈJKY[\J	ÉÚ\×Ü™\]Z\™Y	×JOÌNŒ	ÉÛZ[š[][WØÛÝ[	×HÏÈ[JNÂˆBˆŽŽœÊ
KO˜ÛÛ[Z]

NÂˆHØ]Ú
›ÝØX›H	JHÈYˆ
ŽŽœÊ
KOš[•˜[œØXÝ[ÛŠ
JHŽŽœÊ
KOœ›Û˜XÚÊ
NÈ›ÝÈ	NÈBˆ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏO‰ÚYNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑSUIË	ËØ\KØYZ[‹Ý\Ù\‹[Z\ÜÚ[Û‹[Ý™\œšY\ËÞÝ\Ù\—ÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÂˆ	\š[ÙH	ÑÑUÉÜ\š[Ù	×HÏÈ	ÙZ[IÎÂˆŽŽœ[Š‘SUH”“ÓH\Ù\—ÛZ\ÜÚ[Û—ÛÝ™\œšY\ÈÒT‘H\Ù\—ÚYOÈS‘\š[ÙOÈ‹Ê[
IÉÝ\Ù\—ÚY	×K	\š[ÙJNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂ‚‹ÊˆOOOOOOOOOOOOOOOOHŒNMNˆ6avb6*¶b6,H6)öav*¶ã6)ö,¶+öaöã6b6)ö`¶.vã
6`v)ö,ˆ6ìÈ6.vava6ã6)ö*ˆ6avã6+ö)öa¶ã
HOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
^ÂˆÚÚÛÜ\˜][Û˜[ÜØÚ[XWÜ™\]Z\™J	ÜØÛÜš[™ÉÊNÂŸB‹ËÈ\Þ[Y[[Û›HZYÜ˜][ÛŽÈ™]™\ˆ[›ÚÙYžHH›Ý]HÜˆÜ›Ûˆ[™\‹‚™[˜Ý[ÛˆÚÚÛZYÜ˜]WÜØÛÜš[™Ê
^ÂˆÚÚÛÜ\˜][Û˜[ÛZYÜ˜][Û—Ø]]Üš^™Y

NÂˆÝ]XÈ	Û™OY˜[ÙNÈYŠ	Û™JH™]\›ŽÈ	Û™O]YNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈØÛÜ™WÜ[\Êˆ[WÚÙ^HTÒTŠ
H’SPT–HÑVK]HTÒTŠNL
H“Õ•S˜\ÙWÜÚ[ÈPÒSPS
‹ŠH“Õ•SQUSKˆ\×Û™YØ]]™HS–RS•
JH“Õ•SQUS\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆ\]YØ]SQTÕST•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ›ÛWÜØÛÜ™WØÛÙY™šXÚY[Êˆ›ÛWÚÙ^HTÒTŠ
H’SPT–HÑVKÛÙY™šXÚY[PÒSPS
KŠH“Õ•SQUSBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ[™WÜØÛÜ™WØÛÙY™šXÚY[Êˆ[™WÚYS•’SPT–HÑVKÛÙY™šXÚY[PÒSPS
KŠH“Õ•SQUSK›ÝHTÒTŠNL
H•Sˆ\]YØ]SQTÕST•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—ÜØÛÜ™WÙZ[JˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVK\Ù\—ÚYS•“Õ•SØÛÜ™WÙ]HUH“Õ•S[WÚÙ^HTÒTŠ
H“Õ•Sˆ›ÛWÚÙ^HTÒTŠ
H•SÛÝ[PÒSPS
ŠH“Õ•SQUS˜\ÙWÜÚ[ÈPÒSPS
‹ŠH“Õ•SQUSˆ›ÛWØÛÙY™šXÚY[PÒSPS
KŠH“Õ•SQUSK[™WØÛÙY™šXÚY[PÒSPS
KŠH“Õ•SQUSKˆÚ[ÈPÒSPS
KŠH“Õ•SQUS\]YØ]SQTÕST•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÝ\Ù\—Ù]WÜ[J\Ù\—ÚYØÛÜ™WÙ]K[WÚÙ^JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂˆYˆ
QŽŽ›Û™J”ÒÕÈÓÓSS”È”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÒT‘HšY[IÚ\×ØY\ÝY	ÈŠJHŽŽœ[ŠSTˆP“HZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HQÓÓSSˆ\×ØY\ÝYS–RS•
JH“Õ•SQUSŠNÂˆYˆ
QŽŽ›Û™J”ÒÕÈÓÓSS”È”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÒT‘HšY[IØY\ÝY[Ü™X\ÛÛ‰ÈŠJHŽŽœ[ŠSTˆP“HZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HQÓÓSSˆY\ÝY[Ü™X\ÛÛˆTÒTŠÌ
H•SŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—ÜØÛÜ™WØY\ÝY[ÊˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVK\Ù\—ÚYS•“Õ•SØÛÜ™WÙ]HUH“Õ•S[WÚÙ^HTÒTŠ
H“Õ•SˆÜšYÚ[˜[ÜÚ[ÈPÒSPS
KŠH“Õ•SY\ÝYÜÚ[ÈPÒSPS
KŠH“Õ•S™X\ÛÛˆTÒTŠÌ
H“Õ•SˆY\ÝYØžHS••SY\ÝYØ]SQTÕST•SQUSÕT”‘S•ÕSQTÕSTˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂˆ	˜ÏJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÛÜ™WÜ[\ÈŠVÉÛ‰×OÏÌ
NÂˆYŠI˜Ê^Âˆ	ÙYYVÂˆÉØ][™[˜ÙWÜ™YÚ\Ý˜][Û‰Ë	ö*ö*6*ˆ6+v-¶b6,H6,v)öa¶a¶+öaÉËKKˆÉØÚXÚÛ\ÝÜÝX›Z\ÜÚ[Û‰Ë	ö*¶ªvavã6a6¡¶ªx #6a6ã6,ö*ˆ6+¶b6+ö,vb	ËKKˆÉÛ›ÝXÙWÚ\ÜÝYY	Ë	ö*ö*6*ˆ6*¶,6ªv,H6*6,v)öã6,v)öa¶a¶+öaÉËKKKˆÉÜÝ×Ü™\Ü	Ë	ö*ö*6*ˆ6«ö,¶)ö,v-6*¶-vb6ã6,vã6*6)ö,¶+öã6+ÉË‹KˆÉÛ[™WÝš\Ú]Ý˜[Y]Y	Ë	ö*6)ö,¶+öã6+È6av.v*¶*6,H6+¶-ÉËKKˆÉÛZ\ÜÚ[Û—ØÛÛ\]Y	Ë	ö*¶ªvavã6a6av(öavb6,vã6*ˆ6,vb6,¶)öa¶aÈ
6*¶+v`¶`ˆ8¢iH6îvì6jŠIËLKˆÉÛZ\ÜÚ[Û—Ú[˜ÛÛ\]IË	öav(öavb6,vã6*ˆ6,vb6,¶)öa¶aÈ6)öa¶+6)öaH6a¶-6+È
6*¶+v`¶`ˆ6o¶)öã6ã6aŠIËWKˆÉÛ[™WÛ›ÝÝš\Ú]Y	Ë	ö+¶-È6*¶+¶-vã6-x #6ã6)ö`v*¶aÈ6*6)ö,¶+öã6+È6a¶-6+ÉËWKˆÉÙÜ×ÛÙ™‰Ë	ö+¶)öavb6-8 #6ªv,v+öaˆÔÈ6+ö,H6,ö)ö.v)ö*ˆ6ªv)ö,vã	ËKWKˆÉÝœ—ÛÛ‰Ë	ö,vb6-6a¸ #6ªv,v+öaˆ6`vã6a6*¶,v-6ªvaˆ
”ŠIË‹WKˆÉÚ[˜ÛÛ\]WÜ™\Ü	Ë	ö*6)ö,¶+öã6+È6*ö*6*¸ #6-6+öaÈ6b6a6ã6a¶)öav.v*¶*6,H
6«ö,¶)ö,v-6a¶)ö`¶-JIËËWKˆNÂˆ›Ü™XXÚ
	ÙYY\È	ÊHŽŽœ[Š’S”ÑT•QÓ“Ô‘HS•ÈØÛÜ™WÜ[\Ê[WÚÙ^K]K˜\ÙWÜÚ[Ë\×Û™YØ]]™JHSQTÊËËËÊH‹	ÊNÂˆBˆ	›ØÏJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH›ÛWÜØÛÜ™WØÛÙY™šXÚY[ÈŠVÉÛ‰×OÏÌ
NÂˆYŠI›ØÊ^Âˆ›Ü™XXÚ
ÉÛ[™WÜÝ\\š\ÛÜ‰ÏOŒK	Û[ÝÜ—Ü]›Û	ÏOŒK	Ý™ZXÛWÜ]›Û	ÏOŒK	Ü™\ÚY[Ú[œÜXÝÜ‰ÏOŒK	ØÚYY—Ú[œÜXÝÜ‰ÏOŒKŒ—H\È	šÏO‰ÛÊBˆŽŽœ[Š’S”ÑT•QÓ“Ô‘HS•È›ÛWÜØÛÜ™WØÛÙY™šXÚY[Ê›ÛWÚÙ^KÛÙY™šXÚY[
HSQTÊËÊH‹ÉšË	Û×JNÂˆBŸB™[˜Ý[ÛˆÝŒNMWÜ[\Ê
^ÈÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÈ	OV×NÈ›Ü™XXÚ
ŽŽ˜[
”ÑSPÕ
ˆ”“ÓHØÛÜ™WÜ[\ÈŠH\È	ŠH	VÉ–ÉÜ[WÚÙ^I×WOIŽÈ™]\›ˆ	NÈB™[˜Ý[ÛˆÝŒNMWÜ›ÛWØÛÙY™šXÚY[
	›ÛRÙ^J^ÈÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÈ	QŽŽ›Û™J”ÑSPÕÛÙY™šXÚY[”“ÓH›ÛWÜØÛÜ™WØÛÙY™šXÚY[ÈÒT‘H›ÛWÚÙ^OOÈ‹É›ÛRÙ^WJNÈ™]\›ˆ	Ê›Ø]
I–ÉØÛÙY™šXÚY[	×NŒKŒÈB™[˜Ý[ÛˆÝŒNMWÛ[™WØÛÙY™šXÚY[ÛX\
	[™RYÊ^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÈYŠI[™RYÊH™]\›ˆ×NÂˆ	OZ[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	[™RYÊK	ÏÉÊJNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕ[™WÚYÛÙY™šXÚY[”“ÓH[™WÜØÛÜ™WØÛÙY™šXÚY[ÈÒT‘H[™WÚYSˆ
	JH‹	[™RYÊNÂˆ	OV×NÈ›Ü™XXÚ
	›ÝÜÈ\È	ŠH	VÊ[
I–ÉÛ[™WÚY	×WOJ›Ø]
I–ÉØÛÙY™šXÚY[	×NÈ™]\›ˆ	NÂŸB™[˜Ý[ÛˆÝŒNMWØ\WÙZ[WÜØÛÜš[™Ê	K	XÝ	Y™‹	ÙZYÚY
^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	ZYJ[
IVÉÚY	×NÈ	Ù^OY]J	ÖK[KY	ÊNÈ	[\ÏWÝŒNMWÜ[\Ê
NÈ	›ÛRÙ^OIY™–ÉÜ›ÛWÚÙ^I×OÏÉÛÝ\‰ÎÂˆ	›ÛPÛÏWÝŒNMWÜ›ÛWØÛÙY™šXÚY[
	›ÛRÙ^JNÂˆ	[™RYÏIXÝÉÛ[™\É×OÎ–×NÈ	[™PÛÓX\WÝŒNMWÛ[™WØÛÙY™šXÚY[ÛX\
	[™RYÊNÂˆ	]™Ó[™PÛÏI[™RYÏØ\œ˜^WÜÝ[J\œ˜^WÛX\
›Š	Y
OO‰[™PÛÓX\Ê[
IYOÏÌKŒ	[™RYÊJKØÛÝ[
	[™RYÊNŒKŒÂˆ	\ÜÚYÛ™YXÛÝ[
	[™RYÊNÈ	š\Ú]ÏJ[
J	XÝÉÜ˜]É×VÉÝš\Ú]YÛ[™\É×OÏÌ
NÈ	˜[YJ[
J	XÝÉÜ˜]É×VÉÝ˜[Y]YÛ[™\É×OÏÌ
NÂˆ	ÜÓÙ™J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH\Ù\—ØXÝ]š]HÒT‘H\Ù\—ÚYOÈS‘Ú[™IÙÜ×ÛÙ™‰ÈS‘UJ]
OOÈ‹ÉZY	Ù^WJVÉÛ‰×OÏÌ
NÂˆ	œ“ÛJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHœ—Ù]™[ÈÒT‘H\Ù\—ÚYOÈS‘Ý]OLHS‘UJÜ™X]YØ]
OOÈ‹ÉZY	Ù^WJVÉÛ‰×OÏÌ
NÂˆ	ÛÝ[ÏVÂˆ	Ø][™[˜ÙWÜ™YÚ\Ý˜][Û‰ÏO‰XÝÉØÛÝ[É×VÉÙš]™\—Ø][™[˜ÙWÜ\˜Ù[	×OÏÌˆ	ØÚXÚÛ\ÝÜÝX›Z\ÜÚ[Û‰ÏO‰XÝÉØÛÝ[É×VÉÝ™ZXÛWØÚXÚÛ\ÝÜ\˜Ù[	×OÏÌˆ	Û›ÝXÙWÚ\ÜÝYY	ÏO‰XÝÉÜ˜]É×VÉÛ›ÝXÙ\É×OÏÌˆ	ÜÝ×Ü™\Ü	ÏO‰š\Ú]Ëˆ	Û[™WÝš\Ú]Ý˜[Y]Y	ÏO‰˜[Yˆ	ÛZ\ÜÚ[Û—ØÛÛ\]Y	ÏOŠ	Y™–ÉÛZ\ÜÚ[Û‰×I‰‰ÙZYÚYNL
OÌNŒˆ	ÛZ\ÜÚ[Û—Ú[˜ÛÛ\]IÏOŠ	Y™–ÉÛZ\ÜÚ[Û‰×I‰‰ÙZYÚYL
OÌNŒˆ	Û[™WÛ›ÝÝš\Ú]Y	ÏO›X^
	\ÜÚYÛ™YIš\Ú]ÊKˆ	ÙÜ×ÛÙ™‰ÏO‰ÜÓÙ™‹ˆ	Ýœ—ÛÛ‰ÏO‰œ“Û‹ˆ	Ú[˜ÛÛ\]WÜ™\Ü	ÏO›X^
	š\Ú]ËI˜[Y
KˆNÂˆ›Ü™XXÚ
	ÛÝ[È\È	šÏO‰Û
^Âˆ	[OI[\ÖÉš×OÏÛ[ÈYŠI[_J[
I[VÉÚ\×ØXÝ]™I×JHÛÛ[YNÂˆ	˜\ÙOJ›Ø]
I[VÉØ˜\ÙWÜÚ[É×NÈ	™YÏJ[
I[VÉÚ\×Û™YØ]]™I×NÂˆ	Ú[Ï\›Ý[™
	˜\ÙJ‰›ÛPÛÊ‰]™Ó[™PÛÊŠ›Ø]
IÛŠNÈYŠ	™YÊH	Ú[ÏKXXœÊ	Ú[ÊNÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—ÜØÛÜ™WÙZ[J\Ù\—ÚYØÛÜ™WÙ]K[WÚÙ^K›ÛWÚÙ^KÛÝ[˜\ÙWÜÚ[Ë›ÛWØÛÙY™šXÚY[[™WØÛÙY™šXÚY[Ú[ÊBˆSQTÊËËËËËËËËÊBˆÓˆTPÐUHÑVHTUH›ÛWÚÙ^OUSQTÊ›ÛWÚÙ^JKˆÛÝ[RQŠ\×ØY\ÝYLKÛÝ[SQTÊÛÝ[
JKˆ˜\ÙWÜÚ[ÏRQŠ\×ØY\ÝYLK˜\ÙWÜÚ[ËSQTÊ˜\ÙWÜÚ[ÊJKˆ›ÛWØÛÙY™šXÚY[RQŠ\×ØY\ÝYLK›ÛWØÛÙY™šXÚY[SQTÊ›ÛWØÛÙY™šXÚY[
JKˆ[™WØÛÙY™šXÚY[RQŠ\×ØY\ÝYLK[™WØÛÙY™šXÚY[SQTÊ[™WØÛÙY™šXÚY[
JKˆÚ[ÏRQŠ\×ØY\ÝYLKÚ[ËSQTÊÚ[ÊJH‹ˆÉZY	Ù^K	šË	›ÛRÙ^K	Û	˜\ÙK	›ÛPÛË	]™Ó[™PÛË	Ú[×JNÂˆBŸB‚œ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÜØÛÜ™K\[\ÉË[˜Ý[ÛŠ		‹	J^È™]\›ˆÉÚ][\ÉÏO˜\œ˜^WÝ˜[Y\ÊÝŒNMWÜ[\Ê
JWNÈK˜[ÙKQRSŠNÂœ›Ý]J	ÔU	Ë	ËØ\KØYZ[‹ÜØÛÜ™K\[\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ›Ü™XXÚ

	–ÉÚ][\É×OÏÖ×JH\È	]
^ÂˆYŠ[\J	]ÉÜ[WÚÙ^I×JJHÛÛ[YNÂˆŽŽœ[Š•TUHØÛÜ™WÜ[\ÈÑU˜\ÙWÜÚ[ÏOË\×ØXÝ]™OOÈÒT‘H[WÚÙ^OOÈ‹ˆÊ›Ø]
J	]ÉØ˜\ÙWÜÚ[É×OÏÌJKY[\J	]ÉÚ\×ØXÝ]™I×JOÌNŒ
Ýš[™ÊI]ÉÜ[WÚÙ^I×WJNÂˆBˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü›ÛK\ØÛÜ™KXÛÙY™šXÚY[ÉË[˜Ý[ÛŠ		‹	J^ÈÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÈ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕ
ˆ”“ÓH›ÛWÜØÛÜ™WØÛÙY™šXÚY[ÈÔ‘Tˆ–H›ÛWÚÙ^HŠWNÈK˜[ÙKQRSŠNÂœ›Ý]J	ÔU	Ë	ËØ\KØYZ[‹Ü›ÛK\ØÛÜ™KXÛÙY™šXÚY[ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ›Ü™XXÚ

	–ÉÚ][\É×OÏÖ×JH\È	]
^ÂˆYŠ[\J	]ÉÜ›ÛWÚÙ^I×JJHÛÛ[YNÂˆŽŽœ[Š’S”ÑT•S•È›ÛWÜØÛÜ™WØÛÙY™šXÚY[Ê›ÛWÚÙ^KÛÙY™šXÚY[
HSQTÊËÊHÓˆTPÐUHÑVHTUHÛÙY™šXÚY[USQTÊÛÙY™šXÚY[
H‹ˆÊÝš[™ÊI]ÉÜ›ÛWÚÙ^I×K
›Ø]
J	]ÉØÛÙY™šXÚY[	×OÏÌJWJNÂˆBˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Û[™K\ØÛÜ™KXÛÙY™šXÚY[ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕšY[™WÚY˜ÛÙK›ÜšYÚ[‹™\Ý[˜][Û‹ÓÐSTÐÑJË˜ÛÙY™šXÚY[JHÛÙY™šXÚY[Ë››ÝBˆ”“ÓH[™\ØQ•“ÒSˆ[™WÜØÛÜ™WØÛÙY™šXÚY[ÈÈÓˆË›[™WÚY[šYÔ‘Tˆ–H˜ÛÙHŠWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔU	Ë	ËØ\KØYZ[‹Û[™K\ØÛÜ™KXÛÙY™šXÚY[ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ›Ü™XXÚ

	–ÉÚ][\É×OÏÖ×JH\È	]
^ÂˆYŠ[\J	]ÉÛ[™WÚY	×JJHÛÛ[YNÂˆŽŽœ[Š’S”ÑT•S•È[™WÜØÛÜ™WØÛÙY™šXÚY[Ê[™WÚYÛÙY™šXÚY[›ÝJHSQTÊËËÊHÓˆTPÐUHÑVHTUHÛÙY™šXÚY[USQTÊÛÙY™šXÚY[
K›ÝOUSQTÊ›ÝJH‹ˆÊ[
I]ÉÛ[™WÚY	×K
›Ø]
J	]ÉØÛÙY™šXÚY[	×OÏÌJK	]ÉÛ›ÝI×OÏÛ[JNÂˆBˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÜØÛÜ™KYZ[IË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	]OWÝŒNLWÛ›Ü›WÙ]J	ÑÑUÉÙ]I×OÏÛ[]J	ÖK[KY	ÊJNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕËŠ‹’SJÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJJH\Ù\—Û˜[YK‹]H›ÛWÝ]Bˆ”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÈ“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšY\Ë\Ù\—ÚYS‘\Ëš\×ØXÝ]™OLHQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]\Ëœ›ÛWÚYÒT‘HËœØÛÜ™WÙ]OOÈÔ‘Tˆ–HË\Ù\—ÚY‹É]WJNÂˆ	žU\Ù\V×NÂˆ›Ü™XXÚ
	›ÝÜÈ\È	Š^È	ZYJ[
I–ÉÝ\Ù\—ÚY	×NÂˆYŠZ\ÜÙ]
	žU\Ù\–ÉZYJJH	žU\Ù\–ÉZYOVÉÝ\Ù\—ÚY	ÏO‰ZY	Ý\Ù\—Û˜[YIÏO‰–ÉÝ\Ù\—Û˜[YI×K	Ü›ÛWÝ]IÏO‰–ÉÜ›ÛWÝ]I×K	Ü›ÛWÚÙ^IÏO‰–ÉÜ›ÛWÚÙ^I×K	ÝÝ[ÜÚ[ÉÏOŒ	Ú][\ÉÏO–×WNÂˆ	žU\Ù\–ÉZYVÉÝÝ[ÜÚ[É×JÏJ›Ø]
I–ÉÜÚ[É×NÈ	žU\Ù\–ÉZYVÉÚ][\É×V×OIŽÂˆBˆ™]\›ˆÉÙ]IÏO‰]K	Ú][\ÉÏO˜\œ˜^WÝ˜[Y\Ê	žU\Ù\ŠWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ÜØÛÜ™KYZ[KØY\Ý	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	ZYJ[
J	–ÉÝ\Ù\—ÚY	×OÏÌ
NÈ	]O]š[J
Ýš[™ÊJ	–ÉÜØÛÜ™WÙ]I×OÏÉÉÊJNÈ	šÏ]š[J
Ýš[™ÊJ	–ÉÜ[WÚÙ^I×OÏÉÉÊJNÂˆ	YZ\ÜÙ]
	–ÉØY\ÝYÜÚ[É×JOÊ›Ø]
I–ÉØY\ÝYÜÚ[É×N›[È	™X\ÛÛ]š[J
Ýš[™ÊJ	–ÉÜ™X\ÛÛ‰×OÏÉÉÊJNÂˆYŠIZYI]_IšÊHŽ™\œ›ÜŠ	ö)ö-öa6)ö.v)ö*ˆ6a¶)ö`¶-H6)ö,ö*‰Ë
NÂˆYŠ	YOO[[
HŽ™\œ›ÜŠ	öav`¶+ö)ö,H6+6+öã6+È6)öav*¶ã6)ö,ˆ6,v)È6b6)ö,v+È6ªva¶ã6+ÉË
NÂˆYŠ	™X\ÛÛOOIÉÊHŽ™\œ›ÜŠ	ö*6,v)öã6aö,H6*¶.v+öã6a6#6+öa6ã6a
6*¶b6-¶ã6+H6*6)ö,¶*6ã6a¶ã
H6)öa6,¶)öavã6)ö,ö*‰Ë
NÂˆ	›ÝÏQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÒT‘H\Ù\—ÚYOÈS‘ØÛÜ™WÙ]OOÈS‘[WÚÙ^OOÈ‹ÉZY	]K	š×JNÂˆYŠI›ÝÊHŽ™\œ›ÜŠ	ö,v+öã6`H6)öav*¶ã6)ö,ˆ6avb6,v+È6a¶.6,H6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆ	ÜšYÚ[˜[J›Ø]
I›ÝÖÉÜÚ[É×NÂˆŽŽœ[Š•TUHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÑUÚ[ÏOË\×ØY\ÝYLKY\ÝY[Ü™X\ÛÛOÈÒT‘H\Ù\—ÚYOÈS‘ØÛÜ™WÙ]OOÈS‘[WÚÙ^OOÈ‹ˆÉY‹	™X\ÛÛ‹	ZY	]K	š×JNÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—ÜØÛÜ™WØY\ÝY[Ê\Ù\—ÚYØÛÜ™WÙ]K[WÚÙ^KÜšYÚ[˜[ÜÚ[ËY\ÝYÜÚ[Ë™X\ÛÛ‹Y\ÝYØžJHSQTÊËËËËËËÊH‹ˆÉZY	]K	šË	ÜšYÚ[˜[	Y‹	™X\ÛÛ‹
[
IVÉÚY	×WJNÂˆž^ÈYŠÛ\Ü×Ù^\ÝÊ	Ô\Ú	ÊJH\ÚŽ››ÝYžJÉZYK	ü'äçH6*6)ö,¶*6ã6a¶ã6)öav*¶ã6)ö,‰Ëˆ¶)öav*¶ã6)ö,ˆ6avb6,v+È0ªÈ‹Š	›ÝÖÉÜ[WÚÙ^I×JKˆ°®È6+ö,H6*¶)ö,vã6+ˆ	]H6)ö,ˆ‹œ›Ý[™
	ÜšYÚ[˜[JKˆˆ6*6aÈ‹œ›Ý[™
	Y‹JKˆˆ6)ö-va6)ö+H6-6+Ëˆ6+öa6ã6aˆ	™X\ÛÛˆ‹ˆÉÝ\IÏO‰ÛZ\ÜÚ[Û—ÜØÛÜ™WØY\ÝY	×JNÈXØ]Ú
›ÝØX›H	J^ßBˆ™]\›ˆÉÛÚÉÏOYK	ÛÜšYÚ[˜[ÜÚ[ÉÏO‰ÜšYÚ[˜[	ØY\ÝYÜÚ[ÉÏO‰Y—NÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÜØÛÜ™KYZ[KØY\ÝY[ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	ZYIÑÑUÉÝ\Ù\—ÚY	×OÏÛ[Âˆ	Ú\™OIZYÈ•ÒT‘HK\Ù\—ÚYOÈŽˆˆŽÈ	\™ÜÏIZYÖÊ[
IZYN–×NÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕKŠ‹’SJÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJJH\Ù\—Û˜[YKˆ’SJÓÓÐU
ÓÐSTÐÑJX‹™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJX‹›\ÝÛ˜[YK	ÉÊJJHY\ÝYØžWÛ˜[YBˆ”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WØY\ÝY[ÈH“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšYXK\Ù\—ÚYS‘\Ëš\×ØXÝ]™OLHQ•“ÒSˆ\Ù\œÈXˆÓˆX‹šYXK˜Y\ÝYØžBˆ	Ú\™HÔ‘Tˆ–HK˜Y\ÝYØ]TÐÈSRUŒ‹	\™ÜÊWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KÜØÛÜ™KÝÙ^IË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	Ù^OY]J	ÖK[KY	ÊNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕ[WÚÙ^KÛÝ[Ú[È”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÒT‘H\Ù\—ÚYOÈS‘ØÛÜ™WÙ]OOÈ‹Ê[
IVÉÚY	×K	Ù^WJNÂˆ	Ý[X\œ˜^WÜÝ[J\œ˜^WØÛÛ[[Š	›ÝÜË	ÜÚ[ÉÊJNÂˆ™]\›ˆÉÙ]IÏO‰Ù^K	ÝÝ[ÜÚ[ÉÏOœ›Ý[™
	Ý[ŠK	Ú][\ÉÏO‰›ÝÜ×NÂŸJNÂ‚‹ÊˆOOOOOOOOOOOOOOOOHŒNMŽˆ6+ö)ö-6*6b6,v+È6)ö+¶*¶-v)ö-vã6aö,H6,öav*ˆ
6`v)ö,ˆ6í6.vava6ã6)ö*ˆ6avã6+ö)öa¶ã
HOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÝŒNM—Ý\Ù\—ØœšYYŠ	ZY
^Âˆ	OQŽŽ›Û™J”ÑSPÕ\ËšY’SJÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJJH˜[YK\Ëœ›ÛWÚY‹]H›ÛWÝ]Bˆ”“ÓH\Ù\œÈ\ÈQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]\Ëœ›ÛWÚYÒT‘H\ËšYOÈ‹Ê[
IZYJNÂˆ™]\›ˆ	NÂŸB™[˜Ý[ÛˆÝŒNM—ÙZ[WÜÛ˜\ÚÝ
	ZY
^Âˆ	Ù^OY]J	ÖK[KY	ÊNÂˆ	OVÉÚY	ÏOŠ[
IZYNÂˆ	›ÛRÙ^OWÝŒNLWÜ›ÛWÚÙ^J	ZY
NÂˆ	Y™WÝŒNLWÙY™™XÝ]™WÛZ\ÜÚ[ÛŠ	K	ÙZ[IÊNÂˆ	XÝWÝŒNLWØXÝX[ÛY]šXÜÊ	JNÂˆ	ÙZYÚÝ[OLŒÈ	ØÛÜ™TÝ[OLŒÈ	\™Ù]ÓÝ]V×NÂˆ›Ü™XXÚ

	Y™–ÉÝ\™Ù]É×OÎ–×JH\È	
^Âˆ	ZÏIÉÛY]šX×ÚÙ^I×NÈ	XÝX[IXÝÉØÛÝ[É×VÉZ×OÏÌÈ	[IXÝÉÙ[›ÛZ[˜]ÜœÉ×VÉZ×OÏÌÂˆ	XÝX[\˜Ù[J	ZÏOOIÙ[™ÜÚYÜ™\Ü	ÊOÊ	XÝX[ÌLŒ
N—ÝŒNLWÜÝ
	XÝX[	[ŠNÂˆ	\™Ù]J›Ø]
J	ÉÝ\™Ù]Ü\˜Ù[	×OÏÌ
NÈ	XÚY]™[Y[I\™Ù]ŒÛZ[ŠL	XÝX[\˜Ù[É\™Ù]
ŒL
NŒLÂˆ	ÏJ›Ø]
J	ÉÝÙZYÚ	×OÏÌJNÈ	ÙZYÚÝ[JÏIÎÈ	ØÛÜ™TÝ[JÏIXÚY]™[Y[
‰ÎÂˆ	\™Ù]ÓÝ]×OVÉÛY]šX×ÚÙ^IÏO‰ZË	Ý\™Ù]Ü\˜Ù[	ÏO‰\™Ù]	ØXÝX[Ü\˜Ù[	ÏO‰XÝX[\˜Ù[	ØXÚY]™[Y[Ü\˜Ù[	ÏOœ›Ý[™
	XÚY]™[Y[JK	ÝÙZYÚ	ÏO‰Ë	Ú\×Ü™\]Z\™Y	ÏOˆY[\J	ÉÚ\×Ü™\]Z\™Y	×JWNÂˆBˆ	ÙZYÚYIÙZYÚÝ[OÜ›Ý[™
	ØÛÜ™TÝ[KÉÙZYÚÝ[JŒL
KÌLŒŒÂˆ	Ú[ÏJ›Ø]
JŽŽ›Û™J”ÑSPÕÓÐSTÐÑJÕSJÚ[ÊK
HÈ”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÒT‘H\Ù\—ÚYOÈS‘ØÛÜ™WÙ]OOÈ‹Ê[
IZY	Ù^WJVÉÜÉ×OÏÌ
NÂˆ™]\›ˆÉÝ\Ù\—ÚY	ÏOŠ[
IZY	Ü›ÛWÚÙ^IÏO‰›ÛRÙ^K	Ú\×ÛZ\ÜÚ[Û‰ÏOˆHIY™–ÉÛZ\ÜÚ[Û‰×K	ÛZ\ÜÚ[Û—ÜÛÝ\˜ÙIÏO‰Y™–ÉÜÛÝ\˜ÙI×Kˆ	Ø\ÜÚYÛ™YÛ[™\ÉÏO˜ÛÝ[
	XÝÉÛ[™\É×JK	Ýš\Ú]YÛ[™\ÉÏOŠ[
J	XÝÉÜ˜]É×VÉÝš\Ú]YÛ[™\É×OÏÌ
K	Ý˜[Y]YÛ[™\ÉÏOŠ[
J	XÝÉÜ˜]É×VÉÝ˜[Y]YÛ[™\É×OÏÌ
Kˆ	ÝÙZYÚYØXÚY]™[Y[	ÏO‰ÙZYÚY	Ý\™Ù]ÉÏO‰\™Ù]ÓÝ]	ÜØÛÜ™WÝÙ^IÏOœ›Ý[™
	Ú[ËŠWNÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KÜ›ÛKY\Ú›Ø\™	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÈÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	ZYJ[
IVÉÚY	×NÈ	›ÛRÙ^OWÝŒNLWÜ›ÛWÚÙ^J	ZY
NÂˆ	YOWÝŒNM—Ý\Ù\—ØœšYYŠ	ZY
NÂˆ	Û˜\WÝŒNM—ÙZ[WÜÛ˜\ÚÝ
	ZY
NÂˆ	˜U\OH’”ÓÓ—ÕS”USÕJ”ÓÓ—ÑVPÕ
]K	É\IÊJHŽÂˆ	[œ™XYJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH›ÝYšXØ][ÛœÈÒT‘H\Ù\—ÚYOÈS‘\×Ü™XYLS‘	˜U\HSˆ
	ÜÝ][Û—Ù^]	Ë	ÜÝ][Û—Ù[\‰Ë	Ýœ—ÛÛ‰Ë	ÙÜ×ÛÙ™‰Ë	Ø][™[˜ÙWØÚXÚÚ[‰Ë	Ø][™[˜ÙWØÚXÚÛÝ]	ÊH‹ÉZYJVÉÛ‰×OÏÌ
NÂˆ	Ý]VÉÜ›ÛWÚÙ^IÏO‰›ÛRÙ^K	Ü›ÛWÝ]IÏO‰YVÉÜ›ÛWÝ]I×OÏÉÉË	ÛYIÏO‰Û˜\
ÖÉÛ˜[YIÏO‰YVÉÛ˜[YI×OÏÉÉ×K	Ý[œ™XYØ[\ÉÏO‰[œ™XY	ÜÝX›Ü™[˜]\ÉÏO›[NÂˆYŠ	›ÛRÙ^OOOIØÚYY—Ú[œÜXÝÜ‰Ê^Âˆ	ÝX’YÏWÝŒNLWÜÝX›Ü™[˜]WÚYÊ	ZY
NÂˆ	›ÝÜÏV×NÂˆ›Ü™XXÚ
	ÝX’YÈ\È	ÚY
^Âˆ	ÚÏWÝŒNLWÜ›ÛWÚÙ^J	ÚY
NÂˆYŠZ[—Ø\œ˜^J	ÚËÉÛ[™WÜÝ\\š\ÛÜ‰Ë	Û[ÝÜ—Ü]›Û	Ë	Ý™ZXÛWÜ]›Û	Ë	Ü™\ÚY[Ú[œÜXÝÜ‰×KYJJHÛÛ[YNÂˆ	œšYYWÝŒNM—Ý\Ù\—ØœšYYŠ	ÚY
NÈ	ÏWÝŒNM—ÙZ[WÜÛ˜\ÚÝ
	ÚY
NÂˆ	›ÝÜÖ×OIÊÖÉÛ˜[YIÏO‰œšYY–ÉÛ˜[YI×OÏÉÉË	Ü›ÛWÝ]IÏO‰œšYY–ÉÜ›ÛWÝ]I×OÏÉÉ×NÂˆBˆ\ÛÜ
	›ÝÜË›Š	K	ŠOO‰VÉÝÙZYÚYØXÚY]™[Y[	×OO‰–ÉÝÙZYÚYØXÚY]™[Y[	×JNÂˆ	Ý]ÉÜÝX›Ü™[˜]\É×OVÉÝÝ[	ÏO˜ÛÝ[
	›ÝÜÊK	ÝÙXZÉÏO˜\œ˜^WÝ˜[Y\Ê\œ˜^WÙš[\Š	›ÝÜË›Š	ŠOO‰–ÉÝÙZYÚYØXÚY]™[Y[	×OL
JK	Ø[	ÏO‰›ÝÜ×NÂˆBˆ™]\›ˆ	Ý]ÂŸJNÂ™[˜Ý[ÛˆÝŒNM—ÙšY[Ý\Ù\œ×ÜÛ˜\ÚÝ
	]J^Âˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕ\ËšY’SJÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJJH˜[YK‹]H›ÛWÝ]Bˆ”“ÓH\Ù\œÈ\ÈQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]\Ëœ›ÛWÚYÒT‘H\Ëš\×ØXÝ]™OLHS‘VTÕÊÑSPÕH”“ÓH\Ù\—Û[™\È[ÒT‘H[\Ù\—ÚY]\ËšY
HŠNÂˆ	Ý]V×NÂˆ›Ü™XXÚ
	›ÝÜÈ\È	Š^Âˆž^Âˆ	ZYJ[
I–ÉÚY	×NÈ	šÏWÝŒNLWÜ›ÛWÚÙ^J	ZY
NÂˆYŠZ[—Ø\œ˜^J	šËÉÛ[™WÜÝ\\š\ÛÜ‰Ë	Û[ÝÜ—Ü]›Û	Ë	Ý™ZXÛWÜ]›Û	Ë	Ü™\ÚY[Ú[œÜXÝÜ‰Ë	ØÚYY—Ú[œÜXÝÜ‰×KYJJHÛÛ[YNÂˆYŠ	]OOOY]J	ÖK[KY	ÊJH	ÏWÝŒNM—ÙZ[WÜÛ˜\ÚÝ
	ZY
NÂˆ[ÙHÂˆ	QŽŽ›Û™J”ÑSPÕÙZYÚYØXÚY]™[Y[”“ÓHZ\ÜÚ[Û—ÙZ[WÜ›ÙÜ™\ÜÈÒT‘H\Ù\—ÚYOÈS‘›ÙÜ™\Ü×Ù]OOÈ‹ÉZY	]WJNÂˆ	ÏJ›Ø]
JŽŽ›Û™J”ÑSPÕÓÐSTÐÑJÕSJÚ[ÊK
HÈ”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÒT‘H\Ù\—ÚYOÈS‘ØÛÜ™WÙ]OOÈ‹ÉZY	]WJVÉÜÉ×OÏÌ
NÂˆ	ÏVÉÝÙZYÚYØXÚY]™[Y[	ÏO‰Ê›Ø]
I–ÉÝÙZYÚYØXÚY]™[Y[	×NŒ	ÜØÛÜ™WÝÙ^IÏOœ›Ý[™
	ËŠK	Ú\×ÛZ\ÜÚ[Û‰ÏOˆHI‹	Ø\ÜÚYÛ™YÛ[™\ÉÏOŒ	Ýš\Ú]YÛ[™\ÉÏOŒ	Ý˜[Y]YÛ[™\ÉÏOŒNÂˆBˆ	Ý]×OIÊÖÉÝ\Ù\—ÚY	ÏO‰ZY	Û˜[YIÏO‰–ÉÛ˜[YI×K	Ü›ÛWÚÙ^IÏO‰šË	Ü›ÛWÝ]IÏO‰–ÉÜ›ÛWÝ]I×WNÂˆHØ]Ú
›ÝØX›H	JHÂˆ\œ›Ü—ÛÙÊ	×ÝŒNM—ÙšY[Ý\Ù\œ×ÜÛ˜\ÚÝÚÚ\Y\Ù\ˆ	ËŠ	–ÉÚY	×OÏÉÏÉÊK‰Îˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÂˆBˆBˆ™]\›ˆ	Ý]ÂŸB™[˜Ý[ÛˆÝŒNM—Ü›ÛWÙÜ›Ý\ÜÝ[[X\žJ	]J^Âˆ	žT›ÛOV×NÂˆ›Ü™XXÚ
ÝŒNM—ÙšY[Ý\Ù\œ×ÜÛ˜\ÚÝ
	]JH\È	Ê^Âˆ	šÏIÖÉÜ›ÛWÚÙ^I×NÂˆYŠZ\ÜÙ]
	žT›ÛVÉš×JJH	žT›ÛVÉš×OVÉÜ›ÛWÚÙ^IÏO‰šË	ØÛÝ[	ÏOŒ	Ø]™×ØXÚY]™[Y[	ÏOŒ	ÝÝ[ÜØÛÜ™IÏOŒ	ÜÝ[WØXÚ	ÏOŒNÂˆ	žT›ÛVÉš×VÉØÛÝ[	×JÊÎÈ	žT›ÛVÉš×VÉÜÝ[WØXÚ	×JÏJ›Ø]
IÖÉÝÙZYÚYØXÚY]™[Y[	×NÈ	žT›ÛVÉš×VÉÝÝ[ÜØÛÜ™I×JÏJ›Ø]
IÖÉÜØÛÜ™WÝÙ^I×NÂˆBˆ›Ü™XXÚ
	žT›ÛH\È	‰Ê^È	ÖÉØ]™×ØXÚY]™[Y[	×OIÖÉØÛÝ[	×OÜ›Ý[™
	ÖÉÜÝ[WØXÚ	×KÉÖÉØÛÝ[	×KJNŒÈ[œÙ]
	ÖÉÜÝ[WØXÚ	×JNÈBˆ™]\›ˆ\œ˜^WÝ˜[Y\Ê	žT›ÛJNÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ü›ÛKY\Ú›Ø\™\Ý[[X\žIË[˜Ý[ÛŠ		‹	J^ÂˆžHÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÈÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	]OWÝŒNLWÛ›Ü›WÙ]J	ÑÑUÉÙ]I×OÏÛ[]J	ÖK[KY	ÊJNÂˆ™]\›ˆÉÙ]IÏO‰]K	Ú][\ÉÏO—ÝŒNM—Ü›ÛWÙÜ›Ý\ÜÝ[[X\žJ	]JWNÂˆHØ]Ú
›ÝØX›H	JHÂˆ\œ›Ü—ÛÙÊ	Ü›ÛKY\Ú›Ø\™\Ý[[X\žH\œ›ÜŽˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÂˆŽšœÛÛŠÉÙ\œ›Ü‰ÏO‰ö+¶-ö)öã6+ö)ö+¶a6ã6,ö,vb6,IË	Ù]Z[	ÏO‰KO™Ù]Y\ÜØYÙJ
K	Û[™IÏO‰KO™Ù][™J
K	Ùš[IÏO˜˜\Ù[˜[YJ	KO™Ù]š[J
JWKL
NÂˆBŸK˜[ÙKQRSŠNÂ‚‚‚‹ÊˆOOOOOOOOOOOOOOOOHŒŒLÎˆTH6o¶)öã6+ö)ö,H6.vava6ã6)ö*ˆ6avã6+ö)öa¶ã6*6,v)öã6)öoˆOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÝŒŒL×Ù[\WÛZ\ÜÚ[Û—Ü^[ØY
	K	\œ›ÜIÉÊ^Âˆ	ZYJ[
J	VÉÚY	×OÏÌ
NÈ	šÏIÛÝ\‰ÎÂˆž^ÉšÏWÝŒNLWÜ›ÛWÚÙ^J	ZY
NßXØ]Ú
›ÝØX›H	J^ßBˆ™]\›ˆÉÜÛÝ\˜ÙIÏO‰Û›Û™IË	Ü›ÛWÚÙ^IÏO‰šË	ÛZ\ÜÚ[Û‰ÏO›[	Ø\ÜÚYÛ™YÛ[™\ÉÏOŒ	Ý\™Ù]ÉÏO–×Kˆ	ØXÝX[ØÛÝ[ÉÏO–×K	Ù[›ÛZ[˜]ÜœÉÏO–×K	ÜÝ[[X\žIÏO–ÉÝÙZYÚYØXÚY]™[Y[	ÏOŒ	Ýš\Ú]YÛ[™\ÉÏOŒ	Ý˜[Y]YÛ[™\ÉÏOŒ	Ü™\Ù[ÝÝ[	ÏOŒKˆ	ÝØ\›š[™ÉÏO‰\œ›ÜÎ›[NÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KÛÜ\˜][ÛœËÛ^K[Z\ÜÚ[Û‰Ë[˜Ý[ÛŠ		‹	J^ÂˆžHÈ™]\›ˆÝŒNLWÛZ\ÜÚ[Û—Ü›ÙÜ™\ÜÊ	JNÈBˆØ]Ú
›ÝØX›H	J^ÂˆYŠY]ÙÙ^\ÝÊ	Ñ‰Ë	Ú\Õ˜[œÚY[™XY\œ›Ü‰ÊI‰‘ŽŽš\Õ˜[œÚY[™XY\œ›ÜŠ	JJ]›ÝÈ	NÂˆ\œ›Ü—ÛÙÊ	ÛÜ\˜][ÛœËÛ^K[Z\ÜÚ[ÛŽˆ	Ë™Ù]ØÛ\ÜÊ	JK‰È]	Ë˜˜\Ù[˜[YJ	KO™Ù]š[J
JK‰Î‰Ë‰KO™Ù][™J
JNÂˆŽšœÛÛŠÂˆ	Ù\œ›Ü‰ÏO‰ö+¶-ö)È6+ö,H6av+v)ö,ö*6aÈ6av(öavb6,vã6*ˆ6,vb6,¶)öa¶aÉËˆ	ØÛÙIÏO‰ÓRTÔÒSÓ—ÐÐSÕSUSÓ—ÑRSQ	Ëˆ	ÛY\ÜØYÙIÏO‰ö)ö-öa6)ö.v)ö*ˆ6av(öavb6,vã6*ˆ6,vb6,¶)öa¶aÈ6`¶)ö*6a6av+v)ö,ö*6aÈ6a¶ã6,ö*‹ˆ6a6-ö`v)öbÈ6+öb6*6)ö,vaÈ6*¶a6)ö-6ªva¶ã6+È6ã6)È6«ö,¶)ö,v-6+¶-ö)È6,v)È6*6,v)öã6o¶-6*¶ã6*6)öa¶ã6)ö,v,ö)öa6ªva¶ã6+Ë‰ÂˆKL
NÂˆBŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÛÜ\˜][ÛœËÝš\Ú]\›ÙÜ˜[IË[˜Ý[ÛŠ		‹	J^ÂˆžHÂˆÝŒŒM×Ýš\Ú]ÜØÚ[XJ
NÂˆ	›ÙÏWÝŒNLWÛZ\ÜÚ[Û—Ü›ÙÜ™\ÜÊ	JNÂˆ	[™RYÏX\œ˜^WÝ˜[Y\Ê\œ˜^WÝ[š\]YJ\œ˜^WÛX\
	Ú[˜[	Ë\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ[™WÚY”“ÓH\Ù\—Û[™\ÈÒT‘H\Ù\—ÚYOÈÔ‘Tˆ–H[™WÚY‹Ê[
IVÉÚY	×WJK	Û[™WÚY	ÊJJJNÂˆ	[™\ÏV×NÈ	\œ›ÜœÏV×NÂˆž^ÉÛ˜\ÚÝÏWÝŒNLWÛ[™WÜÛ˜\ÚÝÊ	[™RYË	VÉÚY	×JNßBˆØ]Ú
›ÝØX›H	J^ÂˆËÈ™]™\ˆ\›ˆHØ\XÚ]KÝ[Y[Ý]\œ›Üˆ[ÈH\œÝÙˆ\‹[[™HÔS‚ˆËÈHÛÛ\]Xš[]H˜[˜XÚÈ\È›Ý[™YÈZYÚ[™\È›ÜˆÝ\ˆ˜Z[\™\Ë‚ˆYˆ

Y]ÙÙ^\ÝÊ	Ñ‰Ë	Ú\Õ˜[œÚY[™XY\œ›Ü‰ÊI‰‘ŽŽš\Õ˜[œÚY[™XY\œ›ÜŠ	JJHÛÝ[
	[™RYÊOŽ
H›ÝÈ	NÂˆ	Û˜\ÚÝÏ[[Ù\œ›Ü—ÛÙÊ	Ýš\Ú]˜]Ú˜[˜XÚÎˆ	Ë™Ù]ØÛ\ÜÊ	JJNÂˆBˆ›Ü™XXÚ
	[™RYÈ\È	Y
^Âˆž^É[™\Ö×OIÛ˜\ÚÝÈOO[[ÉÛ˜\ÚÝÖÉYN—ÝŒNLWÛ[™WÜÛ˜\ÚÝ
	Y	VÉÚY	×JNßBˆØ]Ú
›ÝØX›H	J^ÂˆYŠY]ÙÙ^\ÝÊ	Ñ‰Ë	Ú\Õ˜[œÚY[™XY\œ›Ü‰ÊI‰‘ŽŽš\Õ˜[œÚY[™XY\œ›ÜŠ	JJ]›ÝÈ	NÂˆ	\œ›ÜœÖ×OVÉÛ[™WÚY	ÏO‰Y	ÛY\ÜØYÙIÏO‰ö)ö-öa6)ö.v)ö*ˆ6+¶-È6`¶)ö*6a6+ö,vã6)ö`v*ˆ6a¶ã6,ö*‹‰×NÙ\œ›Ü—ÛÙÊ	Ýš\Ú]Û˜\ÚÝ	Ë‰Y‰Îˆ	Ë™Ù]ØÛ\ÜÊ	JJNÂˆBˆBˆ™]\›ˆÉÛÚÉÏOYK	Û[ÙIÏO‰›ÙÖÉÜ›ÛWÚÙ^I×OÏ×ÝŒNLWÜ›ÛWÚÙ^J
[
IVÉÚY	×JK	Ù]IÏO™]J	ÖK[KY	ÊK	ÜÝ[[X\žIÏO‰›ÙÖÉÜÝ[[X\žI×OÏÖ×K	Ý\™Ù]ÉÏO‰›ÙÖÉÝ\™Ù]É×OÏÖ×K	Û[™\ÉÏO‰[™\Ë	Ø\ÜÚYÛ™YÛ[™\ÉÏO˜ÛÝ[
	[™RYÊK	Ü\X[Ù\œ›ÜœÉÏO‰\œ›Üœ×NÂˆHØ]Ú
›ÝØX›H	J^ÂˆYŠY]ÙÙ^\ÝÊ	Ñ‰Ë	Ú\Õ˜[œÚY[™XY\œ›Ü‰ÊI‰‘ŽŽš\Õ˜[œÚY[™XY\œ›ÜŠ	JJ]›ÝÈ	NÂˆ\œ›Ü—ÛÙÊ	ÛÜ\˜][ÛœËÝš\Ú]\›ÙÜ˜[Nˆ	Ë™Ù]ØÛ\ÜÊ	JK‰È]	Ë˜˜\Ù[˜[YJ	KO™Ù]š[J
JK‰Î‰Ë‰KO™Ù][™J
JNÂˆŽšœÛÛŠÉÙ\œ›Ü‰ÏO‰ö+¶-ö)È6+ö,H6+ö,vã6)ö`v*ˆ6*6,va¶)öavaÈ6*6)ö,¶+öã6+È6b6o¶b6-6-6+¶-ÉË	ØÛÙIÏO‰Õ’TÒUÔ“ÑÔSWÑRSQ	Ë	ÛY\ÜØYÙIÏO‰ö)ö-öa6)ö.v)ö*ˆ6*6,va¶)öavaÈ6*6)ö,¶+öã6+È6`¶)ö*6a6+ö,vã6)ö`v*ˆ6a¶ã6,ö*‹ˆ6+6,¶)¶ã6)ö*ˆ6+¶-ö)È6+ö,H6«ö,¶)ö,v-6,ö,vb6,H6*ö*6*ˆ6-6+Ë‰×KL
NÂˆBŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÛÜ\˜][ÛœËÛ^KY\Ú›Ø\™	Ë[˜Ý[ÛŠ		‹	J^ÂˆžHÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÈÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	ZYJ[
IVÉÚY	×NÈ	›ÛRÙ^OWÝŒNLWÜ›ÛWÚÙ^J	ZY
NÈ	YOWÝŒNM—Ý\Ù\—ØœšYYŠ	ZY
NÈ	Û˜\WÝŒNM—ÙZ[WÜÛ˜\ÚÝ
	ZY
NÂˆ	[œ™XYLÂˆž^É[œ™XYJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH›ÝYšXØ][ÛœÈÒT‘H\Ù\—ÚYOÈS‘\×Ü™XYLS‘
]HRÑH	É\Ý][Û—Ù^]	IÈÔˆ]HRÑH	É\Ý][Û—Ù[\‰IÈÔˆ]HRÑH	É]œ—ÛÛ‰IÈÔˆ]HRÑH	ÉYÜ×ÛÙ™‰IÈÔˆ]HRÑH	ÉX][™[˜ÙWØÚXÚÚ[‰IÈÔˆ]HRÑH	ÉX][™[˜ÙWØÚXÚÛÝ]	IÊH‹ÉZYJVÉÛ‰×OÏÌ
NßXØ]Ú
›ÝØX›H	J^ßBˆ	Ý]VÉÜ›ÛWÚÙ^IÏO‰›ÛRÙ^K	Ü›ÛWÝ]IÏO‰YVÉÜ›ÛWÝ]I×OÏÉÉË	ÛYIÏO‰Û˜\
ÖÉÛ˜[YIÏO‰YVÉÛ˜[YI×OÏÉÉ×K	Ý[œ™XYØ[\ÉÏO‰[œ™XY	ÜÝX›Ü™[˜]\ÉÏO›[NÂˆYŠ	›ÛRÙ^OOOIØÚYY—Ú[œÜXÝÜ‰Ê^Âˆ	›ÝÜÏV×NÈ›Ü™XXÚ
ÝŒNLWÜÝX›Ü™[˜]WÚYÊ	ZY
H\È	ÚY
^Èž^ÉÚÏWÝŒNLWÜ›ÛWÚÙ^J	ÚY
NÚYŠZ[—Ø\œ˜^J	ÚËÉÛ[™WÜÝ\\š\ÛÜ‰Ë	Û[ÝÜ—Ü]›Û	Ë	Ý™ZXÛWÜ]›Û	Ë	Ü™\ÚY[Ú[œÜXÝÜ‰×KYJJXÛÛ[YNÉœšYYWÝŒNM—Ý\Ù\—ØœšYYŠ	ÚY
NÉÜÏWÝŒNM—ÙZ[WÜÛ˜\ÚÝ
	ÚY
NÉ›ÝÜÖ×OIÜÊÖÉÛ˜[YIÏO‰œšYY–ÉÛ˜[YI×OÏÉÉË	Ü›ÛWÝ]IÏO‰œšYY–ÉÜ›ÛWÝ]I×OÏÉÉ×NßXØ]Ú
›ÝØX›H	J^ßHBˆ\ÛÜ
	›ÝÜË›Š	K	ŠOO‰VÉÝÙZYÚYØXÚY]™[Y[	×OO‰–ÉÝÙZYÚYØXÚY]™[Y[	×JNÂˆ	Ý]ÉÜÝX›Ü™[˜]\É×OVÉÝÝ[	ÏO˜ÛÝ[
	›ÝÜÊK	ÝÙXZÉÏO˜\œ˜^WÝ˜[Y\Ê\œ˜^WÙš[\Š	›ÝÜË›Š	ŠOO‰–ÉÝÙZYÚYØXÚY]™[Y[	×OL
JK	Ø[	ÏO‰›ÝÜ×NÂˆBˆ™]\›ˆ	Ý]ÂˆHØ]Ú
›ÝØX›H	J^Âˆ\œ›Ü—ÛÙÊ	ÛÜ\˜][ÛœËÛ^KY\Ú›Ø\™ˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÂˆ	œšYYV×NÈž^ÉœšYYWÝŒNM—Ý\Ù\—ØœšYYŠ
[
IVÉÚY	×JOÎ–×NßXØ]Ú
›ÝØX›H	
^ßBˆ™]\›ˆÉÜ›ÛWÚÙ^IÏO‰ÛÝ\‰Ë	Ü›ÛWÝ]IÏO‰œšYY–ÉÜ›ÛWÝ]I×OÏÉÉË	ÛYIÏO–ÉÛ˜[YIÏO‰œšYY–ÉÛ˜[YI×OÏÉÉË	ÝÙZYÚYØXÚY]™[Y[	ÏOŒ	ÜØÛÜ™WÝÙ^IÏOŒ	Ø\ÜÚYÛ™YÛ[™\ÉÏOŒ	Ýš\Ú]YÛ[™\ÉÏOŒ	Ý˜[Y]YÛ[™\ÉÏOŒK	Ý[œ™XYØ[\ÉÏOŒ	ÜÝX›Ü™[˜]\ÉÏO›[	ÝØ\›š[™ÉÏO‰ö)ö-öa6)ö.v)ö*ˆ6+ö)ö-6*6b6,v+È6aöa¶b6,ˆ6+ö,H6,ö,vb6,H6(¶av)ö+öaÈ6a¶-6+öaÈ6)ö,ö*‹‰×NÂˆBŸJNÂ‚‹ÊˆOOOOOOOOOOOOOOOOHŒNMÎˆ6,v*¶*6aø #6*6a¶+öã6b6a¶-6)öa¸ #6aö)È
6`v)ö,ˆ6íH6.vava6ã6)ö*ˆ6avã6+ö)öa¶ã
HOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÝŒNM×Ø˜YÙWÝX›\Ê
^ÂˆÚÚÛÜ\˜][Û˜[ÜØÚ[XWÜ™\]Z\™J	Ø˜YÙ\ÉÊNÂŸB‹ËÈ\Þ[Y[[Û›HZYÜ˜][ÛŽÈ™]™\ˆ[›ÚÙYžHH›Ý]HÜˆÜ›Ûˆ[™\‹‚™[˜Ý[ÛˆÚÚÛZYÜ˜]WØ˜YÙ\Ê
^ÂˆÚÚÛÜ\˜][Û˜[ÛZYÜ˜][Û—Ø]]Üš^™Y

NÂˆÝ]XÈ	Û™OY˜[ÙNÈYŠ	Û™JH™]\›ŽÈ	Û™O]YNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈZ\ÜÚ[Û—Ø˜YÙ\ÊˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVK\Ù\—ÚYS•“Õ•S˜YÙWÚÙ^HTÒTŠÌŠH“Õ•Sˆ\š[ÙÝ\HTÒTŠL
H“Õ•S\š[ÙÚÙ^HTÒTŠŒ
H“Õ•S˜[šØS••SÚ[ÈPÒSPS
KŠH“Õ•SQUSˆ]Ø\™YØ]SQTÕST•SQUSÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WØ˜YÙJ\Ù\—ÚY˜YÙWÚÙ^K\š[ÙÝ\K\š[ÙÚÙ^JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂŸB˜ÛÛœÝRTÔÒSÓ—Ñ’QSÔ“ÓTÈHÉÛ[™WÜÝ\\š\ÛÜ‰Ë	Û[ÝÜ—Ü]›Û	Ë	Ý™ZXÛWÜ]›Û	Ë	Ü™\ÚY[Ú[œÜXÝÜ‰Ë	ØÚYY—Ú[œÜXÝÜ‰×NÂ™[˜Ý[ÛˆÝŒNM×Ü\š[ÙØ›Ý[™Ê	\š[Ù\K	žO[[	›O[[	™[[
^ÂˆYŠ	žOOO[[
^ÈÉžK	›K	™OYÜ™YÛÜšX[—Ý×Ú˜[[J
[
Y]J	ÖIÊK
[
Y]J	Û‰ÊK
[
Y]J	Ú‰ÊJNÈBˆ	Ù^R\Üš[Š	ÉLIL™IL™	Ë	žK	›K	™
NÂˆYŠ	\š[Ù\OOOIÙZ[IÊ^ÂˆÉÞK	ÛK	ÙOZ˜[[WÝ×ÙÜ™YÛÜšX[Š	žK	›K	™
NÂˆ™]\›ˆÜÜš[Š	ÉLIL™IL™	Ë	ÞK	ÛK	Ù
KÜš[Š	ÉLIL™IL™	Ë	ÞK	ÛK	Ù
K	Ù^R—NÂˆBˆYŠ	\š[Ù\OOOIÝÙYZÛIÊ^Âˆ	ÙTÚYØ[ÎŽšÙYZÙ^J	Ù^RŠNÈËÈv-6a¶*6aË‹v+6av.vaÂˆ	Ý\TÚYØ[ÎŽš™]PY^\Ê	Ù^R‹IÙ
NÈ	[™TÚYØ[ÎŽš™]PY^\Ê	Ý\ŠNÂˆÉÞK	ÛK	ÙOX\œ˜^WÛX\
	Ú[˜[	Ë^ÙJ	ËIË	Ý\
JNÈÉ^K	[K	YOX\œ˜^WÛX\
	Ú[˜[	Ë^ÙJ	ËIË	[™
JNÂˆÉÜÞK	ÜÛK	ÜÙOZ˜[[WÝ×ÙÜ™YÛÜšX[Š	ÞK	ÛK	Ù
NÈÉÙ^K	Ù[K	ÙYOZ˜[[WÝ×ÙÜ™YÛÜšX[Š	^K	[K	Y
NÂˆ™]\›ˆÜÜš[Š	ÉLIL™IL™	Ë	ÜÞK	ÜÛK	ÜÙ
KÜš[Š	ÉLIL™IL™	Ë	Ù^K	Ù[K	ÙY
K	Ý\NÂˆBˆËÈ[ÛBˆ	^\ÏTÚYØ[ÎŽš“[Û^\Ê	žK	›JNÂˆÉÜÞK	ÜÛK	ÜÙOZ˜[[WÝ×ÙÜ™YÛÜšX[Š	žK	›KJNÈÉÙ^K	Ù[K	ÙYOZ˜[[WÝ×ÙÜ™YÛÜšX[Š	žK	›K	^\ÊNÂˆ™]\›ˆÜÜš[Š	ÉLIL™IL™	Ë	ÜÞK	ÜÛK	ÜÙ
KÜš[Š	ÉLIL™IL™	Ë	Ù^K	Ù[K	ÙY
KÜš[Š	ÉLIL™	Ë	žK	›JWNÂŸB™[˜Ý[ÛˆÝŒNM×ÛXY\˜›Ø\™
	\š[Ù\K	žO[[	›O[[	™[[
^ÂˆÉÝ\	[™	\š[ÙÙ^WOWÝŒNM×Ü\š[ÙØ›Ý[™Ê	\š[Ù\K	žK	›K	™
NÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕË\Ù\—ÚY’SJÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJJH\Ù\—Û˜[YK‹]H›ÛWÝ]KˆÕSJËœÚ[ÊHÝ[ÜÚ[ËˆÕSJÐTÑHÒSˆËœ[WÚÙ^OIÛ[™WÝš\Ú]Ý˜[Y]Y	ÈSˆËœÚ[ÈSÑHS‘
Hš\Ú]ÜÚ[ËˆÕSJÐTÑHÒSˆÜ‹š\×Û™YØ]]™OLHSˆËœÚ[ÈSÑHS‘
H™YØ]]™WÜÚ[ËˆÕSJÐTÑHÒSˆÜ‹š\×Û™YØ]]™OLSˆËœÚ[ÈSÑHS‘
HÜÚ]]™WÜÚ[Âˆ”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÈ“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšY\Ë\Ù\—ÚYS‘\Ëš\×ØXÝ]™OLHQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]\Ëœ›ÛWÚYQ•“ÒSˆØÛÜ™WÜ[\ÈÜˆÓˆÜ‹œ[WÚÙ^O\Ëœ[WÚÙ^BˆÒT‘HËœØÛÜ™WÙ]H‘UÑQSˆÈS‘ÈÔ“ÕT–HË\Ù\—ÚYÔ‘Tˆ–HÝ[ÜÚ[ÈTÐÈ‹ÉÝ\	[™JNÂˆ	OLÈ›Ü™XXÚ
	›ÝÜÈ\È	‰Š^È	JÊÎÈ	–ÉÜ˜[šÉ×OINÈ	–ÉÝÝ[ÜÚ[É×O\›Ý[™

›Ø]
I–ÉÝÝ[ÜÚ[É×KŠNÈBˆ™]\›ˆÉÜ\š[ÙÝ\IÏO‰\š[Ù\K	Ü\š[ÙÚÙ^IÏO‰\š[ÙÙ^K	Ùœ›ÛIÏO‰Ý\	ÝÉÏO‰[™	Ú][\ÉÏO‰›ÝÜ×NÂŸB™[˜Ý[ÛˆÝŒNM×Ø˜YÙWÛX™[Ê
^Âˆ™]\›ˆÉÙÛÛ	ÏO‰ü'éaÈ6a¶`v,H6)öb6a	Ë	ÜÚ[™\‰ÏO‰ü'éb6a¶`v,H6+öb6aIË	Øœ›Ûž™IÏO‰ü'ébH6a¶`v,H6,öb6aIË	Ù\ØÚ\[™IÏO‰ü'æèH6a¶-6)öaˆ6)öa¶-¶*6)ö-ÉË	Ø™\ÝÜ™\Ü	ÏO‰ü'äíÈ6a¶-6)öaˆ6*6aö*¶,vã6aˆ6«ö,¶)ö,v-	×NÂŸB™[˜Ý[ÛˆÝŒNM×Ü\š[ÙÛX™[
	
^È™]\›ˆ	OOIÙZ[IÏÉö,vb6,¶)öa¶aÉÎŠ	OOIÝÙYZÛIÏÉöaö`v*¶«öã	Î‰öav)öaö)öa¶aÉÊNÈB™[˜Ý[ÛˆÝŒNM×Ø˜YÙWÝ\Ù\Û›ÝYžJ	ZY	˜YÙRÙ^K	\š[Ù\K	Ë	˜[šË	Ú[Ê^Âˆ	^\ÝYQŽŽ›Û™J”ÑSPÕY”“ÓHZ\ÜÚ[Û—Ø˜YÙ\ÈÒT‘H\Ù\—ÚYOÈS‘˜YÙWÚÙ^OOÈS‘\š[ÙÝ\OOÈS‘\š[ÙÚÙ^OOÈ‹ÉZY	˜YÙRÙ^K	\š[Ù\K	×JNÂˆŽŽœ[Š’S”ÑT•S•ÈZ\ÜÚ[Û—Ø˜YÙ\Ê\Ù\—ÚY˜YÙWÚÙ^K\š[ÙÝ\K\š[ÙÚÙ^K˜[šØÚ[ÊHSQTÊËËËËËÊBˆÓˆTPÐUHÑVHTUH˜[šØUSQTÊ˜[šØ
KÚ[ÏUSQTÊÚ[ÊK]Ø\™YØ]PÕT”‘S•ÕSQTÕST‹ˆÉZY	˜YÙRÙ^K	\š[Ù\K	Ë	˜[šË	Ú[×JNÂˆYŠI^\ÝY	‰ˆ[˜Ý[Û—Ù^\ÝÊ	×ÝŒNMWÜØÛÜš[™×ÝX›\ÉÊJ^Âˆž^Âˆ	X™[ÏWÝŒNM×Ø˜YÙWÛX™[Ê
NÈ	X™[IX™[ÖÉ˜YÙRÙ^WOÏÉ˜YÙRÙ^NÂˆ	]OIü'ãáH6a¶-6)öaˆ6+6+öã6+ÈIÎÂˆ	›ÙOIX™[‰È8 %6+öb6,vaöe	Ë—ÝŒNM×Ü\š[ÙÛX™[
	\š[Ù\JK‰È
	Ë‰Ë‰ÊH6,v)È6+ö,vã6)ö`v*ˆ6ªv,v+öã6+Ëˆ6(¶`v,vã6aˆIÎÂˆYŠÛ\Ü×Ù^\ÝÊ	Ô\Ú	ÊJH\ÚŽ››ÝYžJÉZYK	]K	›ÙKÉÝ\IÏO‰Ø˜YÙWØ]Ø\™Y	Ë	Ø˜YÙWÚÙ^IÏO‰˜YÙRÙ^K	Ü\š[ÙÝ\IÏO‰\š[Ù\K	Ü\š[ÙÚÙ^IÏO‰×JNÂˆHØ]Ú
›ÝØX›H	JHÈÊˆ6)ö.va6)öaˆ6aö,v«ö,ˆ6a¶*6)öã6+È6av)öa¶.H6*ö*6*ˆ6a¶-6)öaˆ6-6b6+È
‹ÈBˆBŸB™[˜Ý[ÛˆÝŒNM×Ø]Ø\™Ø˜YÙ\Ê	\š[Ù\K	žO[[	›O[[	™[[
^ÂˆÝŒNM×Ø˜YÙWÝX›\Ê
NÂˆ	WÝŒNM×ÛXY\˜›Ø\™
	\š[Ù\K	žK	›K	™
NÂˆ	][\ÏI–ÉÚ][\É×NÈ	ÏI–ÉÜ\š[ÙÚÙ^I×NÂˆ	˜[šÐ˜YÙOVÉÙÛÛ	Ë	ÜÚ[™\‰Ë	Øœ›Ûž™I×NÂˆ›Ü™XXÚ
\œ˜^WÜÛXÙJ	][\ËÊH\È	YO‰Š^ÂˆÝŒNM×Ø˜YÙWÝ\Ù\Û›ÝYžJ
[
I–ÉÝ\Ù\—ÚY	×K	˜[šÐ˜YÙVÉYK	\š[Ù\K	Ë	Y
ÌK	–ÉÝÝ[ÜÚ[É×JNÂˆBˆËÈ6)öa¶-¶*6)ö-Îˆ6*6+öb6aˆ6aöã6¡ˆ6)öav*¶ã6)ö,ˆ6ava¶`vã6+ö,H6*6)ö,¶aö#6b6+v+ö)ö`¶a6ªvavã6`v.v)öa6ã6*ˆ6av*ö*6*ˆ6+ö)ö-6*¶aÈ6*6)ö-6+Âˆ›Ü™XXÚ
	][\È\È	Š^ÂˆYŠ
›Ø]
I–ÉÛ™YØ]]™WÜÚ[É×OOOLŒ	‰ˆ
›Ø]
I–ÉÜÜÚ]]™WÜÚ[É×OŒ
^ÂˆÝŒNM×Ø˜YÙWÝ\Ù\Û›ÝYžJ
[
I–ÉÝ\Ù\—ÚY	×K	Ù\ØÚ\[™IË	\š[Ù\K	Ë[	–ÉÜÜÚ]]™WÜÚ[É×JNÂˆBˆBˆËÈ6*6aö*¶,vã6aˆ6«ö,¶)ö,v-ˆ6*6ã6-6*¶,vã6aˆ6)öav*¶ã6)ö,ˆ6*6)ö,¶+öã6+È6av.v*¶*6,H6+¶-È6+ö,H6*6)ö,¶aÂˆ	™\Ý™\Ü[[Âˆ›Ü™XXÚ
	][\È\È	Š^ÈYŠ
›Ø]
I–ÉÝš\Ú]ÜÚ[É×OŒ	‰ˆ
I™\Ý™\Ü
›Ø]
I–ÉÝš\Ú]ÜÚ[É×OŠ›Ø]
I™\Ý™\ÜÉÝš\Ú]ÜÚ[É×JJH	™\Ý™\ÜIŽÈBˆYŠ	™\Ý™\Ü
^ÂˆÝŒNM×Ø˜YÙWÝ\Ù\Û›ÝYžJ
[
I™\Ý™\ÜÉÝ\Ù\—ÚY	×K	Ø™\ÝÜ™\Ü	Ë	\š[Ù\K	Ë[	™\Ý™\ÜÉÝš\Ú]ÜÚ[É×JNÂˆBˆ™]\›ˆÉÜ\š[ÙÝ\IÏO‰\š[Ù\K	Ü\š[ÙÚÙ^IÏO‰Ë	ÙÛÛ	ÏO‰][\ÖÌVÉÝ\Ù\—ÚY	×OÏÛ[	Ù\ØÚ\[™WØÛÝ[	ÏO˜ÛÝ[
\œ˜^WÙš[\Š	][\Ë›Š	ŠOOŠ›Ø]
I–ÉÛ™YØ]]™WÜÚ[É×OOOLŒ	‰Š›Ø]
I–ÉÜÜÚ]]™WÜÚ[É×OŒ
JWNÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KÛXY\˜›Ø\™	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	\OZ[—Ø\œ˜^J	ÑÑUÉÜ\š[Ù	×OÏÉÙZ[IËÉÙZ[IË	ÝÙYZÛIË	Û[ÛI×KYJOÉÑÑUÉÜ\š[Ù	×N‰ÙZ[IÎÂˆ™]\›ˆÝŒNM×ÛXY\˜›Ø\™
	\JNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÛ^KØ˜YÙ\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNM×Ø˜YÙWÝX›\Ê
NÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕ˜YÙWÚÙ^K\š[ÙÝ\K\š[ÙÚÙ^K˜[šØÚ[Ë]Ø\™YØ]”“ÓHZ\ÜÚ[Û—Ø˜YÙ\ÈÒT‘H\Ù\—ÚYOÈÔ‘Tˆ–H]Ø\™YØ]TÐÈSRUL‹Ê[
IVÉÚY	×WJWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ø˜YÙ\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÝŒNM×Ø˜YÙWÝX›\Ê
NÂˆ	\OIÑÑUÉÜ\š[ÙÝ\I×OÏÛ[È	Ú\™OI\OÈ•ÒT‘HX‹œ\š[ÙÝ\OOÈŽˆˆŽÈ	\™ÜÏI\OÖÉ\WN–×NÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕX‹Š‹’SJÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJJH\Ù\—Û˜[YH”“ÓHZ\ÜÚ[Û—Ø˜YÙ\ÈXˆ“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšY[X‹\Ù\—ÚYS‘\Ëš\×ØXÝ]™OLH	Ú\™HÔ‘Tˆ–HX‹˜]Ø\™YØ]TÐÈSRUÌ‹	\™ÜÊWNÂŸK˜[ÙKQRSŠNÂ‚‹ÊˆOOOOOOOOOOOOOOOOHŒNNˆ6+ö)ö-6*6b6,v+È6av+öã6,vã6*¶ã6ªva8 #6-6aö,H
6`v)ö,ˆ6íˆ6.vava6ã6)ö*ˆ6avã6+ö)öa¶ã
HOOOOOOOOOOOOOOOOH
‹Âœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ØÚ]KY\Ú›Ø\™	Ë[˜Ý[ÛŠ		‹	J^ÂˆžHÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÈÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÈÝŒNM×Ø˜YÙWÝX›\Ê
NÂˆ	]OWÝŒNLWÛ›Ü›WÙ]J	ÑÑUÉÙ]I×OÏÛ[]J	ÖK[KY	ÊJNÂ‚ˆËÈ6o¶b6-6-6ªva6-6aö,H6b6+¶-öb6-È6ªvax #6o¶b6-6-ˆ	[™T›ÝÜÏQŽŽ˜[
”ÑSPÕšY˜ÛÙK›ÜšYÚ[‹™\Ý[˜][Û‹ÓÕS•
TÕSÕ‹šY
HÝ[Ý™ZXÛ\Ëˆ
ÑSPÕÓÕS•
TÕSÕÜË™š]™\—ÚY
H”“ÓHÚXÚÛ\ÝÜÝX›Z\ÜÚ[ÛœÈÜÈ“ÒSˆ™ZXÛ\ÈˆÓˆ‹šYXÜË™ZXÛWÚYÒT‘H‹›[™WÚY[šYS‘UJÜË˜Ü™X]YØ]
OOÊHÚXÚÙYØÛÝ[ˆ
ÑSPÕÓÕS•
TÕSÕK™š]™\—ÚY
H”“ÓH][™[˜Ù\ÈHÒT‘HK›[™WÚY[šYS‘UJK˜Ü™X]YØ]
OOÊH™\Ù[ØÛÝ[ˆ”“ÓH[™\ØQ•“ÒSˆ™ZXÛ\ÈˆÓˆ‹›[™WÚY[šYÔ“ÕT–HšY‹É]K	]WJNÂˆ	Ú]UÝ[™ZXÛ\ÏLÈ	Ú]PÚXÚÙYLÂˆ›Ü™XXÚ
	[™T›ÝÜÈ\È	‰Š^Âˆ	–ÉÝÝ[Ý™ZXÛ\É×OJ[
I–ÉÝÝ[Ý™ZXÛ\É×NÈ	–ÉØÚXÚÙYØÛÝ[	×OJ[
I–ÉØÚXÚÙYØÛÝ[	×NÈ	–ÉÜ™\Ù[ØÛÝ[	×OJ[
I–ÉÜ™\Ù[ØÛÝ[	×NÂˆ	–ÉØÛÝ™\˜YÙWÜ\˜Ù[	×OWÝŒNLWÜÝ
	–ÉØÚXÚÙYØÛÝ[	×K	–ÉÝÝ[Ý™ZXÛ\É×JNÂˆ	Ú]UÝ[™ZXÛ\ÊÏI–ÉÝÝ[Ý™ZXÛ\É×NÈ	Ú]PÚXÚÙY
ÏI–ÉØÚXÚÙYØÛÝ[	×NÂˆBˆ\ÛÜ
	[™T›ÝÜË›Š	K	ŠOO‰VÉØÛÝ™\˜YÙWÜ\˜Ù[	×OO‰–ÉØÛÝ™\˜YÙWÜ\˜Ù[	×JNÂˆ	ÙXZÓ[™\ÏX\œ˜^WÝ˜[Y\Ê\œ˜^WÙš[\Š	[™T›ÝÜË›Š	
OO‰ÉÝÝ[Ý™ZXÛ\É×OŒ
JNÂˆ	ÙXZÓ[™\ÏX\œ˜^WÜÛXÙJ	ÙXZÓ[™\ËL
NÂ‚ˆËÈ6+¶a6)ö-vaöe6,öav*¸ #6aö)È
6.vava6ªv,v+È6«ö-6*¸ #6aö)Ëöa¶)ö.6,v)öa‹ö*6)ö,¶,v,ö)öaŠBˆ	›ÛTÝ[[X\žOWÝŒNM—Ü›ÛWÙÜ›Ý\ÜÝ[[X\žJ	]JNÂ‚ˆËÈ6av(öavb6,vã6*¸ #6aö)öã6a¶)ö`¶-H6)öav,vb6,‚ˆ	[\Ù\œÏWÝŒNM—ÙšY[Ý\Ù\œ×ÜÛ˜\ÚÝ
	]JNÂˆ	[˜ÛÛ\]OX\œ˜^WÝ˜[Y\Ê\œ˜^WÙš[\Š	[\Ù\œË›Š	ÊOOˆY[\J	ÖÉÚ\×ÛZ\ÜÚ[Û‰×JI‰Š›Ø]
IÖÉÝÙZYÚYØXÚY]™[Y[	×OL
JNÂˆ\ÛÜ
	[˜ÛÛ\]K›Š	K	ŠOO‰VÉÝÙZYÚYØXÚY]™[Y[	×OO‰–ÉÝÙZYÚYØXÚY]™[Y[	×JNÂ‚ˆËÈ6ªv)ö,v*6,v)öaˆ6*6,v*¶,H6)öav,vb6,ˆ
XY\˜›Ø\™6*6,H6)ö,ö)ö,È6*¶)ö,vã6+ˆ6-6av,öã6d6av.v)ö+öa6*¶)ö,vã6+ˆ6)öa¶*¶+¶)ö*6ã6av+v)ö,ö*6aÈ6avã8 #6-6b6+ÊBˆYŠ	]OOOY]J	ÖK[KY	ÊJ^È	ÜWÝŒNM×ÛXY\˜›Ø\™
	ÙZ[IÊNÈBˆ[Ù^ÈÉžK	›K	™OYÜ™YÛÜšX[—Ý×Ú˜[[J
[
\ÝXœÝŠ	]K
K
[
\ÝXœÝŠ	]KKŠK
[
\ÝXœÝŠ	]KŠJNÈ	ÜWÝŒNM×ÛXY\˜›Ø\™
	ÙZ[IË	žK	›K	™
NÈB‚ˆ™]\›ˆÂˆ	Ù]IÏO‰]Kˆ	ØÚ]WØÛÝ™\˜YÙIÏO–ÉÝÝ[Ý™ZXÛ\ÉÏO‰Ú]UÝ[™ZXÛ\Ë	ØÚXÚÙYØÛÝ[	ÏO‰Ú]PÚXÚÙY	ØÛÝ™\˜YÙWÜ\˜Ù[	ÏO—ÝŒNLWÜÝ
	Ú]PÚXÚÙY	Ú]UÝ[™ZXÛ\ÊK	Û[™\×ØÛÝ[	ÏO˜ÛÝ[
	[™T›ÝÜÊWKˆ	ÝÙXZ×Û[™\ÉÏO‰ÙXZÓ[™\Ëˆ	Ü›ÛWÜÝ[[X\žIÏO‰›ÛTÝ[[X\žKˆ	Ú[˜ÛÛ\]WÛZ\ÜÚ[ÛœÉÏO–ÉØÛÝ[	ÏO˜ÛÝ[
	[˜ÛÛ\]JK	Ú][\ÉÏO˜\œ˜^WÜÛXÙJ	[˜ÛÛ\]KŒ
WKˆ	ÝÜÝ\Ù\œÉÏO˜\œ˜^WÜÛXÙJ	ÜÉÚ][\É×KL
KˆNÂˆHØ]Ú
›ÝØX›H	JHÂˆ\œ›Ü—ÛÙÊ	ØÚ]KY\Ú›Ø\™\œ›ÜŽˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÂˆŽšœÛÛŠÉÙ\œ›Ü‰ÏO‰ö+¶-ö)öã6+ö)ö+¶a6ã6,ö,vb6,IË	Ù]Z[	ÏO‰KO™Ù]Y\ÜØYÙJ
K	Û[™IÏO‰KO™Ù][™J
K	Ùš[IÏO˜˜\Ù[˜[YJ	KO™Ù]š[J
JWKL
NÂˆBŸK˜[ÙKQRSŠNÂ‚‹ÊˆOOOOOOOOOOOOOOOOHŒNNNˆ6o¶)öã6-6,öa6)öav*ˆ6ªv,vb6a¸ #6aö)ÈOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆØÜ›Û›Ù×ÝX›J
HÂˆÝ]XÈ	Û™HH˜[ÙNÈYˆ
	Û™JH™]\›ŽÈ	Û™HHYNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈÜ›Û—Ü[—ÛÙÊˆÜ›Û—ÚÙ^HTÒTŠ
H’SPT–HÑVK\ÝÜ[—Ø]SQTÕST•SQUSÕT”‘S•ÕSQTÕSTˆ\ÝÜÝ]\ÈTÒTŠL
H“Õ•SQUS	ÛÚÉË\ÝÛY\ÜØYÙHV•S[—ØÛÝ[S•“Õ•SQUSˆ\ÝÜÛÝ\˜ÙHTÒTŠL
H“Õ•SQUS	ØÛIÂˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂŸB™[˜Ý[ÛˆØÜ›Û›Ù×Ü™XÛÜ™
	Ü›Û’Ù^K	Ý]\Ë	Y\ÜØYÙK	\ÐÛJHÂˆžHÂˆØÜ›Û›Ù×ÝX›J
NÂˆŽŽœ[Š’S”ÑT•S•ÈÜ›Û—Ü[—ÛÙÊÜ›Û—ÚÙ^K\ÝÜ[—Ø]\ÝÜÝ]\Ë\ÝÛY\ÜØYÙK[—ØÛÝ[\ÝÜÛÝ\˜ÙJHSQTÊË“ÕÊ
KËËKÊBˆÓˆTPÐUHÑVHTUH\ÝÜ[—Ø]S“ÕÊ
K\ÝÜÝ]\ÏUSQTÊ\ÝÜÝ]\ÊK\ÝÛY\ÜØYÙOUSQTÊ\ÝÛY\ÜØYÙJKˆ[—ØÛÝ[\[—ØÛÝ[
ÌK\ÝÜÛÝ\˜ÙOUSQTÊ\ÝÜÛÝ\˜ÙJH‹ˆÉÜ›Û’Ù^K	Ý]\Ë	Y\ÜØYÙHÈX—ÜÝXœÝŠ
Ýš[™ÊIY\ÜØYÙKL
Hˆ[	\ÐÛHÈ	ØÛIÈˆ	Ú	×JNÂˆHØ]Ú
›ÝØX›H	JHÈÊˆ6*ö*6*ˆ6a6)ö«È6aö,v«ö,ˆ6a¶*6)öã6+È6+¶b6+È6)ö+6,v)öã6ªv,vb6aˆ6,v)È6av*¶b6`¶`H6ªva¶+È
‹ÈBŸB™[˜Ý[ÛˆÝŒNNWÚÛ›ÝÛ—ØÜ›ÛœÊ
^Âˆ™]\›ˆÂˆÉÚÙ^IÏO‰Ü™\Ù[˜ÙKX[\	Ë	Ùš[IÏO‰ØÜ›Û—Ø˜XÚÙÜ›Ý[™œ™\Ù[˜ÙKX[\	Ë	Ý]IÏO‰öaö-6+ö)ö,H6-v+v*¸ #6,öa¶+6ã6+v-¶b6,H6)ö,ˆ6,ö,vb6,IË	ÜØÚY[IÏO‰öaö,H6+ö`¶ã6`¶aÉË	ÛX^ÛZ[]\ÉÏOŒ×KˆÉÚÙ^IÏO‰Ù[]™\žK\]Y]YIË	Ùš[IÏO‰ØÜ›Û—Ø˜XÚÙÜ›Ý[™œ[]™\žK\]Y]YIË	Ý]IÏO‰öo¶,v+ö)ö,¶-6-v`H6o¶)öã6+ö)ö,H6)ö,v,ö)öa	Ë	ÜØÚY[IÏO‰öaö,H6+ö`¶ã6`¶aÉË	ÛX^ÛZ[]\ÉÏOŒ×KˆÉÚÙ^IÏO‰ÜÞ\Ý[KZX[	Ë	Ùš[IÏO‰ØÜ›Û—Ø˜XÚÙÜ›Ý[™œÞ\Ý[KZX[	Ë	Ý]IÏO‰ö*ö*6*ˆ6o¶)öã6-6,öa6)öav*ˆ6,ö)öav)öa¶aÉË	ÜØÚY[IÏO‰öaö,H6o¶a¶+6+ö`¶ã6`¶aÉË	ÛX^ÛZ[]\ÉÏOŒLKˆÉÚÙ^IÏO‰Ø]]ËY^]	Ë	Ùš[IÏO‰ØÜ›Û—Ø]]×Ù^]œ	Ë	Ý]IÏO‰ö+¶,vb6+6+¶b6+öªv)ö,H6,v)öa¶a¶+ö«ö)öaˆ6+6)öav)öa¶+öaÈ6+ö,H6+¶-ÉË	ÜØÚY[IÏO‰öaö,H6ìvíH6+ö`¶ã6`¶aÉË	ÛX^ÛZ[]\ÉÏOŒÌKˆÉÚÙ^IÏO‰ÜÛ\ËY^\žIË	Ùš[IÏO‰ØÜ›Û—ÜÛ\×Ù^\žKœ	Ë	Ý]IÏO‰öo¶ã6)öavªH6aö-6+ö)ö,H6)öa¶`¶-¶)öã6)ö.v*¶*6)ö,IË	ÜØÚY[IÏO‰ö,vb6,¶ã6ã6ªx #6*6)ö,H
6o¶ã6-6a¶aö)ö+È6î6-v*6+JIË	ÛX^ÛZ[]\ÉÏOŒMMŒKˆÉÚÙ^IÏO‰Ü\ÚY^\žIË	Ùš[IÏO‰ØÜ›Û—Ü\ÚÙ^\žKœ	Ë	Ý]IÏO‰öo¶b6-6aö-6+ö)ö,H6)öa¶`¶-¶)öã6)ö.v*¶*6)ö,IË	ÜØÚY[IÏO‰ö,vb6,¶ã6ã6ªx #6*6)ö,H
6o¶ã6-6a¶aö)ö+È6î6-v*6+JIË	ÛX^ÛZ[]\ÉÏOŒMMŒKˆÉÚÙ^IÏO‰Øš\^IË	Ùš[IÏO‰ØÜ›Û—Øš\^Kœ	Ë	Ý]IÏO‰ö*¶*6,vã6ªH6*¶b6a6+ÉË	ÜØÚY[IÏO‰ö,vb6,¶ã6ã6ªx #6*6)ö,H6-v*6+IË	ÛX^ÛZ[]\ÉÏOŒMMŒKˆÉÚÙ^IÏO‰ØÛX[\	Ë	Ùš[IÏO‰ØÜ›Û—ØÛX[\œ	Ë	Ý]IÏO‰öo¶)öªv,ö)ö,¶ã6`v)öã6a8 #6aö)öã6avb6`¶*‹ö`¶+öã6avã	Ë	ÜØÚY[IÏO‰ö,vb6,¶ã6ã6ªx #6*6)ö,IË	ÛX^ÛZ[]\ÉÏOŒMMŒKˆÉÚÙ^IÏO‰ÛZ\ÜÚ[Û‹\ØÛÜš[™ÉË	Ùš[IÏO‰ØÜ›Û—ÛZ\ÜÚ[Û—ÜØÛÜš[™Ëœ	Ë	Ý]IÏO‰öa¶aö)öã6ã8 #6,ö)ö,¶ã6)öav*¶ã6)ö,ˆ6b6a¶-6)öa¸ #6aö)öã6.vava6ã6)ö*ˆ6avã6+ö)öa¶ã	Ë	ÜØÚY[IÏO‰ö,vb6,¶ã6ã6ªx #6*6)ö,v#6o¶)öã6)öaˆ6,vb6,ˆ
6o¶ã6-6a¶aö)ö+È6ì¶ìÎ¶ì6ì
IË	ÛX^ÛZ[]\ÉÏOŒMMŒKˆÉÚÙ^IÏO‰ÙZ[IË	Ùš[IÏO‰ØÜ›Û—ÙZ[Kœ	Ë	Ý]IÏO‰ö*6,ö*¶aöe6ªv)ö,vaö)öã6,vb6,¶)öa¶aÈ
6o¶ã6)öavªJöo¶b6-
ö*¶b6a6+Êöo¶)öªv,ö)ö,¶ã6*6)È6aöaJIË	ÜØÚY[IÏO‰ö+6)öã6«ö,¶ã6aˆ6)ö+6,v)öã6+6+ö)ö«ö)öa¶aöe6í6ªv)ö,H6*6)öa6)È8 %6,vb6,¶ã6ã6ªx #6*6)ö,H6-v*6+IË	ÛX^ÛZ[]\ÉÏOŒMMŒ	ÛÜ[Û˜[Ø[™IÏOYWKˆÉÚÙ^IÏO‰Ø[	Ë	Ùš[IÏO‰ØÜ›Û—Ø[œ	Ë	Ý]IÏO‰ö)ö+6,v)öã6aöavaöe6ªv)ö,vaö)È6*6)È6aöaH
6-6)öava6av(öavb6,vã6*¸ #6aö)ÊIË	ÜØÚY[IÏO‰ö)ö+¶*¶ã6)ö,vã8 %6+6)öã6«ö,¶ã6aˆ6ªva6avb6)ö,v+È6*6)öa6)ÉË	ÛX^ÛZ[]\ÉÏO›[	ÛÜ[Û˜[Ø[™IÏOYWKˆNÂŸBœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ØÜ›Û‹\Ý]\ÉË[˜Ý[ÛŠ		‹	J^ÂˆØÜ›Û›Ù×ÝX›J
NÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕ
ˆ”“ÓHÜ›Û—Ü[—ÛÙÈŠNÂˆ	žRÙ^OV×NÈ›Ü™XXÚ
	›ÝÜÈ\È	ŠH	žRÙ^VÉ–ÉØÜ›Û—ÚÙ^I×WOIŽÂˆ	Ý]V×NÂˆ›Ü™XXÚ
ÝŒNNWÚÛ›ÝÛ—ØÜ›ÛœÊ
H\È	Ê^Âˆ	›ÝÏIžRÙ^VÉÖÉÚÙ^I×WOÏÛ[Âˆ	Ý]\ÏIÛ™]™\—Ü[‰ÎÈ	Z[]\ÔÚ[˜ÙO[[ÂˆYŠ	›ÝÈ	‰ˆ	›ÝÖÉÛ\ÝÜ[—Ø]	×J^Âˆ	Z[]\ÔÚ[˜ÙO\›Ý[™

ÝÝ[YJ	Û›ÝÉÊK\ÝÝ[YJ	›ÝÖÉÛ\ÝÜ[—Ø]	×JJKÍŒ
NÂˆYŠ	›ÝÖÉÛ\ÝÜÝ]\É×OOOIÙ\œ›Ü‰ÊH	Ý]\ÏIÙ\œ›Ü‰ÎÂˆ[ÙZYŠ	ÖÉÛX^ÛZ[]\É×OOO[[
H	Ý]\ÏIÛÚÉÎÂˆ[ÙZYŠ	Z[]\ÔÚ[˜ÙOIÖÉÛX^ÛZ[]\É×JŒKJH	Ý]\ÏIÛÚÉÎÂˆ[ÙH	Ý]\ÏIÛ]IÎÂˆBˆ	Ý]×OIÊÖÉÜÝ]\ÉÏO‰Ý]\Ë	Û\ÝÜ[—Ø]	ÏO‰›ÝÖÉÛ\ÝÜ[—Ø]	×OÏÛ[	ÛZ[]\×ÜÚ[˜ÙIÏO‰Z[]\ÔÚ[˜ÙKˆ	Ü[—ØÛÝ[	ÏO‰›ÝÏÊ[
I›ÝÖÉÜ[—ØÛÝ[	×NŒ	Û\ÝÜÛÝ\˜ÙIÏO‰›ÝÖÉÛ\ÝÜÛÝ\˜ÙI×OÏÛ[	Û\ÝÛY\ÜØYÙIÏO‰›ÝÖÉÛ\ÝÛY\ÜØYÙI×OÏÛ[NÂˆBˆ™]\›ˆÉÚ][\ÉÏO‰Ý]	ØÚXÚÙYØ]	ÏO™]J	ØÉÊWNÂŸK˜[ÙKQRSŠNÂ‚‹ÊˆOOOOOOOOOOOOOOOOHŒŒˆ6a¶avb6+ö)ö,H6,vb6a¶+È6ìöì6,vb6,¶aÈ
6*¶ªvavã6a6-ö*6ã6.vã6.vava6ã6)ö*ˆ6avã6+ö)öa¶ã
HOOOOOOOOOOOOOOOOH
‹Âœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ÛZ\ÜÚ[Û‹]™[™	Ë[˜Ý[ÛŠ		‹	J^ÂˆÝŒNLWÛZ\ÜÚ[Û—ÝX›\Ê
NÈÝŒNMWÜØÛÜš[™×ÝX›\Ê
NÂˆ	^\Ï[X^
KZ[ŠL
[
J	ÑÑUÉÙ^\É×OÏÌÌ
JJNÂˆ	\Ù\’YIÑÑUÉÝ\Ù\—ÚY	×OÏÛ[Âˆ	œ›ÛOY]J	ÖK[KY	ËÝÝ[YJ‹H‹Š	^\ËLJKˆˆ^\ÈŠJNÂˆYŠ	\Ù\’Y
^Âˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕ›ÙÜ™\Ü×Ù]HÙZYÚYØXÚY]™[Y[XÚ”“ÓHZ\ÜÚ[Û—ÙZ[WÜ›ÙÜ™\ÜÈÒT‘H\Ù\—ÚYOÈS‘›ÙÜ™\Ü×Ù]OOÈÔ‘Tˆ–H›ÙÜ™\Ü×Ù]H‹Ê[
I\Ù\’Y	œ›ÛWJNÂˆ	ØÛÜ™T›ÝÜÏQŽŽ˜[
”ÑSPÕØÛÜ™WÙ]HÕSJÚ[ÊHÈ”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÒT‘H\Ù\—ÚYOÈS‘ØÛÜ™WÙ]OOÈÔ“ÕT–HØÛÜ™WÙ]H‹Ê[
I\Ù\’Y	œ›ÛWJNÂˆH[ÙHÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕ›ÙÜ™\Ü×Ù]HU‘ÊÙZYÚYØXÚY]™[Y[
HXÚ”“ÓHZ\ÜÚ[Û—ÙZ[WÜ›ÙÜ™\ÜÈÒT‘H›ÙÜ™\Ü×Ù]OOÈÔ“ÕT–H›ÙÜ™\Ü×Ù]HÔ‘Tˆ–H›ÙÜ™\Ü×Ù]H‹Éœ›ÛWJNÂˆ	ØÛÜ™T›ÝÜÏQŽŽ˜[
”ÑSPÕØÛÜ™WÙ]HÕSJÚ[ÊHÈ”“ÓHZ\ÜÚ[Û—ÜØÛÜ™WÙZ[HÒT‘HØÛÜ™WÙ]OOÈÔ“ÕT–HØÛÜ™WÙ]H‹Éœ›ÛWJNÂˆBˆ	XÚX\V×NÈ›Ü™XXÚ
	›ÝÜÈ\È	ŠH	XÚX\É–ÉÙ	×WO\›Ý[™

›Ø]
I–ÉØXÚ	×KJNÂˆ	ØÛÜ™SX\V×NÈ›Ü™XXÚ
	ØÛÜ™T›ÝÜÈ\È	ŠH	ØÛÜ™SX\É–ÉÙ	×WO\›Ý[™

›Ø]
I–ÉÜÉ×KJNÂˆ	Ý]V×NÂˆ›ÜŠ	OLÉO	^\ÎÉJÊÊ^Âˆ	Y]J	ÖK[KY	ËÝÝ[YJ‰œ›ÛH
ÉH^\ÈŠJNÂˆÉžK	›K	™OYÜ™YÛÜšX[—Ý×Ú˜[[J
[
\ÝXœÝŠ	
K
[
\ÝXœÝŠ	KŠK
[
\ÝXœÝŠ	ŠJNÂˆ	Ý]×OVÉÙ]IÏO‰	Ú™]IÏOœÜš[Š	ÉL™ÉL™	Ë	›K	™
K	ØXÚY]™[Y[	ÏO‰XÚX\ÉOÏÌ	ÜØÛÜ™IÏO‰ØÛÜ™SX\ÉOÏÌNÂˆBˆ™]\›ˆÉÙœ›ÛIÏO‰œ›ÛK	ÝÉÏO™]J	ÖK[KY	ÊK	Ý\Ù\—ÚY	ÏO‰\Ù\’YÊ[
I\Ù\’Y›[	Ú][\ÉÏO‰Ý]NÂŸK˜[ÙKQRSŠNÂ‚‹ÊˆOOOOOOOOOOOOOOOOHŒŒNˆ6+ö)ö-6*6b6,v+È6,öa6)öav*ˆ6,ö)öav)öa¶aÈ
6o¶)öã6+ö)ö,vã6b6`¶)ö*6a6ã6*ˆ6)ö*¶ªv)ÊHOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÝŒŒWÚX[ÝX›\Ê
^ÂˆÝ]XÈ	Û™OY˜[ÙNÈYŠ	Û™JH™]\›ŽÈ	Û™O]YNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ˜XÚÝ\ÛÙÊˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVKÚ[™TÒTŠL
H“Õ•S\×ÛYÚS–RS•
JH“Õ•SQUSˆÜ™X]YØžHS••SÜ™X]YØ]SQTÕST•SQUSÕT”‘S•ÕSQTÕSTˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈÙÚ[—Ú\Ø][\ÊˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVK\TÒTŠ
H“Õ•SÜ™X]YØ]SQTÕST•SQUSÕT”‘S•ÕSQTÕSTˆÑVHYÛXWÚ\Ý[YH
\Ü™X]YØ]
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXŠNÂŸB™[˜Ý[ÛˆÝŒŒWÙ\—ÜÚ^™J	\‹	X^š[\ÈHŒ
^ÂˆYˆ
Z\×Ù\Š	\ŠJH™]\›ˆÉØž]\ÉÏOŒ	Ùš[\ÉÏOŒ	Ý[˜Ø]Y	ÏO™˜[ÙWNÂˆ	ž]\ÏLÈ	š[\ÏLÈ	[˜Ø]YY˜[ÙNÂˆž^Âˆ	]H™]È™XÝ\œÚ]™R]\˜]Ü’]\˜]ÜŠ™]È™XÝ\œÚ]™Q\™XÝÜžR]\˜]ÜŠ	\‹š[\Þ\Ý[R]\˜]ÜŽŽ”ÒÒTÑÕÊJNÂˆ›Ü™XXÚ
	]\È	ŠHÂˆYˆ
	š[\ÈH	X^š[\ÊHÈ	[˜Ø]YHYNÈœ™XZÎÈBˆYˆ
	‹Oš\Ñš[J
JHÈ	ž]\È
ÏH	‹O™Ù]Ú^™J
NÈ	š[\ÊÊÎÈBˆBˆHØ]Ú
›ÝØX›H	JHÈÊˆ6)ö«ö,H6+¶b6)öa¶+öaˆ6o¶b6-6aÈ6*6)È6+¶-ö)È6avb6)ö+6aÈ6-6+ö#6aöav)öaˆ6av`¶+ö)ö,H6+6,¶)¶ã6,v)È6*6,vavã8 #6«ö,v+ö)öa¶ã6aH
‹ÈBˆ™]\›ˆÉØž]\ÉÏO‰ž]\Ë	Ùš[\ÉÏO‰š[\Ë	Ý[˜Ø]Y	ÏO‰[˜Ø]YNÂŸB™[˜Ý[ÛˆÝŒŒWÙ›]Øž]\Ê	Š^Âˆ	J›Ø]
IŽÈ	[š]ÏVÉö*6)öã6*‰Ë	öªvã6a6b6*6)öã6*‰Ë	öav«ö)ö*6)öã6*‰Ë	ö«öã6«ö)ö*6)öã6*‰Ë	ö*¶,v)ö*6)öã6*‰×NÈ	OLÂˆÚ[H
	LL	‰ˆ	OÛÝ[
	[š]ÊKLJHÈ	‹ÏLLÈ	JÊÎÈBˆ™]\›ˆ›Ý[™
	‹JK‰È	Ë‰[š]ÖÉWNÂŸB‚‹ÊˆOOOOOOOOOOOOOOOOHŒŒÎˆ6+6a6,ö)ö*ˆ6`v.v)öa6ªv)ö,v*6,v)öaˆ
6)öava¶ã6*ŠHOOOOOOOOOOOOOOOOH
‹Âœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹ØXÝ]™K\Ù\ÜÚ[ÛœÉË[˜Ý[ÛŠ		‹	J^Âˆ	›ÝÜÈHŽŽ˜[
”ÑSPÕËšYË\Ù\—ÚYË™]šXÙWÝ\KË™]šXÙWÚYË™]šXÙWÛ[Ù[Ë˜Ü™X]YØ]ˆ’SJÓÓÐU
ÓÐSTÐÑJ\Ë™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ\Ë›\ÝÛ˜[YK	ÉÊJJH\Ù\—Û˜[YK‹]H›ÛWÝ]Bˆ”“ÓH\Ù\—ÜÙ\ÜÚ[ÛœÈÂˆ“ÒSˆ\Ù\œÈ\ÈÓˆ\ËšYHË\Ù\—ÚYˆQ•“ÒSˆ›Û\ÈˆÓˆ‹šYH\Ëœ›ÛWÚYˆÒT‘HËœ™]›ÚÙYØ]TÈ•SˆÔ‘Tˆ–HË˜Ü™X]YØ]TÐÈSRULŠNÂˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜË	ØÛÝ[	ÏO˜ÛÝ[
	›ÝÜÊWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹ØXÝ]™K\Ù\ÜÚ[ÛœËÜ™]›ÚÙIË[˜Ý[ÛŠ		‹	J^Âˆ	˜]ÈH	–ÉÜÙ\ÜÚ[Û—ÚYÉ×HÏÈ[ÂˆYˆ
Z\×Ø\œ˜^J	˜]ÊHI˜]ÈÛÝ[
	˜]ÊOL
HŽ™\œ›ÜŠ	ö*6ã6aˆ6ìH6*¶)È6ívì6ì6a¶-6,ö*ˆ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+Ë‰Ë
NÂˆ	YÏV×NÂˆ›Ü™XXÚ
	˜]È\È	Y
HÂˆYˆ

Z\×Ú[
	Y
H	‰ˆZ\×ÜÝš[™Ê	Y
JHXÝ\WÙYÚ]

Ýš[™ÊIY
H
[
IYJHŽ™\œ›ÜŠ	ö-6a¶)ö,öaÈ6a¶-6,ö*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‹‰Ë
NÂˆ	YÖ×OJ[
IYÂˆBˆ	YÏX\œ˜^WÝ˜[Y\Ê\œ˜^WÝ[š\]YJ	YÊJNÂˆ	X\šÜÏZ[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	YÊK	ÏÉÊJNÂˆ	ÏQŽŽœÊ
NÂˆ	ËO˜™YÚ[•˜[œØXÝ[ÛŠ
NÂˆžHÂˆ	Ú[™ÙYQŽŽœ[Š•TUH\Ù\—ÜÙ\ÜÚ[ÛœÈÑU™]›ÚÙYØ]S“ÕÊ
HÒT‘H™]›ÚÙYØ]TÈ•SS‘YSˆ
	X\šÜÊH‹	YÊKOœ›ÝÐÛÝ[

NÂˆŽŽœ[Š’S”ÑT•S•ÈXÝ]š]WÛÙÜÊ\Ù\—ÚY]™[Y]JHSQTÊË	Ù]šXÙWÜ™]›ÚÙYØ[ÉËÊH‹ÉVÉÚY	×KœÛÛ—Ù[˜ÛÙJÉØžIÏO‰VÉÚY	×K	Ü™\]Y\ÝYØÛÝ[	ÏO˜ÛÝ[
	YÊK	Ü™]›ÚÙYØÛÝ[	ÏO‰Ú[™ÙYJWJNÂˆ	ËO˜ÛÛ[Z]

NÂˆHØ]Ú
›ÝØX›H	JHÂˆYˆ
	ËOš[•˜[œØXÝ[ÛŠ
JH	ËOœ›Û˜XÚÊ
NÂˆ›ÝÈ	NÂˆBˆ™]\›ˆÉÛÚÉÏOYK	Ü™]›ÚÙYØÛÝ[	ÏO‰Ú[™ÙYNÂŸK˜[ÙKQRSŠNÂ‚‹ÊˆOOOOOOOOOOOOOOOOH6)ö`¶a6)öaH6*¶+vb6ã6a6ã
6b6)ö«ö,6)ö,vã6,¶a¶+6ã6,vaø #6)öã6)ö`¶a6)öaH6*6ã6aˆ6ªv)ö,v*6,v)öaˆ6*6)È6*¶(öã6ã6+È6«öã6,va¶+öaÊHOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÚ[—ÝX›\Ê
HÂˆžHÈŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ[™[ÜžWÚ][WÝ\\È
ˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ˜[YHTÒTŠLŒ
H“Õ•Sˆ[š]TÒTŠÌ
H•Sˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÈHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ÜÝ\™\ÜÙY^Ù\[ÛŽˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆžHÈŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈ[™[ÜžWÝ˜[œÙ™\œÈ
ˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ][WÝ\WÚYS•“Õ•Sˆœ›ÛWÝ\Ù\—ÚYS••Sˆ×Ý\Ù\—ÚYS•“Õ•Sˆ]X[]HS•“Õ•SˆÝ]\ÈTÒTŠMJH“Õ•SQUS	Ü[™[™ÉËˆ˜[œÙ™\˜X›HS–RS•
JH“Õ•SQUSKˆ›ÝHTÒTŠMJH•SˆÜ™X]YØžHS••SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆÛÛ™š\›YYØ]UUSQH•SˆÛÛ™š\›YYØžHS••Sˆ™Z™XÝYØ]UUSQH•SˆS‘VYÚ]Ú][H
][WÝ\WÚY
KˆS‘VYÚ]Ùœ›ÛH
œ›ÛWÝ\Ù\—ÚY
KˆS‘VYÚ]ÝÈ
×Ý\Ù\—ÚY
KˆS‘VYÚ]ÜÝ]\È
Ý]\ÊBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÈHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ÜÝ\™\ÜÙY^Ù\[ÛŽˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆËÈ6*6,v)öã6+öã6*¶)ö*6ã6,ø #6aö)öã6ã6ªvaÈ6)öã6aˆ6+6+öb6a6,v)È6o¶ã6-6)ö,ˆ6)ö`v,¶b6+öaˆ6`¶)ö*6a6ã6*ˆ0ªöav+6b6,ˆ6)öa¶*¶`¶)öa6av+6+ö+ð®È6,ö)ö+¶*¶aø #6)öa¶+ÂˆžHÈŽŽœ[ŠSTˆP“H[™[ÜžWÝ˜[œÙ™\œÈQÓÓSSˆ˜[œÙ™\˜X›HS–RS•
JH“Õ•SQUSHŠNÈHØ]Ú
›ÝØX›H	JHÈÊˆ6,ö*¶b6aˆ6)ö,ˆ6`¶*6a6b6+6b6+È6+ö)ö,v+È
‹ÈBŸB‹ËÈ6avb6+6b6+öã6*¶(öã6ã6+ö-6+öaöe6aö,H6ªv)ö,v*6,H6*6aÈ6*¶`vªvã6ªH6a¶b6.H6`¶a6aH
6av+6avb6.H6+ö,vã6)ö`v*¶ã8 #6aö)öã6*¶(öã6ã6+ö-6+öaÈ6ava¶aö)öã6av+6avb6.H6*¶+vb6ã6a6ã8 #6aö)öã6*¶(öã6ã6+ö-6+öaÊB‹ËÈ6`v`¶-È6)ö`¶a6)öavã6ªvaÈ6b6)ö`¶.v)öbÈ6+v+ö)ö`¶a6ã6ªx #6*6)ö,H6*6aÈ6)öã6aˆ6ªv)ö,v*6,H6*¶+vb6ã6a6+ö)ö+öaÈ6-6+öaø #6)öa¶+È6a¶av)öã6-6+ö)ö+öaÈ6avã8 #6-6b6a¶+È
6a¶aÈ6aöavaöe6)öa¶b6)ö.H6`¶a6aH6,ö)öav)öa¶aÊB‹ËÈ˜[œÙ™\˜X›WØ˜[[˜ÙHH6*6+¶-6ã6)ö,ˆ6avb6+6b6+öã6ªvaÈ6)ö+6)ö,¶aöe6)öa¶*¶`¶)öa6av+6+ö+È6*6aÈ6+öã6«ö,v)öaˆ6,v)È6+ö)ö,v+Â™[˜Ý[ÛˆÚ[—Ø˜[[˜ÙJ	\Ù\’Y
HÂˆÚ[—ÝX›\Ê
NÂˆ™]\›ˆŽŽ˜[
”ÑSPÕ]šY][WÝ\WÚY]›˜[YK][š]ˆÓÐSTÐÑJÕSJÐTÑHÒSˆ×Ý\Ù\—ÚYOÈS‘œÝ]\ÏIØÛÛ™š\›YY	ÈSˆœ]X[]HSÑHS‘
K
BˆHÓÐSTÐÑJÕSJÐTÑHÒSˆ™œ›ÛWÝ\Ù\—ÚYOÈS‘œÝ]\ÏIØÛÛ™š\›YY	ÈSˆœ]X[]HSÑHS‘
K
HTÈ˜[[˜ÙKˆÓÐSTÐÑJÕSJÐTÑHÒSˆ×Ý\Ù\—ÚYOÈS‘œÝ]\ÏIØÛÛ™š\›YY	ÈS‘˜[œÙ™\˜X›OLHSˆœ]X[]HSÑHS‘
K
BˆHÓÐSTÐÑJÕSJÐTÑHÒSˆ™œ›ÛWÝ\Ù\—ÚYOÈS‘œÝ]\ÏIØÛÛ™š\›YY	ÈSˆœ]X[]HSÑHS‘
K
HTÈ˜[œÙ™\˜X›WØ˜[[˜ÙKˆPV
ÐTÑHÒSˆ×Ý\Ù\—ÚYOÈSˆHSÑHS‘
H\×Ü™XÙZ]™Yˆ”“ÓH[™[ÜžWÚ][WÝ\\È]ˆQ•“ÒSˆ[™[ÜžWÝ˜[œÙ™\œÈÓˆš][WÝ\WÚYH]šYˆÒT‘H]š\×ØXÝ]™OLBˆÔ“ÕT–H]šY]›˜[YK][š]ˆU’S‘È\×Ü™XÙZ]™YLBˆÔ‘Tˆ–H]›˜[YH‹É\Ù\’Y	\Ù\’Y	\Ù\’Y	\Ù\’Y	\Ù\’YJNÂŸB‹ËÈ6avb6+6b6+öã6d0ªö`¶)ö*6a8 #6)öa¶*¶`¶)öa6*6aÈ6+öã6«ö,v)öa°®È6ã6ªH6ªv)ö,v*6,H6*6,v)öã6ã6ªH6a¶b6.H6`¶a6aH6av-6+¶-H
6*6,v)öã6*6,v,v,öã6aöa¶«ö)öaH6*¶+vb6ã6a6d6av+6+ö+ÊB™[˜Ý[ÛˆÚ[—Ý˜[œÙ™\˜X›WØ˜[[˜ÙJ	\Ù\’Y	][U\RY
HÂˆÚ[—ÝX›\Ê
NÂˆ	›ÝÈHŽŽ›Û™J”ÑSPÕˆÓÐSTÐÑJÕSJÐTÑHÒSˆ×Ý\Ù\—ÚYOÈS‘Ý]\ÏIØÛÛ™š\›YY	ÈS‘˜[œÙ™\˜X›OLHSˆ]X[]HSÑHS‘
K
BˆHÓÐSTÐÑJÕSJÐTÑHÒSˆœ›ÛWÝ\Ù\—ÚYOÈS‘Ý]\ÏIØÛÛ™š\›YY	ÈSˆ]X[]HSÑHS‘
K
H‚ˆ”“ÓH[™[ÜžWÝ˜[œÙ™\œÈÒT‘H][WÝ\WÚYOÈ‹É\Ù\’Y	\Ù\’Y	][U\RYJNÂˆ™]\›ˆ
[
J	›ÝÖÉØ‰×HÏÈ
NÂŸB‚‹ËÈKKKH6av+öã6,vã6*ˆ6)öa¶b6)ö.H6)ö`¶a6)öaH
6)ö+öavã6aŠHKKKB‹ËÈÚ\™Y[™›ÚYÔÐH™XYÛÛ˜XÝˆ\œÛÛ˜[[™[ÜžH\È[Ø^\ÈØÛÜYÈHÙ\ÜÚ[Û‹‚œ›Ý]J	ÑÑU	Ë	ËØ\KÚ[™[ÜžKØ˜[[˜ÙIË[˜Ý[ÛŠ		‹	J^Ü™]\›ˆÉÚ][\ÉÏO—Ú[—Ø˜[[˜ÙJ
[
IVÉÚY	×JWNßJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÚ[™[ÜžKÚ][K]\\ÉË[˜Ý[ÛŠ		‹	J^×Ú[—ÝX›\Ê
NÜ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕY˜[YK[š]”“ÓH[™[ÜžWÚ][WÝ\\ÈÒT‘H\×ØXÝ]™OLHÔ‘Tˆ–H˜[YHŠWNßJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÚ[™[ÜžKÜ™XÚ\Y[ÉË[˜Ý[ÛŠ		‹	J^Âˆ™]\›ˆÉÜ›Û\ÉÏO‘ŽŽ˜[
”ÑSPÕTÕSÕ‹šY‹]H”“ÓH›Û\Èˆ“ÒSˆ\Ù\œÈHÓˆKœ›ÛWÚY\‹šYÒT‘HKš\×ØXÝ]™OLHÔ‘Tˆ–H‹]HŠKˆ	Ý\Ù\œÉÏO‘ŽŽ˜[
”ÑSPÕKšYKœ›ÛWÚY’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH˜[YK‹]H›ÛWÝ]H”“ÓH\Ù\œÈH“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYÒT‘HKš\×ØXÝ]™OLHS‘KšYÈÔ‘Tˆ–H‹]KK›\ÝÛ˜[YKK™š\œÝÛ˜[YH‹Ê[
IVÉÚY	×WJWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÚ[™[ÜžKÜ[™[™ÉË[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÜ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕšYœ]X[]K››ÝK˜Ü™X]YØ]˜[œÙ™\˜X›K]›˜[YH][WÛ˜[YK][š]ˆ’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJHœ›ÛWÛ˜[YBˆ”“ÓH[™[ÜžWÝ˜[œÙ™\œÈ“ÒSˆ[™[ÜžWÚ][WÝ\\È]Óˆ]šY]š][WÝ\WÚYQ•“ÒSˆ\Ù\œÈHÓˆKšY]™œ›ÛWÝ\Ù\—ÚYˆÒT‘H×Ý\Ù\—ÚYOÈS‘œÝ]\ÏIÜ[™[™ÉÈÔ‘Tˆ–H˜Ü™X]YØ]TÐËšYTÐÈ‹Ê[
IVÉÚY	×WJWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÚ[™[ÜžKÚ\ÝÜžIË[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÜ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕšYœ]X[]K››ÝKœÝ]\Ë˜Ü™X]YØ]˜ÛÛ™š\›YYØ]œ™Z™XÝYØ]˜[œÙ™\˜X›K]›˜[YH][WÛ˜[YK][š]ˆ’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJHœ›ÛWÛ˜[YKˆ’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH×Û˜[YBˆ”“ÓH[™[ÜžWÝ˜[œÙ™\œÈ“ÒSˆ[™[ÜžWÚ][WÝ\\È]Óˆ]šY]š][WÝ\WÚYQ•“ÒSˆ\Ù\œÈHÓˆKšY]™œ›ÛWÝ\Ù\—ÚY“ÒSˆ\Ù\œÈHÓˆKšY]×Ý\Ù\—ÚYˆÒT‘H™œ›ÛWÝ\Ù\—ÚYOÈÔˆ×Ý\Ù\—ÚYOÈÔ‘Tˆ–H˜Ü™X]YØ]TÐËšYTÐÈSRUL‹Ê[
IVÉÚY	×K
[
IVÉÚY	×WJWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ú[™[ÜžKÚ][K]\\ÉË[˜Ý[ÛŠ		‹	J^ÈÚ[—ÝX›\Ê
NÈ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕ
ˆ”“ÓH[™[ÜžWÚ][WÝ\\ÈÔ‘Tˆ–H\×ØXÝ]™HTÐË˜[YHŠWNÈK˜[ÙKQRSŠNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹Ú[™[ÜžKÚ][K]\\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÂˆ	˜[YHHš[J	–ÉÛ˜[YI×HÏÈ	ÉÊNÈYˆ
	˜[YOOOIÉÊHŽ™\œ›ÜŠ	öa¶)öaH6`¶a6aH6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆŽŽœ[Š’S”ÑT•S•È[™[ÜžWÚ][WÝ\\Ê˜[YK[š]
HSQTÊËÊH‹É˜[YKš[J	–ÉÝ[š]	×HÏÈ	ÉÊHÎˆ[JNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂœ›Ý]J	ÔU	Ë	ËØ\KØYZ[‹Ú[™[ÜžKÚ][K]\\ËÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÂˆ	˜[YHHš[J	–ÉÛ˜[YI×HÏÈ	ÉÊNÈ	[š]Hš[J	–ÉÝ[š]	×HÏÈ	ÉÊHÎˆ[È	XÝ]™HH\œ˜^WÚÙ^WÙ^\ÝÊ	Ú\×ØXÝ]™IË	ŠHÈ
[
HHI–ÉÚ\×ØXÝ]™I×HˆNÂˆŽŽœ[Š•TUH[™[ÜžWÚ][WÝ\\ÈÑU˜[YOPÓÐSTÐÑJ•SQŠË	ÉÊK˜[YJK[š]OË\×ØXÝ]™OOÈÒT‘HYOÈ‹É˜[YK	[š]	XÝ]™K
[
IÉÚY	×WJNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂ‚‹ËÈ6b6)ö«ö,6)ö,vã6)öb6a6ã6aöe6)ö+öavã6aˆ6*6aÈ6ã6ªH6-6+¶-v&È6av*öa6aö,H6*¶+vb6ã6a6+öã6«ö,v#6a¶ã6)ö,¶ava¶+È6*¶(öã6ã6+È6«öã6,va¶+öaÈ6+ö,H6*6,va¶)öavaÈ6)ö,ö*‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KØYZ[‹Ú[™[ÜžKØ\ÜÚYÛ‰Ë[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÂˆ	][U\RYJ[
J	–ÉÚ][WÝ\WÚY	×OÏÌ
NÈ	Õ\Ù\J[
J	–ÉÝ×Ý\Ù\—ÚY	×OÏÌ
NÈ	]OJ[
J	–ÉÜ]X[]I×OÏÌ
NÂˆ	˜[œÙ™\˜X›HH\œ˜^WÚÙ^WÙ^\ÝÊ	Ý˜[œÙ™\˜X›IË	ŠHÈ
[
HHI–ÉÝ˜[œÙ™\˜X›I×HˆNÂˆYˆ
I][U\RYIÕ\Ù\ˆ	]OOOL
HŽ™\œ›ÜŠ	ö)ö-öa6)ö.v)ö*ˆ6a¶)ö`¶-H6)ö,ö*‰ËŒŠNÂˆYˆ
QŽŽ›Û™J”ÑSPÕY”“ÓH[™[ÜžWÚ][WÝ\\ÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹É][U\RYJJHŽ™\œ›ÜŠ	öa¶b6.H6`¶a6aH6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆYˆ
QŽŽ›Û™J”ÑSPÕY”“ÓH\Ù\œÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉÕ\Ù\—JJHŽ™\œ›ÜŠ	öªv)ö,v*6,H6«öã6,va¶+öaÈ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆŽŽœ[Š’S”ÑT•S•È[™[ÜžWÝ˜[œÙ™\œÊ][WÝ\WÚYœ›ÛWÝ\Ù\—ÚY×Ý\Ù\—ÚY]X[]KÝ]\Ë˜[œÙ™\˜X›K›ÝKÜ™X]YØžJHSQTÊË•SËË	Ü[™[™ÉËËËÊH‹ˆÉ][U\RY	Õ\Ù\‹	]K	˜[œÙ™\˜X›Kš[J	–ÉÛ›ÝI×OÏÉÉÊOÎ›[
[
IVÉÚY	×WJNÂˆžHÈ\ÚŽ››ÝYžJÉÕ\Ù\—K	ö)ö`¶a6)öaH6*¶+vb6ã6a6ã6+6+öã6+ÉË	öã6ªH6`¶a6aH6*6,v)öã6*¶(öã6ã6+È6+ö,vã6)ö`v*ˆ6*¶b6,ö-È6av+öã6,H6,ö)öav)öa¶aÈ6*6aÈ6-6av)È6b6)ö«ö,6)ö,H6-6+öaÈ6)ö,ö*‹‰ËÉÝ\IÏO‰Ú[™[ÜžWØ\ÜÚYÛ™Y	×JNÈHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ÜÝ\™\ÜÙY^Ù\[ÛŽˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆ™]\›ˆÉÛÚÉÏOYWNÂŸK˜[ÙKQRSŠNÂ‚‹ËÈ6+ö`v*¶,H6ªva6*¶+vb6ã6a8 #6aö)È6*6,v)öã6«ö,¶)ö,v-8 #6«öã6,vã6+ö,H6o¶a¶a
6`vã6a6*¶,H6*6,H6)ö,ö)ö,È6a¶b6.H6`¶a6aH6b6*6)ö,¶aöe6,¶av)öa¶ã
Bœ›Ý]J	ÑÑU	Ë	ËØ\KØYZ[‹Ú[™[ÜžKÛYÙ\‰Ë[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÂˆ	ÏVÈœÝ]\ÏIØÛÛ™š\›YY	È—NÈ	V×NÂˆYˆ
Y[\J	ÑÑUÉÚ][WÝ\WÚY	×JJHÈ	Ö×OIÝš][WÝ\WÚYOÉÎÈ	–×OJ[
IÑÑUÉÚ][WÝ\WÚY	×NÈBˆYˆ
Y[\J	ÑÑUÉÙœ›ÛI×JJHÈ	Ö×OIÝ˜ÛÛ™š\›YYØ]HÉÎÈ	–×OIÑÑUÉÙœ›ÛI×K‰ÈŒŒ	ÎÈBˆYˆ
Y[\J	ÑÑUÉÝÉ×JJHÈ	Ö×OIÝ˜ÛÛ™š\›YYØ]HÉÎÈ	–×OIÑÑUÉÝÉ×K‰ÈŒÎNNNIÎÈBˆ	Ú\™HH[\ÙJ	ÈS‘	Ë	ÊNÂˆ	›ÝÜÈHŽŽ˜[
”ÑSPÕšYœ]X[]K››ÝK˜Ü™X]YØ]˜ÛÛ™š\›YYØ]˜[œÙ™\˜X›K]›˜[YH][WÛ˜[YK][š]ˆ’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJHœ›ÛWÛ˜[YKˆ’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH×Û˜[YBˆ”“ÓH[™[ÜžWÝ˜[œÙ™\œÈ“ÒSˆ[™[ÜžWÚ][WÝ\\È]Óˆ]šY]š][WÝ\WÚYˆQ•“ÒSˆ\Ù\œÈHÓˆKšY]™œ›ÛWÝ\Ù\—ÚY“ÒSˆ\Ù\œÈHÓˆKšY]×Ý\Ù\—ÚYS‘Kš\×ØXÝ]™OLBˆÒT‘H	Ú\™HÔ‘Tˆ–H˜Ü™X]YØ]TÐËšYTÐÈSRUL‹	ŠNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	‰ŒÊHÈ	ŒÖÉØÜ™X]YØ]Ù˜I×HH˜WÙ]][YJ	ŒÖÉØÜ™X]YØ]	×JNÈ	ŒÖÉØÛÛ™š\›YYØ]Ù˜I×HH˜WÙ]][YJ	ŒÖÉØÛÛ™š\›YYØ]	×JNÈH[œÙ]
	ŒÊNÂˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜ×NÂŸJNÂ‹ËÈ6*¶+vb6ã6a6*¶.v+ö)ö+öã6)ö,ˆ6avb6+6b6+öã6d6*¶(öã6ã6+ö-6+öaöe6+¶b6+öaH6*6aÈ6-6+¶-H6+öã6«ö,H
6a¶ã6)ö,¶ava¶+È6*¶(öã6ã6+È6«öã6,va¶+öaÊBœ›Ý]J	ÔÔÕ	Ë	ËØ\KÚ[™[ÜžKÙ[]™\‰Ë[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÂˆ	][U\RYJ[
J	–ÉÚ][WÝ\WÚY	×OÏÌ
NÈ	Õ\Ù\J[
J	–ÉÝ×Ý\Ù\—ÚY	×OÏÌ
NÈ	]OJ[
J	–ÉÜ]X[]I×OÏÌ
NÂˆËÈ6(¶ã6)È6+¶b6+öd6«öã6,va¶+öaöe6+6+öã6+È6av+6)ö,ˆ6)ö,ö*ˆ6)öã6aˆ6`¶a6aH6,v)È6*6)ö,ˆ6aöaH6*6aÈ6-6+¶-H6+öã6«ö,vã6ava¶*¶`¶a6ªva¶+ö'È6o¶ã6-8 #6`v,v-Žˆ6*6a6aÂˆ	˜[œÙ™\˜X›HH\œ˜^WÚÙ^WÙ^\ÝÊ	Ý˜[œÙ™\˜X›IË	ŠHÈ
[
HHI–ÉÝ˜[œÙ™\˜X›I×HˆNÂˆYˆ
I][U\RYIÕ\Ù\ˆ	]OOOL
HŽ™\œ›ÜŠ	ö)ö-öa6)ö.v)ö*ˆ6a¶)ö`¶-H6)ö,ö*‰ËŒŠNÂˆYˆ
	Õ\Ù\ˆOOH
[
IVÉÚY	×JHŽ™\œ›ÜŠ	öa¶avã8 #6*¶b6)öa¶ã6+È6*6aÈ6+¶b6+ö*¶)öaˆ6*¶+vb6ã6a6+öaöã6+ÉËŒŠNÂˆYˆ
QŽŽ›Û™J”ÑSPÕY”“ÓH[™[ÜžWÚ][WÝ\\ÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹É][U\RYJJHŽ™\œ›ÜŠ	öa¶b6.H6`¶a6aH6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆYˆ
QŽŽ›Û™J”ÑSPÕY”“ÓH\Ù\œÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉÕ\Ù\—JJHŽ™\œ›ÜŠ	öªv)ö,v*6,H6«öã6,va¶+öaÈ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆYˆ
	]Hˆ
HÂˆËÈ6`v`¶-È6*6+¶-6ã6)ö,ˆ6avb6+6b6+öã6ªvaÈ6+¶b6+öd6)öã6aˆ6ªv)ö,v*6,H6)ö+6)ö,¶aöe6)öa¶*¶`¶)öa6av+6+ö+È6(¶aˆ6,v)È6+ö)ö,v+È6`¶)ö*6a6*¶+vb6ã6a6*6aÈ6+öã6«ö,vã6)ö,ö*‚ˆ	˜[HÚ[—Ý˜[œÙ™\˜X›WØ˜[[˜ÙJ
[
IVÉÚY	×K	][U\RY
NÂˆYˆ
	]Hˆ	˜[
HŽ™\œ›ÜŠ¶avb6+6b6+öã6d6`¶)ö*6a8 #6)öa¶*¶`¶)öa6d6-6av)È6ªv)ö`vã6a¶ã6,ö*ˆ
6avb6+6b6+öã6`¶)ö*6a8 #6)öa¶*¶`¶)öa6`v.va6ãˆÉ˜[JH‹ŒŠNÂˆBˆŽŽœ[Š’S”ÑT•S•È[™[ÜžWÝ˜[œÙ™\œÊ][WÝ\WÚYœ›ÛWÝ\Ù\—ÚY×Ý\Ù\—ÚY]X[]KÝ]\Ë˜[œÙ™\˜X›K›ÝKÜ™X]YØžJHSQTÊËËËË	Ü[™[™ÉËËËÊH‹ˆÉ][U\RY
[
IVÉÚY	×K	Õ\Ù\‹	]K	˜[œÙ™\˜X›Kš[J	–ÉÛ›ÝI×OÏÉÉÊOÎ›[
[
IVÉÚY	×WJNÂˆžHÈ\ÚŽ››ÝYžJÉÕ\Ù\—K	ö)ö`¶a6)öaH6*¶+vb6ã6a6ã6+6+öã6+ÉËš[J
	VÉÙš\œÝÛ˜[YI×OÏÉÉÊK‰È	ËŠ	VÉÛ\ÝÛ˜[YI×OÏÉÉÊJK‰È6)ö`¶a6)öavã6,v)È6*6,v)öã6*¶(öã6ã6+È6+ö,vã6)ö`v*ˆ6*6aÈ6-6av)È6*¶+vb6ã6a6+ö)ö+öaÈ6)ö,ö*‹‰ËÉÝ\IÏO‰Ú[™[ÜžWØ\ÜÚYÛ™Y	×JNÈHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ÜÝ\™\ÜÙY^Ù\[ÛŽˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈBˆ™]\›ˆÉÛÚÉÏOYWNÂŸJNÂ‹ËÈ6*¶(öã6ã6+È6+ö,vã6)ö`v*ˆ6ã6ªH6*¶+vb6ã6a6*¶b6,ö-È6«öã6,va¶+öaÈ
6`v`¶-È6+¶b6+È6«öã6,va¶+öaÈ6av+6)ö,ˆ6)ö,ö*ŠBœ›Ý]J	ÔÔÕ	Ë	ËØ\KÚ[™[ÜžKØÛÛ™š\›KÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÂˆ	HŽŽ›Û™J”ÑSPÕ
ˆ”“ÓH[™[ÜžWÝ˜[œÙ™\œÈÒT‘HYOÈ‹Ê[
IÉÚY	×WJNÂˆYˆ
I
HŽ™\œ›ÜŠ	öã6)ö`v*ˆ6a¶-6+ÉË
NÂˆYˆ

[
IÉÝ×Ý\Ù\—ÚY	×HOOH
[
IVÉÚY	×JHŽ™\œ›ÜŠ	ö)ö+6)ö,¶aöe6*¶(öã6ã6+È6)öã6aˆ6*¶+vb6ã6a6,v)È6a¶+ö)ö,vã6+ÉËÊNÂˆYˆ
	ÉÜÝ]\É×HOOH	Ü[™[™ÉÊHŽ™\œ›ÜŠ	ö)öã6aˆ6*¶+vb6ã6a6`¶*6a6)öbÈ6*6,v,v,öã6-6+öaÈ6)ö,ö*‰ËŒŠNÂˆŽŽœ[Š•TUH[™[ÜžWÝ˜[œÙ™\œÈÑUÝ]\ÏIØÛÛ™š\›YY	ËÛÛ™š\›YYØ]S“ÕÊ
KÛÛ™š\›YYØžOOÈÒT‘HYOÈ‹Ê[
IVÉÚY	×K
[
IÉÚY	×WJNÂˆŽŽœ[Š’S”ÑT•S•ÈXÝ]š]WÛÙÜÊ\Ù\—ÚY]™[Y]JHSQTÊË	Ú[™[ÜžWØÛÛ™š\›YY	ËÊH‹Ê[
IVÉÚY	×KœÛÛ—Ù[˜ÛÙJÉÝ˜[œÙ™\—ÚY	ÏOŠ[
IÉÚY	×WK”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑJWJNÂˆYˆ
Y[\J	ÉÙœ›ÛWÝ\Ù\—ÚY	×JJHÈžHÈ\ÚŽ››ÝYžJÊ[
IÉÙœ›ÛWÝ\Ù\—ÚY	×WK	ö*¶(öã6ã6+È6+ö,vã6)ö`v*ˆ6)ö`¶a6)öaIËš[J
	VÉÙš\œÝÛ˜[YI×OÏÉÉÊK‰È	ËŠ	VÉÛ\ÝÛ˜[YI×OÏÉÉÊJK‰È6+ö,vã6)ö`v*ˆ6)ö`¶a6)öaH6,v)È6*¶(öã6ã6+È6ªv,v+Ë‰ËÉÝ\IÏO‰Ú[™[ÜžWØÛÛ™š\›YY	×JNÈHØ]Ú
›ÝØX›H	JHÈ\œ›Ü—ÛÙÊ	ÜÝ\™\ÜÙY^Ù\[ÛŽˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÈHBˆ™]\›ˆÉÛÚÉÏOYWNÂŸJNÂ‹ËÈ6,v+È6ã6ªH6*¶+vb6ã6a6*¶b6,ö-È6«öã6,va¶+öaÈ
6av*öa6)öbÈ6+ö,H6-vb6,v*ˆ6)ö-6*¶*6)öaÈ6*6b6+öaŠBœ›Ý]J	ÔÔÕ	Ë	ËØ\KÚ[™[ÜžKÜ™Z™XÝÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÚ[—ÝX›\Ê
NÂˆ	HŽŽ›Û™J”ÑSPÕ
ˆ”“ÓH[™[ÜžWÝ˜[œÙ™\œÈÒT‘HYOÈ‹Ê[
IÉÚY	×WJNÂˆYˆ
I
HŽ™\œ›ÜŠ	öã6)ö`v*ˆ6a¶-6+ÉË
NÂˆYˆ

[
IÉÝ×Ý\Ù\—ÚY	×HOOH
[
IVÉÚY	×JHŽ™\œ›ÜŠ	ö)ö+6)ö,¶aöe6,v+È6)öã6aˆ6*¶+vb6ã6a6,v)È6a¶+ö)ö,vã6+ÉËÊNÂˆYˆ
	ÉÜÝ]\É×HOOH	Ü[™[™ÉÊHŽ™\œ›ÜŠ	ö)öã6aˆ6*¶+vb6ã6a6`¶*6a6)öbÈ6*6,v,v,öã6-6+öaÈ6)ö,ö*‰ËŒŠNÂˆŽŽœ[Š•TUH[™[ÜžWÝ˜[œÙ™\œÈÑUÝ]\ÏIÜ™Z™XÝY	Ë™Z™XÝYØ]S“ÕÊ
HÒT‘HYOÈ‹Ê[
IÉÚY	×WJNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸJNÂ‚‚‚‹ÊˆOOOOOOOOOOOOOOOOH6,ö,vb6ã6,È6av+ö)ö,v,ÈOOOOOOOOOOOOOOOOH
‹Â™[˜Ý[ÛˆÜÜÝ—ÝX›\Ê
^ÂˆÝ]XÈ	Û™OY˜[ÙNÈYŠ	Û™JH™]\›ŽÈ	Û™O]YNÂˆËÈØÚ[XHÙ]\™[Û™ÜÈÈ\Þ[Y[›Ý]™\žHØÚÛÛ\Ù\šXÙHYÙH™\]Y\Ý‚ˆËÈÛˆÚ\™YÜÝ[™ÈÙHØ[››Ý\ÜÝ[YHTÝH\È[˜X›YˆHÚÜ[]™YX\šÙ\‚ˆËÈØÛÜYÈ\È^XÝ›Ý]\ËœZ[™]™[ÈÞ™[œÈÙˆÔ‘PUKÐST‹ÑSUBˆËÈÝ][Y[Èœ›ÛH[›š[™ÈÛˆXXÚ™\]Y\ÝˆHX\šÙ\ˆ\ÈÛ›HÜ™X]YˆËÈY\ˆH™\]Z\™YØÚ[XH\È™Y[ˆÚXÚÙY™[ÝË‚ˆ	ØÚ[XSX\šÙ\\š[JÞ\×ÙÙ]Ý[\Ù\Š
K	ËÉÊK‰ËÚÚ]X\‹\ÜÝ‹\ØÚ[XKIËœÝXœÝŠ\Ú
	ÜÚLM‰Ë×Ñ’SW×Ë‰ß	Ëš[[][YJ×Ñ’SW×ÊK‰ß	Ëš[\Ú^™J×Ñ’SW×ÊJKŒ
K‰Ëœ™XYIÎÂˆYŠ\×Ùš[J	ØÚ[XSX\šÙ\ŠH	‰ˆ
[YJ
KJ[
Pš[[][YJ	ØÚ[XSX\šÙ\ŠJOŒ
H™]\›ŽÂˆ	Ü[VÂˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWØÛÛ\[šY\È
ˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ˜[YHTÒTŠMJH“Õ•SˆX[˜YÙ\—Û˜[YHTÒTŠML
H•SˆÛ™HTÒTŠL
H•SˆY™\ÜÈTÒTŠL
H•SˆX[˜YÙ\—Û[Øš[HTÒTŠÌ
H•Sˆ[™[™WÜÛ™HTÒTŠÌ
H•Sˆ]]YHPÒSPS
LÊH•SˆÛ™Ú]YHPÒSPS
LÊH•Sˆ™YÚ\Ý\™YÜØÚÛÛØÛÝ[S•“Õ•SQUSˆ™\™\Ù[]]™WØÛÝ[S•“Õ•SQUSˆÝ]\ÈTÒTŠÌ
H“Õ•SQUS	ö`v.v)öa	Ëˆ›Ùš[WØÛÛ\]HS–RS•
JH“Õ•SQUSˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÜÜØ×Û˜[YJ˜[YJKˆÑVHYÜÜØ×ØXÝ]™J\×ØXÝ]™JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÜØÚÛÛÈ
ˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆÛÙHTÒTŠ
H•Sˆ˜[YHTÒTŠMJH“Õ•SˆYXØ][Û˜[Ù\ÝšXÝTÒTŠ
H•SˆÙ[™\ˆS•SJ	ö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉË	öa¶)öav-6+¶-IÊH“Õ•SQUS	öa¶)öav-6+¶-IËˆÚYTÒTŠ
H•SˆYXØ][Û—Û]™[TÒTŠML
H•SˆØÚÛÛÝ\HTÒTŠML
H•SˆXÝ]š]WÜÝ\TÒTŠŒ
H•SˆXÝ]š]WÙ[™TÒTŠŒ
H•Sˆ[Ü›š[™×ÜÝ\TÒTŠŒ
H•Sˆ[Ü›š[™×Ù[™TÒTŠŒ
H•SˆY\››ÛÛ—ÜÝ\TÒTŠŒ
H•SˆY\››ÛÛ—Ù[™TÒTŠŒ
H•Sˆš]™\—ØÛÝ[S••SˆÝY[ØÛÝ[S••SˆY™\ÜÈTÒTŠÌ
H•SˆÛ™HTÒTŠ
H•Sˆ]]YHPÒSPS
LÊH•SˆÛ™Ú]YHPÒSPS
LÊH•SˆÝ]\ÈTÒTŠ
H“Õ•SQUS	ö*ö*6*¸ #6-6+öaÉËˆØØ][Û—Ü™YÚ\Ý\™YØ]UUSQH•Sˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÜÜÜ×ØÛÙJÛÙJKˆÑVHYÜÜÜ×Û˜[YJ˜[YJKˆÑVHYÜÜÜ×Ù\ÝšXÝ
YXØ][Û˜[Ù\ÝšXÝ
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\È
ˆØÚÛÛÚYS•“Õ•SˆÛÛ\[žWÚYS•“Õ•Sˆ\×Üš[X\žHS–RS•
JH“Õ•SQUSKˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ’SPT–HÑVJØÚÛÛÚYÛÛ\[žWÚY
KˆÑVHYÜÜÜØ×ØÛÛ\[žJÛÛ\[žWÚY
KˆÓÓ”ÕRS•š×ÜÜÜØ×ÜØÚÛÛ“Ô‘RQÓˆÑVJØÚÛÛÚY
H‘Q‘T‘SÑTÈØÚÛÛÜÙ\šXÙWÜØÚÛÛÊY
HÓˆSUHÐTÐÐQKˆÓÓ”ÕRS•š×ÜÜÜØ×ØÛÛ\[žH“Ô‘RQÓˆÑVJÛÛ\[žWÚY
H‘Q‘T‘SÑTÈØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÊY
HÓˆSUHÐTÐÐQBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\È
ˆYS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ]HTÒTŠMJH“Õ•SS’TUQKˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆÛÜÛÜ™\ˆS•“Õ•SQUSˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈ
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ[œÜXÝÜ—Ý\Ù\—ÚYS•“Õ•SˆÛY[Ý]ZYTÒTŠ
H•SˆYXØ][Û˜[Ù\ÝšXÝTÒTŠ
H•SˆÛÛ\[žWÚYS••SˆØÚÛÛÚYS••SˆØÚÛÛÙÙ[™\ˆS•SJ	ö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉË	öa¶)öav-6+¶-IÊH“Õ•SQUS	öa¶)öav-6+¶-IËˆ]WÝ™YHTÒTŠÊH•Sˆ]WÛ]\ˆTÒTŠJH•Sˆ]WÝÛÈTÒTŠŠH•Sˆ\˜[—ØÛÙHTÒTŠJH“Õ•SQUS	ö)öã6,v)öa‰Ëˆ]WÜ™YÚ[Û—ØÛÙHTÒTŠŠH•Sˆ™ZXÛWÝ\HTÒTŠL
H•Sˆ™ZXÛWØÛÛÜˆTÒTŠ
H•Sˆ\ÜÙ[™Ù\—ØÛÝ[S•“Õ•SQUSˆ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[S•“Õ•SQUSˆ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[S•“Õ•SQUSˆš]™\—ÙÙ[™\ˆS•SJ	ö+¶)öa¶aIË	ö(¶`¶)ÉË	öa¶)öav-6+¶-IÊH“Õ•SQUS	öa¶)öav-6+¶-IËˆÙ\YšXØ]WÜÝ]\ÈS•SJ	öav.v*¶*6,IË	öa¶)öav.v*¶*6,IË	ö)ö,v)ö)¶aÈ6a¶-6+ÉÊH“Õ•SQUS	ö)ö,v)ö)¶aÈ6a¶-6+ÉËˆš[Û][Û—Ù]HTÒTŠŒ
H•Sˆš[Û][Û—Ý[YHTÒTŠL
H•SˆØØ][Û—Ý^TÒTŠÌ
H•Sˆ]]YHPÒSPS
LÊH•SˆÛ™Ú]YHPÒSPS
LÊH•Sˆ\ØÜš\[ÛˆV•SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆÑVHYÜÜÚWÝ\Ù\Š[œÜXÝÜ—Ý\Ù\—ÚYÜ™X]YØ]
KˆÑVHYÜÜÚWØÛÛ\[žJÛÛ\[žWÚYÜ™X]YØ]
KˆÑVHYÜÜÚWÜØÚÛÛ
ØÚÛÛÚYÜ™X]YØ]
KˆÑVHYÜÜÚWÙ]Jš[Û][Û—Ù]JBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ
ˆ[œÜXÝ[Û—ÚY’QÒS•“Õ•Sˆš[Û][Û—Ý\WÚYS•“Õ•Sˆ’SPT–HÑVJ[œÜXÝ[Û—ÚYš[Û][Û—Ý\WÚY
KˆÑVHYÜÜÚ]—Ý\Jš[Û][Û—Ý\WÚY
KˆÓÓ”ÕRS•š×ÜÜÚ]—Ú[œÜXÝ[Ûˆ“Ô‘RQÓˆÑVJ[œÜXÝ[Û—ÚY
H‘Q‘T‘SÑTÈØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÊY
HÓˆSUHÐTÐÐQKˆÓÓ”ÕRS•š×ÜÜÚ]—Ý\H“Ô‘RQÓˆÑVJš[Û][Û—Ý\WÚY
H‘Q‘T‘SÑTÈØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÊY
HÓˆSUH‘TÕ’PÕˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÝ™ZXÛ\È
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ]WÝÛÈTÒTŠŠH“Õ•Sˆ]WÛ]\ˆTÒTŠJH“Õ•Sˆ]WÝ™YHTÒTŠÊH“Õ•Sˆ]WÜ™YÚ[Û—ØÛÙHTÒTŠŠH“Õ•Sˆ™ZXÛWÝ\HTÒTŠL
H•Sˆ™ZXÛWØÛÛÜˆTÒTŠ
H•Sˆ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[S•“Õ•SQUSˆ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[S•“Õ•SQUSˆš]™\—ÙÙ[™\ˆS•SJ	ö+¶)öa¶aIË	ö(¶`¶)ÉË	öa¶)öav-6+¶-IÊH“Õ•SQUS	öa¶)öav-6+¶-IËˆÙ\YšXØ]WÜÝ]\ÈS•SJ	öav.v*¶*6,IË	öa¶)öav.v*¶*6,IË	ö)ö,v)ö)¶aÈ6a¶-6+ÉÊH“Õ•SQUS	ö)ö,v)ö)¶aÈ6a¶-6+ÉËˆ\ÝÚ[œÜXÝ[Û—ÚY’QÒS••Sˆ\ÝÚ[œÜXÝ[Û—Ø]UUSQH•Sˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÜÜÝ—Ü]J]WÝÛË]WÛ]\‹]WÝ™YK]WÜ™YÚ[Û—ØÛÙJKˆÑVHYÜÜÝ—ØXÝ]™J\×ØXÝ]™JKˆÑVHYÜÜÝ—Û\Ý
\ÝÚ[œÜXÝ[Û—Ø]
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÜ\›Z\ÜÚ[ÛœÈ
ˆ›ÛWÚYS•“Õ•S’SPT–HÑVKˆØ[—ÝšY]ÈS–RS•
JH“Õ•SQUSˆØ[—ØÜ™X]HS–RS•
JH“Õ•SQUSˆØ[—ÙY]S–RS•
JH“Õ•SQUSˆØ[—Ù[]HS–RS•
JH“Õ•SQUSˆØ[—Ú[\ÜS–RS•
JH“Õ•SQUSˆØ[—Ü™\ÜS–RS•
JH“Õ•SQUSˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÙ\ÝšXÝÈ
YS•UU×ÒSÔ‘SQS•’SPT–HÑVK]HTÒTŠ
H“Õ•SS’TUQK\×ØXÝ]™HS–RS•
JH“Õ•SQUSKÛÜÛÜ™\ˆS•“Õ•SQUS
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\È
YS•UU×ÒSÔ‘SQS•’SPT–HÑVK]HTÒTŠL
H“Õ•SS’TUQK\×ØXÝ]™HS–RS•
JH“Õ•SQUSKÛÜÛÜ™\ˆS•“Õ•SQUS
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÈ
YS•UU×ÒSÔ‘SQS•’SPT–HÑVK]HTÒTŠ
H“Õ•SS’TUQK\×ØXÝ]™HS–RS•
JH“Õ•SQUSKÛÜÛÜ™\ˆS•“Õ•SQUS
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÚ[\ÜÛÙÜÈ
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ\Ù\—ÚYS••Sˆš[WÛ˜[YHTÒTŠMJH•SˆÛÛ\[šY\×ØÛÝ[S•“Õ•SQUSˆØÚÛÛ×ØÛÝ[S•“Õ•SQUSˆX\[™Ü×ØÛÝ[S•“Õ•SQUSˆ\œ›Üœ×ØÛÝ[S•“Õ•SQUSˆ\œ›Üœ×Ý^Ó‘ÕV•SˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—ÜÝÜÈ
ˆY’QÒS•UU×ÒSÔ‘SQS•’SPT–HÑVKˆ[œÜXÝ[Û—ÚY’QÒS•“Õ•Sˆš[WÜ]TÒTŠL
H“Õ•SˆZ[YWÝ\HTÒTŠ
H“Õ•SQUS	Ú[XYÙKÚœYÉËˆÚYS••SˆZYÚS••Sˆš[WÜÚ^™HS•“Õ•SQUSˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆÑVHYÜÜÚ\Ú[œÜXÝ[ÛŠ[œÜXÝ[Û—ÚY
KˆÓÓ”ÕRS•š×ÜÜÚ\Ú[œÜXÝ[Ûˆ“Ô‘RQÓˆÑVJ[œÜXÝ[Û—ÚY
H‘Q‘T‘SÑTÈØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÊY
HÓˆSUHÐTÐÐQBˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚH‹ˆNÂˆ›Ü™XXÚ
	Ü[\È	J^Ýž^ÑŽŽœ[Š	JNßXØ]Ú
›ÝØX›H	J^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHX›Nˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNß_BˆËÈ6*¶ªvavã6a6,ö)ö+¶*¶)ö,H6o¶,vb6`v)öã6a6-6,vªv*¸ #6aö)È6*6,v)öã6a¶-v*8 #6aö)öã6`¶+öã6avãˆ›Ü™XXÚ
ÂˆSTˆP“HØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈQÓÓSSˆX[˜YÙ\—Û[Øš[HTÒTŠÌ
H•S‹ˆSTˆP“HØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈQÓÓSSˆ[™[™WÜÛ™HTÒTŠÌ
H•S‹ˆSTˆP“HØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈQÓÓSSˆ]]YHPÒSPS
LÊH•S‹ˆSTˆP“HØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈQÓÓSSˆÛ™Ú]YHPÒSPS
LÊH•S‹ˆSTˆP“HØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈQÓÓSSˆ™YÚ\Ý\™YÜØÚÛÛØÛÝ[S•“Õ•SQUS‹ˆSTˆP“HØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈQÓÓSSˆ™\™\Ù[]]™WØÛÝ[S•“Õ•SQUS‹ˆSTˆP“HØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈQÓÓSSˆÝ]\ÈTÒTŠÌ
H“Õ•SQUS	ö`v.v)öa	È‹ˆSTˆP“HØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈQÓÓSSˆ›Ùš[WØÛÛ\]HS–RS•
JH“Õ•SQUS‚ˆH\È	J^Ýž^ÑŽŽœ[Š	JNßXØ]Ú
›ÝØX›H	J^ß_BˆËÈ6*¶ªvavã6a6,ö)ö+¶*¶)ö,H6)ö-öa6)ö.v)ö*ˆ6av+ö)ö,v,È6*6,v)öãÙYY6b6a¶-v*8 #6aö)öã6`¶+öã6avã‚ˆ›Ü™XXÚ
ÂˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÜÚY	Ë	ÕTÒTŠ
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÙYXØ][Û—Û]™[	Ë	ÕTÒTŠML
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÜØÚÛÛÝ\IË	ÕTÒTŠML
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ØXÝ]š]WÜÝ\	Ë	ÕTÒTŠŒ
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ØXÝ]š]WÙ[™	Ë	ÕTÒTŠŒ
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	Û[Ü›š[™×ÜÝ\	Ë	ÕTÒTŠŒ
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	Û[Ü›š[™×Ù[™	Ë	ÕTÒTŠŒ
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ØY\››ÛÛ—ÜÝ\	Ë	ÕTÒTŠŒ
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ØY\››ÛÛ—Ù[™	Ë	ÕTÒTŠŒ
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	Ùš]™\—ØÛÝ[	Ë	ÒS••S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÜÝY[ØÛÝ[	Ë	ÒS••S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÜÛ™IË	ÕTÒTŠ
H•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	Û]]YIË	ÑPÒSPS
LÊH•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÛÛ™Ú]YIË	ÑPÒSPS
LÊH•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÜÝ]\ÉË•TÒTŠ
H•SQUS	ö*ö*6*¸ #6-6+öaÉÈ—KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÛØØ][Û—Ü™YÚ\Ý\™YØ]	Ë	ÑUUSQH•S	×KˆÉÜØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÉË	Ü\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	Ë	ÒS•“Õ•SQUS	×KˆÉÜØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÉË	Ü\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	Ë	ÒS•“Õ•SQUS	×BˆH\È	ÛÛYŠ^Âˆž^ÈYŠXÛÛÙ^\ÝÊ	ÛÛY–ÌK	ÛÛY–ÌWJJHJSTˆP“HÉÛÛY–Ì_XQÓÓSSˆÉÛÛY–ÌW_XÉÛÛY–Ì—_HŠNÈXØ]Ú
›ÝØX›H	J^ßBˆBˆËÈ6-6a¶)ö,öaÈ6ã6ªv*¶)öã6,öav*ˆ6«öb6-6ã6*6,v)öã6+6a6b6«öã6,vã6)ö,ˆ6*ö*6*ˆ6+öb6*6)ö,vaÈ6*6)ö,¶+öã6+È6aöa¶«ö)öaH6*¶ªv,v)ö,H6-v`H6(¶`va6)öã6a‹‚ˆž^ÑŽŽœ[ŠSTˆP“HØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈQÓÓSSˆÛY[Ý]ZYTÒTŠ
H•SŠNßXØ]Ú
›ÝØX›H	J^ßBˆž^ÑŽŽœ[ŠSTˆP“HØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈQS’TUQHÑVH\WÜÜÚWØÛY[Ý]ZY
ÛY[Ý]ZY
HŠNßXØ]Ú
›ÝØX›H	J^ßBˆËÈ6*¶a¶.6ã6av)ö*ˆ6*¶-vb6ã6,H6)ö+¶*¶-v)ö-vã6,ö,vb6ã6,È6av+ö)ö,v,È6.vav+ö)öbÈ6b6+6b6+È6a¶+ö)ö,v+ö&È6)öã6aˆ6`¶)ö*6a6ã6*ˆ6)ö,ˆ6*¶a¶.6ã6av)ö*ˆ6.vavb6avã6*¶-v)öb6ã6,H6,ö)öã6*ˆ6)ö,ö*¶`v)ö+öaÈ6avã8 #6ªva¶+Ë‚ˆž^ÑŽŽœ[Š‘“ÔP“HQˆVTÕÈØÚÛÛÜÙ\šXÙWÜÝ×ÜÙ][™ÜÈŠNßXØ]Ú
›ÝØX›H	J^ßBˆËÈ6,ö)ö,¶«ö)ö,vã6*6)È6a¶-v*8 #6aö)öã6`¶+öã6avãˆ6a¶,ö+¶aø #6aö)öã6)öb6a6ã6aÈ6avavªvaˆ6)ö,ö*ˆ6,ö*¶b6aˆ\×Üš[X\žH6,v)È6+ö,H6,v)ö*6-öaÈ6av+ö)ö,v,Ëö-6,vªv*¸ #6aö)È6a¶+ö)ö-6*¶aÈ6*6)ö-6a¶+Ë‚ˆËÈ6)öã6aˆ6,ö*¶b6aˆ6`¶*6a6)ö,ˆ6aö,H]Y\žH6b6)ö*6,ö*¶aÈ6*6aÈ6(¶aˆ6*¶ªvavã6a6avã8 #6-6b6+È6*¶)È[™Ú[6av+ö)ö,v,È6*6)ÈL6av*¶b6`¶`H6a¶-6b6+Ë‚ˆž^ÈŽŽœ[ŠSTˆP“HØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈQÓÓSSˆ\×Üš[X\žHS–RS•
JH“Õ•SQUSHŠNÈXØ]Ú
›ÝØX›H	J^ßBˆËÈ6aö,H6av+ö,v,öaÈ6`v`¶-È6ã6ªH6-6,vªv*ˆ6av+6,vã6+ö)ö,v+Ëˆ6+ö)ö+öaø #6aö)öã6`¶+öã6avã6d6¡¶a¶+ö-6,vªv*¶ã6)ö*6*¶+ö)È6ã6ªH6,v)ö*6-öaÈ6,v)È6a¶«öaÈ6avã8 #6+ö)ö,va¶+È6b6,öo¶,È6`¶ã6+È6ã6ªv*¶)È6)ö.vav)öa6avã8 #6-6b6+Ë‚ˆž^ÂˆŽŽœ[Š‘SUHØÌH”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÌH“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÌˆÓˆØÌKœØÚÛÛÚY\ØÌ‹œØÚÛÛÚYS‘ØÌK˜ÛÛ\[žWÚYœØÌ‹˜ÛÛ\[žWÚYŠNÂˆž^ÑŽŽœ[ŠSTˆP“HØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈQS’TUQHÑVH\WÜÜÜØ×ÜØÚÛÛ
ØÚÛÛÚY
HŠNßXØ]Ú
›ÝØX›H	J^ßBˆXØ]Ú
›ÝØX›H	J^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙH™[][Ûˆ›Ü›X[^™Nˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNßBˆ	š[ÛVÉö.v+öaH6)ö.v*¶*6)ö,H6av.v)öã6a¶aÈ6`va¶ã	Ë	ö.v+öaH6)ö.v*¶*6)ö,H6*6ã6avaÈ6-6+¶-H6*ö)öa6*ÉË	ö,ö,va¶-6ã6aˆ6)ö-¶)ö`vã	Ë	ö,v)öa¶a¶+öaÈ6.¶ã6,H6av+6)ö,‰Ë	ö+ö)ö-6*¶aˆ6ã6)È6a¶+ö)ö-6*¶aˆ6«öb6)öaöã6-va6)ö+vã6*ˆ6av.v*¶*6,IË	ö.v+öaH6*¶b6+6aÈ6*6aÈ6`v,vav)öaˆ6b6)öã6,ö*‰×NÂˆ›Ü™XXÚ
	š[Û\È	OO‰Š^Ýž^ÑŽŽœ[Š’S”ÑT•QÓ“Ô‘HS•ÈØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\Ê]KÛÜÛÜ™\ŠHSQTÊËÊH‹É‹	WJNßXØ]Ú
›ÝØX›H	J^ß_Bˆ	\ÝšXÝÏVÉöìIË	öì‰Ë	öìÉË	öí	Ë	öíIË	öí‰Ë	öíÉË	ö*¶*6)ö+öªv)öa‰×NÈ›Ü™XXÚ
	\ÝšXÝÈ\È	OO‰Š^Ýž^ÑŽŽœ[Š’S”ÑT•QÓ“Ô‘HS•ÈØÚÛÛÜÙ\šXÙWÙ\ÝšXÝÊ]KÛÜÛÜ™\ŠHSQTÊËÊH‹É‹	JÌWJNßXØ]Ú
›ÝØX›H	J^ß_Bˆ	™ZXÛU\\ÏVÉö,öava¶+ÉË	ö,öb6,va‰Ë	öo¶¦6b	Ë	öo¶,v)öã6+ÉË	ö*¶ã6*6)ÉË	ö+öa¶)ÉË	ö,v)öa¶)ÉË	ö)ö-öa6,ÉË	öªvb6ã6ã6ªIË	ö,ö)öã6,I×NÈ›Ü™XXÚ
	™ZXÛU\\È\È	OO‰Š^Ýž^ÑŽŽœ[Š’S”ÑT•QÓ“Ô‘HS•ÈØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\Ê]KÛÜÛÜ™\ŠHSQTÊËÊH‹É‹	JÌWJNßXØ]Ú
›ÝØX›H	J^ß_Bˆ	™ZXÛPÛÛÜœÏVÉö,ö`vã6+ÉË	ö,¶,v+ÉË	öav-6ªvã	Ë	öa¶`¶,vaø #6)öã	Ë	ö+¶)öªv,ö*¶,vã	Ë	ö(¶*6ã	Ë	ö`¶,vav,‰Ë	ö,ö*6,‰Ë	ö,ö)öã6,I×NÈ›Ü™XXÚ
	™ZXÛPÛÛÜœÈ\È	OO‰Š^Ýž^ÑŽŽœ[Š’S”ÑT•QÓ“Ô‘HS•ÈØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÊ]KÛÜÛÜ™\ŠHSQTÊËÊH‹É‹	JÌWJNßXØ]Ú
›ÝØX›H	J^ß_B‚ˆž^Âˆ	›Û\ÏQŽŽ˜[
”ÑSPÕY]™[”“ÓH›Û\ÈŠNÂˆ›Ü™XXÚ
	›Û\È\È	Š^Âˆ	Y˜][J
[
I–ÉÛ]™[	×OM
OÌNŒÂˆŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜ\›Z\ÜÚ[ÛœÊ›ÛWÚYØ[—ÝšY]ËØ[—ØÜ™X]KØ[—ÙY]Ø[—Ù[]KØ[—Ú[\ÜØ[—Ü™\Ü
BˆSQTÊËËËËËËÊHÓˆTPÐUHÑVHTUBˆØ[—ÝšY]ÏRQŠØ[—ÝšY]ÏLS‘Ø[—ØÜ™X]OLS‘Ø[—ÙY]LS‘Ø[—Ù[]OLS‘Ø[—Ú[\ÜLS‘Ø[—Ü™\ÜLSQTÊØ[—ÝšY]ÊKØ[—ÝšY]ÊKˆØ[—ØÜ™X]ORQŠØ[—ÝšY]ÏUSQTÊØ[—ÝšY]ÊHS‘Ø[—ØÜ™X]OLS‘Ø[—ÙY]LS‘Ø[—Ù[]OLS‘Ø[—Ú[\ÜLS‘Ø[—Ü™\ÜLSQTÊØ[—ØÜ™X]JKØ[—ØÜ™X]JKˆØ[—ÙY]RQŠØ[—ÝšY]ÏUSQTÊØ[—ÝšY]ÊHS‘Ø[—ØÜ™X]OUSQTÊØ[—ØÜ™X]JHS‘Ø[—ÙY]LS‘Ø[—Ù[]OLS‘Ø[—Ú[\ÜLS‘Ø[—Ü™\ÜLSQTÊØ[—ÙY]
KØ[—ÙY]
KˆØ[—Ù[]ORQŠØ[—ÝšY]ÏUSQTÊØ[—ÝšY]ÊHS‘Ø[—ØÜ™X]OUSQTÊØ[—ØÜ™X]JHS‘Ø[—ÙY]USQTÊØ[—ÙY]
HS‘Ø[—Ù[]OLS‘Ø[—Ú[\ÜLS‘Ø[—Ü™\ÜLSQTÊØ[—Ù[]JKØ[—Ù[]JKˆØ[—Ú[\ÜRQŠØ[—ÝšY]ÏUSQTÊØ[—ÝšY]ÊHS‘Ø[—ØÜ™X]OUSQTÊØ[—ØÜ™X]JHS‘Ø[—ÙY]USQTÊØ[—ÙY]
HS‘Ø[—Ù[]OUSQTÊØ[—Ù[]JHS‘Ø[—Ú[\ÜLS‘Ø[—Ü™\ÜLSQTÊØ[—Ú[\Ü
KØ[—Ú[\Ü
KˆØ[—Ü™\ÜRQŠØ[—ÝšY]ÏUSQTÊØ[—ÝšY]ÊHS‘Ø[—ØÜ™X]OUSQTÊØ[—ØÜ™X]JHS‘Ø[—ÙY]USQTÊØ[—ÙY]
HS‘Ø[—Ù[]OUSQTÊØ[—Ù[]JHS‘Ø[—Ú[\ÜUSQTÊØ[—Ú[\Ü
HS‘Ø[—Ü™\ÜLSQTÊØ[—Ü™\Ü
KØ[—Ü™\Ü
H‹ˆÊ[
I–ÉÚY	×K	Y˜][	Y˜][	Y˜][	Y˜][

[
I–ÉÛ]™[	×OLÊOÌNŒ	Y˜][JNÂˆBˆXØ]Ú
›ÝØX›H	J^ßBˆËÈ™]™\ˆØXÚH[ˆ[˜ÛÛ\]HZYÜ˜][ÛŽˆ[ˆXœÙ[X›KØÛÛ[[ˆÚÝ[Ø]\ÙBˆËÈHÛÛ\]Xš[]H[œÝ[\ˆÈ™]žHÛˆH™^™\]Y\Ý‚ˆž^Âˆ	™\]Z\™YVÂˆÉÜØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÉË	Ü›Ùš[WØÛÛ\]I×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛÉË	ÛØØ][Û—Ü™YÚ\Ý\™YØ]	×KˆÉÜØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÉË	ØÛY[Ý]ZY	×KˆÉÜØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÉË	Ú\×Üš[X\žI×KˆÉÜØÚÛÛÜÙ\šXÙWÜ\›Z\ÜÚ[ÛœÉË	ØØ[—ÝšY]É×KˆNÂˆ	™XYO]YNÂˆ›Ü™XXÚ
	™\]Z\™Y\È	Z\Š^Âˆ	›ÝÏQŽŽ›Û™J	ÔÑSPÕÓÕS•

ŠHTÈˆ”“ÓH[™›Ü›X][Û—ÜØÚ[XK˜ÛÛ[[œÈÒT‘HX›WÜØÚ[XOQUPTÑJ
HS‘X›WÛ˜[YOOÈS‘ÛÛ[[—Û˜[YOOÉË	Z\ŠNÂˆYŠ
[
J	›ÝÖÉÛ‰×OÏÌ
HOOLJ^É™XYOY˜[ÙNØœ™XZÎßBˆBˆYŠ	™XYJHÝXÚ
	ØÚ[XSX\šÙ\ŠNÂˆXØ]Ú
›ÝØX›H	J^ËÊˆ™]žHØÚ[XHÙ]\™^™\]Y\Ýˆ
‹ßBŸB™[˜Ý[ÛˆÜÜÝ—Ø]]ÜÙYYÜØÚÛÛÊ
^ÂˆÝ]XÈ	][\YY˜[ÙNÈYŠ	][\Y
H™]\›ŽÈ	][\Y]YNÂˆž^ÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÜÙYYÜÝ]H
ˆÙYYÚÙ^HTÒTŠLŒ
H“Õ•S’SPT–HÑVKˆÛÛ\]YØ]UUSQH•Sˆ›Ý×ØÛÝ[S•“Õ•SQUSˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆ	Ý]OQŽŽ›Û™J”ÑSPÕÙYYÚÙ^K›Ý×ØÛÝ[”“ÓHØÚÛÛÜÙ\šXÙWÜÙYYÜÝ]HÒT‘HÙYYÚÙ^OOÈ‹ÉÜØÚÛÛËX›ÛÚÌK]ŒI×JNÂˆYŠ	Ý]H	‰ˆ
[
IÝ]VÉÜ›Ý×ØÛÝ[	×OŒ
H™]\›ŽÂ‚ˆ	ÙYYš[OY\›˜[YJ×ÑT—×ÊK‰ËÛZYÜ˜][ÛœËÌŒ—ÌWÌ—ÜØÚÛÛÜÙ\šXÙWÜØÚÛÛ×ÜÙYYœÜ[	ÎÂˆYŠZ\×Ùš[J	ÙYYš[JJ^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYYš[HZ\ÜÚ[™Îˆ	Ë‰ÙYYš[JNÜ™]\›ŽßBˆ	ÙYYÜ[Pš[WÙÙ]ØÛÛ[Ê	ÙYYš[JNÂˆYŠ	ÙYYÜ[OOY˜[ÙH\™Y×ÛX]Ú
‹ÔÑUÊÐ^[ØYÊWÊ‘”“ÓWÐTÑM
	Ê×‰×JÊI×
KÈ‹	ÙYYÜ[	[JJ^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYY^[ØY›Ý›Ý[™	ÊNÜ™]\›ŽßBˆ	ÛÛ\™\ÜÙYX˜\ÙMÙXÛÙJ	[VÌWKYJNÂˆYŠ	ÛÛ\™\ÜÙYOOY˜[ÙJ^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYY˜\ÙMXÛÙH˜Z[Y	ÊNÜ™]\›ŽßBˆ	œÛÛPÞ[˜ÛÛ\™\ÜÊ	ÛÛ\™\ÜÙY
NÂˆYŠ	œÛÛOOY˜[ÙH	œÛÛOOIÉÊ^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYYXÛÛ\™\ÜÚ[Ûˆ˜Z[Y	ÊNÜ™]\›ŽßBˆ	ØÏZœÛÛ—ÙXÛÙJ	œÛÛ‹YJNÂˆYŠZ\×Ø\œ˜^J	ØÊHZ\×Ø\œ˜^J	ØÖÉÙ	×OÏÛ[
HZ\×Ø\œ˜^J	ØÖÉÜ‰×OÏÛ[
J^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYY”ÓÓˆ[˜[Y	ÊNÜ™]\›ŽßB‚ˆ	IØÖÉÙ	×NÈ	˜]Ô›ÝÜÏIØÖÉÜ‰×NÈ	›ÝÜÏV×NÈ	ÛÛ\[šY\ÏV×NÂˆ	XÝ˜[Y[˜Ý[ÛŠ	Ù^K	Y
]\ÙJ	‰
^Âˆ	YJ[
IYÈYŠ	Y
H™]\›ˆ[È	OIÉÙ^WOÏÛ[ÂˆYŠZ\×Ø\œ˜^J	JHX\œ˜^WÚÙ^WÙ^\ÝÊ	Y	JJH™]\›ˆ[Âˆ	IVÉYNÈ™]\›ˆ	OO[[ÉÉÎš[J
Ýš[™ÊIŠNÂˆNÂˆ›Ü™XXÚ
	˜]Ô›ÝÜÈ\È	Š^ÂˆYŠZ\×Ø\œ˜^J	ŠHÛÝ[
	ŠOŒŠHÛÛ[YNÂˆ	ÛÙO]š[J
Ýš[™ÊJ	–ÌOÏÉÉÊJNÈYŠ	ÛÙOOOIÉÊHÛÛ[YNÂˆ	˜[YOIXÝ˜[
	Û‰Ë	–ÍWOÏËLJNÈYŠ	˜[YOOO[[	˜[YOOOIÉÊHÛÛ[YNÂˆ	ÛÛ\[žOIXÝ˜[
	ØÛÉË	–Í×OÏËLJNÈYŠ[—Ø\œ˜^J	ÛÛ\[žKÉöa¶)öav-6+¶-IË	öa¶)öav.va6b6aIË	ËIË	ø %	×KYJJH	ÛÛ\[žOIÉÎÂˆ	Ù[™\IXÝ˜[
	ÙÉË	–ÎOÏËLJNÈYŠZ[—Ø\œ˜^J	Ù[™\‹Éö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉË	öa¶)öav-6+¶-I×KYJJH	Ù[™\Iöa¶)öav-6+¶-IÎÂˆ	›ÝÏVÂˆ	ØÛÙIÏO‰ÛÙK	Û˜[YIÏO‰˜[YK	Ù\ÝšXÝ	ÏO‰XÝ˜[
	Ù	Ë	–Í—OÏËLJK	ØÛÛ\[žIÏO‰ÛÛ\[žK	ÙÙ[™\‰ÏO‰Ù[™\‹ˆ	ÜÚY	ÏO‰XÝ˜[
	ÜÚ	Ë	–ÎWOÏËLJK	ÙYXØ][Û—Û]™[	ÏO‰XÝ˜[
	Ù[	Ë	–ÌLOÏËLJK	ÜØÚÛÛÝ\IÏO‰XÝ˜[
	ÜÝ	Ë	–ÌLWOÏËLJKˆ	ØXÝ]š]WÜÝ\	ÏO‰XÝ˜[
	Ø\ÉË	–ÌL—OÏËLJK	ØXÝ]š]WÙ[™	ÏO‰XÝ˜[
	ØYIË	–ÌL×OÏËLJKˆ	Û[Ü›š[™×ÜÝ\	ÏO‰XÝ˜[
	Û\ÉË	–ÌMOÏËLJK	Û[Ü›š[™×Ù[™	ÏO‰XÝ˜[
	ÛYIË	–ÌMWOÏËLJKˆ	ØY\››ÛÛ—ÜÝ\	ÏO‰XÝ˜[
	ØY‰Ë	–ÌM—OÏËLJK	ØY\››ÛÛ—Ù[™	ÏO‰XÝ˜[
	ØY™IË	–ÌM×OÏËLJKˆ	Ùš]™\—ØÛÝ[	ÏOš\ÜÙ]
	–ÌWJI‰‰–ÌWHOO[[Ê[
I–ÌWN›[	ÜÝY[ØÛÝ[	ÏOš\ÜÙ]
	–Ì—JI‰‰–Ì—HOO[[Ê[
I–Ì—N›[ˆ	ØY™\ÜÉÏO‰XÝ˜[
	ØY	Ë	–ÌNOÏËLJK	ÜÛ™IÏO‰XÝ˜[
	Ü	Ë	–ÌNWOÏËLJKˆ	Û]]YIÏOš\ÜÙ]
	–Ì×JI‰‰–Ì×HOO[[Ê›Ø]
I–Ì×N›[	ÛÛ™Ú]YIÏOš\ÜÙ]
	–ÍJI‰‰–ÍHOO[[Ê›Ø]
I–ÍN›[ˆ	ÜÝ]\ÉÏO‰XÝ˜[
	ÜÝ]\ÉË	–ÌŒOÏËLJK	ÛØØ][Û—Ü™YÚ\Ý\™YØ]	ÏO‰XÝ˜[
	Û‰Ë	–ÌŒWOÏËLJBˆNÂˆYŠ	›ÝÖÉÜÝ]\É×OOO[[	›ÝÖÉÜÝ]\É×OOOIÉÊH	›ÝÖÉÜÝ]\É×OIö*ö*6*¸ #6-6+öaÉÎÂˆYŠ	›ÝÖÉÙ\ÝšXÝ	×HOO[[	‰ˆ	›ÝÖÉÙ\ÝšXÝ	×HOOIÉÊH	›ÝÖÉÙ\ÝšXÝ	×OWÜÜÝ—Ù\ÝšXÝÚÙ^J	›ÝÖÉÙ\ÝšXÝ	×JNÂˆYŠ	›ÝÖÉØÛÛ\[žI×HOOIÉÊH	ÛÛ\[šY\ÖÉ›ÝÖÉØÛÛ\[žI×WO]YNÂˆ	›ÝÜÖÉÛÙWOI›ÝÎÂˆBˆYŠI›ÝÜÊ^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYYÛÛZ[œÈ›È\ØX›H›ÝÜÉÊNÜ™]\›ŽßB‚ˆ	ÏQŽŽœÊ
NÈYŠ	ËOš[•˜[œØXÝ[ÛŠ
JH›ÝÈ™]È^Ù\[ÛŠ	ÜØÚÛÛ\Ù\šXÙHÙYYØ[››ÝÝ\™\ÝY˜[œØXÝ[Û‰ÊNÂˆ	ËO˜™YÚ[•˜[œØXÝ[ÛŠ
NÂˆž^Âˆ›Ü™XXÚ
\œ˜^WÚÙ^\Ê	ÛÛ\[šY\ÊH\È	ÛŠBˆŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWØÛÛ\[šY\Ê˜[YJHSQTÊÊHÓˆTPÐUHÑVHTUH˜[YOUSQTÊ˜[YJH‹ÉÛ—JNÂ‚ˆ	ÛÛÏH˜ÛÙK˜[YKYXØ][Û˜[Ù\ÝšXÝÙ[™\‹ÚYYXØ][Û—Û]™[ØÚÛÛÝ\KXÝ]š]WÜÝ\XÝ]š]WÙ[™[Ü›š[™×ÜÝ\[Ü›š[™×Ù[™Y\››ÛÛ—ÜÝ\Y\››ÛÛ—Ù[™š]™\—ØÛÝ[ÝY[ØÛÝ[Y™\ÜËÛ™K]]YKÛ™Ú]YKÝ]\ËØØ][Û—Ü™YÚ\Ý\™YØ]\×ØXÝ]™HŽÂˆ	\Ù\Z[H“ÓˆTPÐUHÑVHTUH˜[YOUSQTÊ˜[YJKYXØ][Û˜[Ù\ÝšXÝUSQTÊYXØ][Û˜[Ù\ÝšXÝ
KÙ[™\USQTÊÙ[™\ŠKÚYUSQTÊÚY
KYXØ][Û—Û]™[USQTÊYXØ][Û—Û]™[
KØÚÛÛÝ\OUSQTÊØÚÛÛÝ\JKXÝ]š]WÜÝ\USQTÊXÝ]š]WÜÝ\
KXÝ]š]WÙ[™USQTÊXÝ]š]WÙ[™
K[Ü›š[™×ÜÝ\USQTÊ[Ü›š[™×ÜÝ\
K[Ü›š[™×Ù[™USQTÊ[Ü›š[™×Ù[™
KY\››ÛÛ—ÜÝ\USQTÊY\››ÛÛ—ÜÝ\
KY\››ÛÛ—Ù[™USQTÊY\››ÛÛ—Ù[™
Kš]™\—ØÛÝ[USQTÊš]™\—ØÛÝ[
KÝY[ØÛÝ[USQTÊÝY[ØÛÝ[
KY™\ÜÏUSQTÊY™\ÜÊKÛ™OUSQTÊÛ™JK]]YOUSQTÊ]]YJKÛ™Ú]YOUSQTÊÛ™Ú]YJKÝ]\ÏUSQTÊÝ]\ÊKØØ][Û—Ü™YÚ\Ý\™YØ]USQTÊØØ][Û—Ü™YÚ\Ý\™YØ]
K\×ØXÝ]™OLHŽÂˆ	\\ÏV×NÉ\˜[\ÏV×NÉÚ[šÏLÂˆ›Ü™XXÚ
	›ÝÜÈ\È	›ÝÊ^Âˆ	\\Ö×OHŠËËËËËËËËËËËËËËËËËËËËËÊHŽÂˆ	\˜[\ÏX\œ˜^WÛY\™ÙJ	\˜[\ËÂˆ	›ÝÖÉØÛÙI×K	›ÝÖÉÛ˜[YI×K	›ÝÖÉÙ\ÝšXÝ	×HOOIÉÏÉ›ÝÖÉÙ\ÝšXÝ	×N›[	›ÝÖÉÙÙ[™\‰×K	›ÝÖÉÜÚY	×HOOIÉÏÉ›ÝÖÉÜÚY	×N›[ˆ	›ÝÖÉÙYXØ][Û—Û]™[	×HOOIÉÏÉ›ÝÖÉÙYXØ][Û—Û]™[	×N›[	›ÝÖÉÜØÚÛÛÝ\I×HOOIÉÏÉ›ÝÖÉÜØÚÛÛÝ\I×N›[	›ÝÖÉØXÝ]š]WÜÝ\	×HOOIÉÏÉ›ÝÖÉØXÝ]š]WÜÝ\	×N›[ˆ	›ÝÖÉØXÝ]š]WÙ[™	×HOOIÉÏÉ›ÝÖÉØXÝ]š]WÙ[™	×N›[	›ÝÖÉÛ[Ü›š[™×ÜÝ\	×HOOIÉÏÉ›ÝÖÉÛ[Ü›š[™×ÜÝ\	×N›[	›ÝÖÉÛ[Ü›š[™×Ù[™	×HOOIÉÏÉ›ÝÖÉÛ[Ü›š[™×Ù[™	×N›[ˆ	›ÝÖÉØY\››ÛÛ—ÜÝ\	×HOOIÉÏÉ›ÝÖÉØY\››ÛÛ—ÜÝ\	×N›[	›ÝÖÉØY\››ÛÛ—Ù[™	×HOOIÉÏÉ›ÝÖÉØY\››ÛÛ—Ù[™	×N›[	›ÝÖÉÙš]™\—ØÛÝ[	×K	›ÝÖÉÜÝY[ØÛÝ[	×Kˆ
	›ÝÖÉØY™\ÜÉ×OÏÉÉÊHOOIÉÏÛX—ÜÝXœÝŠ
Ýš[™ÊI›ÝÖÉØY™\ÜÉ×KÌ
N›[
	›ÝÖÉÜÛ™I×OÏÉÉÊHOOIÉÏÉ›ÝÖÉÜÛ™I×N›[ˆ	›ÝÖÉÛ]]YI×K	›ÝÖÉÛÛ™Ú]YI×K
	›ÝÖÉÜÝ]\É×OÏÉÉÊHOOIÉÏÉ›ÝÖÉÜÝ]\É×N‰ö*ö*6*¸ #6-6+öaÉË	›ÝÖÉÛØØ][Û—Ü™YÚ\Ý\™YØ]	×OÎ›[BˆJNÂˆYŠ
ÊÉÚ[šÏLL
^ÂˆŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛÊ	ÛÛÊHSQTÈ‹š[\ÙJ	Ë	Ë	\\ÊKˆˆ	\Ù\Z[‹	\˜[\ÊNÂˆ	\\ÏV×NÉ\˜[\ÏV×NÉÚ[šÏLÂˆBˆBˆYŠ	Ú[šÏŒ
HŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛÊ	ÛÛÊHSQTÈ‹š[\ÙJ	Ë	Ë	\\ÊKˆˆ	\Ù\Z[‹	\˜[\ÊNÂ‚ˆ	YÏV×NÂˆ›Ü™XXÚ
\œ˜^WØÚ[šÊ\œ˜^WÚÙ^\Ê	›ÝÜÊKL
H\È	ÛÙ\Ê^Âˆ	Z[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	ÛÙ\ÊK	ÏÉÊJNÂˆ›Ü™XXÚ
ŽŽ˜[
”ÑSPÕYÛÙH”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘HÛÙHSˆ
	
H‹	ÛÙ\ÊH\È	ÜŠH	YÖÊÝš[™ÊIÜ–ÉØÛÙI×WOJ[
IÜ–ÉÚY	×NÂˆBˆ	ÛÛ\[žRYÏV×NÂˆ›Ü™XXÚ
\œ˜^WÚÙ^\Ê	ÛÛ\[šY\ÊH\È	ÛŠ^ÉÜQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘H˜[YOOÈ‹ÉÛ—JNÚYŠ	ÜŠIÛÛ\[žRYÖÉÛ—OJ[
IÜ–ÉÚY	×NßB‚ˆ	\\ÏV×NÉ\˜[\ÏV×NÉÚ[šÏLÂˆ›Ü™XXÚ
	›ÝÜÈ\È	›ÝÊ^ÂˆYŠ	›ÝÖÉØÛÛ\[žI×HOOIÉÈ	‰ˆ\ÜÙ]
	YÖÉ›ÝÖÉØÛÙI×WK	ÛÛ\[žRYÖÉ›ÝÖÉØÛÛ\[žI×WJJ^Âˆ	\\Ö×OIÊËËJIÎÉ\˜[\Ö×OIYÖÉ›ÝÖÉØÛÙI×WNÉ\˜[\Ö×OIÛÛ\[žRYÖÉ›ÝÖÉØÛÛ\[žI×WNÂˆYŠ
ÊÉÚ[šÏLŒ
^ÂˆŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÊØÚÛÛÚYÛÛ\[žWÚY\×Üš[X\žJHSQTÈ‹š[\ÙJ	Ë	Ë	\\ÊKˆˆÓˆTPÐUHÑVHTUHÛÛ\[žWÚYUSQTÊÛÛ\[žWÚY
K\×Üš[X\žOLH‹	\˜[\ÊNÂˆ	\\ÏV×NÉ\˜[\ÏV×NÉÚ[šÏLÂˆBˆBˆBˆYŠ	Ú[šÏŒ
HŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÊØÚÛÛÚYÛÛ\[žWÚY\×Üš[X\žJHSQTÈ‹š[\ÙJ	Ë	Ë	\\ÊKˆˆÓˆTPÐUHÑVHTUHÛÛ\[žWÚYUSQTÊÛÛ\[žWÚY
K\×Üš[X\žOLH‹	\˜[\ÊNÂ‚ˆ	ÝÜ™YJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈŠVÉÛ‰×OÏÌ
NÂˆŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜÙYYÜÝ]JÙYYÚÙ^KÛÛ\]YØ]›Ý×ØÛÝ[
HSQTÊËËÊHÓˆTPÐUHÑVHTUHÛÛ\]YØ]USQTÊÛÛ\]YØ]
K›Ý×ØÛÝ[USQTÊ›Ý×ØÛÝ[
H‹ÉÜØÚÛÛËX›ÛÚÌK]ŒIË]J	ÖK[KYšNœÉÊK	ÝÜ™YJNÂˆ	ËO˜ÛÛ[Z]

NÈ\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYYÛÛ\]Yˆ	Ë‰ÝÜ™Y‰È›ÝÜÉÊNÂˆXØ]Ú
›ÝØX›H	J^ÚYŠ	ËOš[•˜[œØXÝ[ÛŠ
JIËOœ›Û˜XÚÊ
NÙ\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYY˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNßBˆXØ]Ú
›ÝØX›H	J^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙHÙYY›ÛÝÝ˜\˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNßBŸB‚™[˜Ý[ÛˆÜÜÝ—ÜØÚÛÛØÛÛ\[žWÝ˜[Y]J	ØÚÛÛY	ÛÛ\[žRY	\ÝšXÝIÉÊ^Âˆ	ØÚÛÛYJ[
IØÚÛÛYÉÛÛ\[žRYJ[
IÛÛ\[žRYÂˆYŠ	ØÚÛÛY
^Âˆ	ÏQŽŽ›Û™J”ÑSPÕYYXØ][Û˜[Ù\ÝšXÝ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉØÚÛÛYJNÂˆYŠIÊHŽ™\œ›ÜŠ	öav+ö,v,öaÈ6)öa¶*¶+¶)ö*8 #6-6+öaÈ6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆYŠ	\ÝšXÝOOIÉÈ	‰ˆÜÜÝ—Ù\ÝšXÝÚÙ^J	ÖÉÙYXØ][Û˜[Ù\ÝšXÝ	×JHOOWÜÜÝ—Ù\ÝšXÝÚÙ^J	\ÝšXÝ
JHŽ™\œ›ÜŠ	öa¶)ö+vã6aÈ6av+ö,v,öaÈ6*6)È6a¶)ö+vã6aÈ6)öa¶*¶+¶)ö*8 #6-6+öaÈ6ã6ªv,ö)öaˆ6a¶ã6,ö*‹‰ËŒŠNÂˆYŠ	ÛÛ\[žRY
^ÂˆYŠQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉÛÛ\[žRYJJHŽ™\œ›ÜŠ	ö-6,vªv*ˆ6av+6,vã6)öa¶*¶+¶)ö*8 #6-6+öaÈ6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆ	X\QŽŽ›Û™J”ÑSPÕÛÛ\[žWÚY”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈÒT‘HØÚÛÛÚYOÈ‹ÉØÚÛÛYJNÂˆYŠ	X\	‰ˆ
[
IX\ÉØÛÛ\[žWÚY	×HOOIÛÛ\[žRY
HŽ™\œ›ÜŠ	ö-6,vªv*ˆ6)öa¶*¶+¶)ö*8 #6-6+öaÈ6*6)È6-6,vªv*ˆ6av+6,vã6)öã6aˆ6av+ö,v,öaÈ6av-ö)ö*6`¶*ˆ6a¶+ö)ö,v+Ë‰ËŒŠNÂˆBˆY[ÙZYŠ	ÛÛ\[žRY	‰ˆQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉÛÛ\[žRYJJHŽ™\œ›ÜŠ	ö-6,vªv*ˆ6av+6,vã6)öa¶*¶+¶)ö*8 #6-6+öaÈ6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂŸB™[˜Ý[ÛˆÜÜÝ—Ý˜[YÛÜ[ÛŠ	X›K	]J^É]OWÜÜÝ—Û›Ü›J	]JNÜ™]\›ˆ	]HOOIÉÉ‰‘ŽŽ›Û™J”ÑSPÕY”“ÓH	X›HÒT‘H]OOÈS‘\×ØXÝ]™OLH‹É]WJNßB™[˜Ý[ÛˆÜÜÝ—Ü›ÛWÚ\×ØYZ[Š	J^ÂˆYŠY[\J	VÉÚ\×ØYZ[‰×JJH™]\›ˆYNÂˆ	WÜÜÝ—Û›Ü›J	VÉÜ›ÛWÝ]I×OÏÉÉÊNÂˆ™]\›ˆ[—Ø\œ˜^J	‹Éöav+öã6,H6ªva	Ë	öav+öã6,vªva	Ë	ö,vã6ã6,È6)ö+ö)ö,vaÈ6*6)ö,¶,v,öã	Ë	ö,v)¶ã6,È6)ö+ö)ö,vaÈ6*6)ö,¶,v,öã	Ë	öa¶ã6,vb6ã6)ö+ö)ö,vã6)ö,v-6+É×KYJNÂŸB™[˜Ý[ÛˆÜÜÝ—Ü\›J	K	XÝ[ÛIÝšY]ÉÊ^ÂˆÜÜÝ—ÝX›\Ê
NÂˆYŠÜÜÝ—Ü›ÛWÚ\×ØYZ[Š	JJH™]\›ˆYNÂˆ	ÛÛIØØ[—ÉËœ™Y×Ü™\XÙJ	ËÖ×˜K^—×KÉË	ÉË	XÝ[ÛŠNÂˆYŠZ[—Ø\œ˜^J	ÛÛÉØØ[—ÝšY]ÉË	ØØ[—ØÜ™X]IË	ØØ[—ÙY]	Ë	ØØ[—Ù[]IË	ØØ[—Ú[\Ü	Ë	ØØ[—Ü™\Ü	×KYJJH™]\›ˆ˜[ÙNÂˆ	QŽŽ›Û™J”ÑSPÕ	ÛÛˆ”“ÓHØÚÛÛÜÙ\šXÙWÜ\›Z\ÜÚ[ÛœÈÒT‘H›ÛWÚYOÈ‹Ê[
IVÉÜ›ÛWÚY	×WJNÂˆ™]\›ˆY[\J	–ÉÝ‰×JNÂŸB™[˜Ý[ÛˆÜÜÝ—Û™YY
	K	OIÝšY]ÉÊ^ÚYŠWÜÜÝ—Ü\›J	K	JJHŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6*6aÈ6*6+¶-6,ö,vb6ã6,È6av+ö)ö,v,È6*6,v)öã6,öav*ˆ6-6av)È6`v.v)öa6a¶ã6,ö*‹‰ËÊNßB™[˜Ý[ÛˆÜÜÝ—ÚœÛÛ—Ü›ÝÜÊ	›ÝÜÊ^Ü™]\›ˆ\œ˜^WÛX\
[˜Ý[ÛŠ	Š^Ù›Ü™XXÚ
	ˆ\È	ÏO‰ŠZYŠ\×ÜÝš[™Ê	ŠJI–É×OIŽÜ™]\›ˆ	ŽßK	›ÝÜÊNßB™[˜Ý[ÛˆÜÜÝ—Ù[Š	Ê^Ü™]\›ˆÝŠ
Ýš[™ÊIËÉöì	ÏO‰Ì	Ë	öìIÏO‰ÌIË	öì‰ÏO‰Ì‰Ë	öìÉÏO‰ÌÉË	öí	ÏO‰Í	Ë	öíIÏO‰ÍIË	öí‰ÏO‰Í‰Ë	öíÉÏO‰ÍÉË	öî	ÏO‰Î	Ë	öîIÏO‰ÎI×JNßB™[˜Ý[ÛˆÜÜÝ—Û›Ü›J	Ê^ÉÏ]š[J
Ýš[™ÊIÊNÉÏ\Ý—Ü™\XÙJÉöb‰Ë	öbIË	ö`ÉË	öà	×KÉöã	Ë	öã	Ë	öªIË	öaÉ×K	ÊNÜ™]\›ˆ™Y×Ü™\XÙJ	Ë×ÊËÝIË	È	Ë	ÊNßB™[˜Ý[ÛˆÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	Ê^Âˆ	ÏWÜÜÝ—Û›Ü›J	ÊNÂˆYŠ	ÏOOIÉÊH™]\›ˆ	ÉÎÂˆ	Ï\ÝŠ	ËÉöì	ÏO‰Ì	Ë	öìIÏO‰ÌIË	öì‰ÏO‰Ì‰Ë	öìÉÏO‰ÌÉË	öí	ÏO‰Í	Ë	öíIÏO‰ÍIË	öí‰ÏO‰Í‰Ë	öíÉÏO‰ÍÉË	öî	ÏO‰Î	Ë	öîIÏO‰ÎIË	öh	ÏO‰Ì	Ë	öhIÏO‰ÌIË	öh‰ÏO‰Ì‰Ë	öhÉÏO‰ÌÉË	öi	ÏO‰Í	Ë	öiIÏO‰ÍIË	öi‰ÏO‰Í‰Ë	öiÉÏO‰ÍÉË	öj	ÏO‰Î	Ë	öjIÏO‰ÎI×JNÂˆ	Ï\™Y×Ü™\XÙJ	Ë×ŠÎ¶a¶)ö+vã6aß6ava¶-ö`¶aÊV××ÌŒßWÌŒŸWJ‹ÝIË	ÉË	ÊNÂˆ	Ï\™Y×Ü™\XÙJ	ËÖ××ÌŒßWÌŒŸWJËÝIË	ÉË	ÊNÂˆ™]\›ˆš[J	ÊNÂŸB™[˜Ý[ÛˆÜÜÝ—Ù\ÝšXÝÚÙ^J	Ê^Âˆ	›Ü›X[^™YWÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	ÊNÂˆYŠ	›Ü›X[^™YOOIÉÊH™]\›ˆ	ÉÎÂˆËÈ6a¶)ö+vã6aÈ6(¶avb6,¶-6ã6ava¶*6.H6+ö)ö+öaöe6av+ö,v,öaÈ6)ö,ö*¶&È6av`¶+ö)ö,H6,6+¶ã6,vaø #6-6+öaÈ6+ö,Hˆ6a¶*6)öã6+È6*6)ö,¶a¶b6ã6,öã6ã6)ÂˆËÈ6*6aÈ0ªöìH6*¶)È6íð®È6*¶*6+öã6a6-6b6+Ëˆ6`v`¶-È6*6,v)öã6av`¶)öã6,öaÈ6a¶,vav)öa6avã8 #6ªva¶ã6aH6b6,öo¶,È6+ö`¶ã6`¶)öbÈ6aöav)öa‚ˆËÈ6.va¶b6)öaˆ6avb6+6b6+È6+ö,HØÚÛÛÜÙ\šXÙWÜØÚÛÛÈ6,v)È6*6,vavã8 #6«ö,v+ö)öa¶ã6aK‚ˆž^Âˆ	^XÝWÜÜÝ—Û›Ü›J	ÊNÂˆYŠ	^XÝOOIÉÊ^Âˆ	›ÝÏQŽŽ›Û™J”ÑSPÕYXØ][Û˜[Ù\ÝšXÝTÈ]Bˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÂˆÒT‘HYXØ][Û˜[Ù\ÝšXÝOÂˆSRUH‹É^XÝJNÂˆYŠ	›ÝÊH™]\›ˆÜÜÝ—Û›Ü›J	›ÝÖÉÝ]I×JNÂˆBˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕYXØ][Û˜[Ù\ÝšXÝTÈ]Bˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÂˆÒT‘HYXØ][Û˜[Ù\ÝšXÝTÈ“Õ•SS‘’SJYXØ][Û˜[Ù\ÝšXÝ
O‰ÉÂˆÔ“ÕT–HYXØ][Û˜[Ù\ÝšXÝˆÔ‘Tˆ–HYXØ][Û˜[Ù\ÝšXÝŠNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	›ÝÊ^ÂˆYŠÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	›ÝÖÉÝ]I×OÏÉÉÊOOOI›Ü›X[^™Y
H™]\›ˆÜÜÝ—Û›Ü›J	›ÝÖÉÝ]I×JNÂˆBˆXØ]Ú
›ÝØX›H	J^ßBˆ™]\›ˆÜÜÝ—Û›Ü›J	ÊNÂŸB™[˜Ý[ÛˆÜÜÝ—Ù\ÝšXÝÜÜ[
	ÛÛ[[Š^Âˆ	OH•’SJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ‘TPÑJ	ÛÛ[[‹	öì	Ë	Ì	ÊK	öìIË	ÌIÊK	öì‰Ë	Ì‰ÊK	öìÉË	ÌÉÊK	öí	Ë	Í	ÊK	öíIË	ÍIÊK	öí‰Ë	Í‰ÊK	öíÉË	ÍÉÊK	öî	Ë	Î	ÊK	öîIË	ÎIÊK	öh	Ë	Ì	ÊK	öhIË	ÌIÊK	öh‰Ë	Ì‰ÊK	öhÉË	ÌÉÊK	öi	Ë	Í	ÊK	öiIË	ÍIÊK	öi‰Ë	Í‰ÊK	öiÉË	ÍÉÊK	öj	Ë	Î	ÊK	öjIË	ÎIÊJHŽÂˆ	OH”‘TPÑJ‘TPÑJ‘TPÑJ	K	öa¶)ö+vã6aÉË	ÉÊK	öava¶-ö`¶aÉË	ÉÊK	È	Ë	ÉÊHŽÂˆ™]\›ˆ	NÂŸB™[˜Ý[ÛˆÜÜÝ—Ý˜[YÙ\ÝšXÝ
	]J^Âˆ	›Ü›X[^™YWÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	]JNÂˆYŠ	›Ü›X[^™YOOIÉÊH™]\›ˆ˜[ÙNÂˆž^Âˆ	›ÝÏQŽŽ›Û™J”ÑSPÕYXØ][Û˜[Ù\ÝšXÝTÈ]Bˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÂˆÒT‘HYXØ][Û˜[Ù\ÝšXÝTÈ“Õ•SS‘’SJYXØ][Û˜[Ù\ÝšXÝ
O‰ÉÂˆS‘YXØ][Û˜[Ù\ÝšXÝOÂˆSRUH‹×ÜÜÝ—Û›Ü›J	]JWJNÂˆYŠ	›ÝÊH™]\›ˆYNÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕYXØ][Û˜[Ù\ÝšXÝTÈ]Bˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÂˆÒT‘HYXØ][Û˜[Ù\ÝšXÝTÈ“Õ•SS‘’SJYXØ][Û˜[Ù\ÝšXÝ
O‰ÉÂˆÔ“ÕT–HYXØ][Û˜[Ù\ÝšXÝŠNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	Š^ÂˆYŠÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	–ÉÝ]I×OÏÉÉÊOOOI›Ü›X[^™Y
H™]\›ˆYNÂˆBˆXØ]Ú
›ÝØX›H	J^ßBˆ™]\›ˆ˜[ÙNÂŸB™[˜Ý[ÛˆÜÜÝ—Ü\ÜÙ[™Ù\œÊ	Š^Éœ›Û[X^

[
J	–ÉÜ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	×OÏÉ–ÉÙœ›ÛÜ\ÜÙ[™Ù\—ØÛÝ[	×OÏÌ
JNÉ™X\[X^

[
J	–ÉÜ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	×OÏÉ–ÉÜ™X\—Ü\ÜÙ[™Ù\—ØÛÝ[	×OÏÌ
JNÜ™]\›ˆÉœ›Û	™X\‹	œ›Û
É™X\—NßB™[˜Ý[ÛˆÜÜÝ—Ü]J	Š^Âˆ	O\™Y×Ü™\XÙJ	Ë×ÉË	ÉËÜÜÝ—Ù[Š	–ÉÜ]WÝ™YI×OÏÉÉÊJNÂˆ	Ï\™Y×Ü™\XÙJ	Ë×ÉË	ÉËÜÜÝ—Ù[Š	–ÉÜ]WÝÛÉ×OÏÉÉÊJNÂˆ	\™Y×Ü™\XÙJ	Ë×ÉË	ÉËÜÜÝ—Ù[Š	–ÉÜ]WÜ™YÚ[Û—ØÛÙI×OÏÉÉÊJNÂˆ	WÜÜÝ—Û›Ü›J	–ÉÜ]WÛ]\‰×OÏÉÉÊNÂˆ	[ÝÙYVÉö*	Ë	ö+	Ë	ö+ÉË	ö,ÉË	ö-IË	ö-ÉË	ö`‰Ë	öa	Ë	öaIË	öa‰Ë	öb	Ë	öaö`	Ë	öã	Ë	ö*‰Ë	ö.IË	öªIË	ö)öa6`IË	öo‰Ë	ö*ÉË	ö-	Ë	ö,‰Ë	ö`IË	ö«ÉË	ö¦	×NÂˆYŠ	HOOIÉÉ‰œÝ›[Š	JHOOLÊRŽ™\œ›ÜŠ	ö*6+¶-6,öaø #6,v`¶avã6o¶a6)öªH6*6)öã6+È6+ö`¶ã6`¶)öbÈ6ìÈ6,v`¶aH6*6)ö-6+ÉËŒŠNÂˆYŠ	ÈOOIÉÉ‰œÝ›[Š	ÊHOOLŠRŽ™\œ›ÜŠ	ö*6+¶-6+öb6,v`¶avã6o¶a6)öªH6*6)öã6+È6+ö`¶ã6`¶)öbÈ6ìˆ6,v`¶aH6*6)ö-6+ÉËŒŠNÂˆYŠ	ˆOOIÉÉ‰œÝ›[Š	ŠHOOLŠRŽ™\œ›ÜŠ	öªv+È6ava¶-ö`¶aø #6)öã6o¶a6)öªH6*6)öã6+È6+ö`¶ã6`¶)öbÈ6ìˆ6,v`¶aH6*6)ö-6+ÉËŒŠNÂˆYŠ	OOIÉÉ‰ˆZ[—Ø\œ˜^J		[ÝÙYYJJRŽ™\œ›ÜŠ	ö+v,v`H6)öa¶*¶+¶)ö*8 #6-6+öaÈ6*6,v)öã6o¶a6)öªH6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆ™]\›ˆÉOÎ›[	Î›[	ÏÎ›[	Î›[NÂŸB™[˜Ý[ÛˆÜÜÝ—ÞÞÜ›ÝÜÊ	š[J^ÂˆYŠXÛ\Ü×Ù^\ÝÊ	Öš\\˜Ú]™IÊJHŽ™\œ›ÜŠ	ö)öavªv)öaˆ6+¶b6)öa¶+öaˆ6`v)öã6a^Ù[6,vb6ã6,ö,vb6,H6`v.v)öa6a¶ã6,ö*‹‰ËL
NÂˆYŠIš[_
	š[VÉÙ\œ›Ü‰×OÏÕTÐQÑT”—Ó“×Ñ’SJHOOUTÐQÑT”—ÓÒÊHŽ™\œ›ÜŠ	ö`v)öã6a^Ù[6+ö,vã6)ö`v*ˆ6a¶-6+Ë‰ËŒŠNÂˆ	[™]Èš\\˜Ú]™J
NÚYŠ	‹O›Ü[Š	š[VÉÝ\Û˜[YI×JHOO]YJRŽ™\œ›ÜŠ	ö`v)öã6a^Ù[6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆ	Ú\™YV×NÉÞI‹O™Ù]œ›ÛS˜[YJ	ÞÜÚ\™YÝš[™ÜËž[	ÊNÂˆYŠ	ÞOOY˜[ÙJ^É[PÚ[\^[ÛØYÜÝš[™Ê	Þ
NÚYŠ	[
Y›Ü™XXÚ
	[OœÚH\È	ÚJ^ÉIÉÎÙ›Ü™XXÚ
	ÚKOž]
	Ë‹ËÝ	ÊH\È	
IJÝš[™ÊIÉÚ\™Y×OIß_Bˆ	ØPÚ[\^[ÛØYÜÝš[™Ê
Ýš[™ÊI‹O™Ù]œ›ÛS˜[YJ	ÞÝÛÜšØ›ÛÚËž[	ÊJNÉ™[ÏPÚ[\^[ÛØYÜÝš[™Ê
Ýš[™ÊI‹O™Ù]œ›ÛS˜[YJ	Þ×Ü™[ËÝÛÜšØ›ÛÚËž[œ™[ÉÊJNÂˆ	ÚY]ÏV×NÂˆYŠ	ØŠ^ÉœÏIØ‹O™Ù]ØÓ˜[Y\ÜXÙ\ÊYJNÉØ‹Oœ™YÚ\Ý\–]˜[Y\ÜXÙJ	ÛIË	œÖÉÉ×OÏÉÚ‹ËÜØÚ[X\Ë›Ü[ž[›Ü›X]Ë›Ü™ËÜÜ™XYÚY][ÌŒ‹ÛXZ[‰ÊNÉ™[ÓœÏI™[ÏÉ™[ËO™Ù]ØÓ˜[Y\ÜXÙ\ÊYJN–×NÉ™[ËOœ™YÚ\Ý\–]˜[Y\ÜXÙJ	Ü‰Ë	™[ÓœÖÉÉ×OÏÉÚ‹ËÜØÚ[X\Ë›Ü[ž[›Ü›X]Ë›Ü™ËÜXÚØYÙKÌŒ‹Ü™[][ÛœÚ\ÉÊNÉ™[ÓX\V×NÚYŠ	™[ÊY›Ü™XXÚ
	™[ËO”™[][ÛœÚ\\È	œŠI™[ÓX\ÊÝš[™ÊIœ–ÉÒY	×WOJÝš[™ÊIœ–ÉÕ\™Ù]	×NÙ›Ü™XXÚ
	Ø‹Ož]
	ËËÛNœÚY]ËÛNœÚY]	ÊH\È	Ú
^ÉšYJÝš[™ÊIÚO˜]šX]\Ê	Ú‹ËÜØÚ[X\Ë›Ü[ž[›Ü›X]Ë›Ü™ËÛÙ™šXÙQØÝ[Y[ÌŒ‹Ü™[][ÛœÚ\ÉÊVÉÚY	×NÉ\™Ù]I™[ÓX\ÉšYOÏÉÉÎÉ\™Ù][š[J	\™Ù]	ËÉÊNÚYŠÝœÜÊ	\™Ù]	ÞÉÊHOOL
I\™Ù]IÞÉË‰\™Ù]ÉÚY]Ö×OVÊÝš[™ÊIÚÉÛ˜[YI×K	\™Ù]Nß_Bˆ	Ý]V×NÂˆ›Ü™XXÚ
	ÚY]È\ÈÉ˜[YK	]J^Âˆ	[PÚ[\^[ÛØYÜÝš[™Ê
Ýš[™ÊI‹O™Ù]œ›ÛS˜[YJ	]
JNÚYŠI[
XÛÛ[YNÉœÏI[O™Ù]ØÓ˜[Y\ÜXÙ\ÊYJNÉ[Oœ™YÚ\Ý\–]˜[Y\ÜXÙJ	ÛIË	œÖÉÉ×OÏÉÚ‹ËÜØÚ[X\Ë›Ü[ž[›Ü›X]Ë›Ü™ËÜÜ™XYÚY][ÌŒ‹ÛXZ[‰ÊNÉ›ÝÜÏV×NÂˆ›Ü™XXÚ
	[Ož]
	ËËÛNœÚY]]KÛNœ›ÝÉÊH\È	›ÝÊ^ÉÙ[ÏV×NÙ›Ü™XXÚ
	›ÝËO˜È\È	Ù[
^É™YJÝš[™ÊIÙ[ÉÜ‰×NÜ™Y×ÛX]Ú
	ËÊÐKV—JÊW
ËÉË	™Y‹	[JNÉÛÛLÙ›Ü™XXÚ
Ý—ÜÜ]
	[VÌWOÏÉÐIÊH\È	Ú
IÛÛIÛÛ
ŒŠÊÜ™
	Ú
KM
NÉJÝš[™ÊIÙ[OŽÚYŠ
Ýš[™ÊIÙ[ÉÝ	×OOOIÜÉÊIIÚ\™YÊ[
I—OÏÉÉÎÙ[ÙZYŠ
Ýš[™ÊIÙ[ÉÝ	×OOOIÚ[›[™TÝ‰ÊIZ[\ÙJ	ÉË\œ˜^WÛX\
	ÜÝ˜[	Ë	Ù[Oš\ËOÏÖ×JJNÉÙ[ÖÉÛÛOIŽßZYŠ	Ù[ÊI›ÝÜÖ×OIÙ[ÎßBˆ	Ý]É˜[YWOI›ÝÜÎÂˆBˆ	‹O˜ÛÜÙJ
NÜ™]\›ˆ	Ý]ÂŸB™[˜Ý[ÛˆÜÜÝ—ÜÚY]Ü™XÛÜ™Ê	›ÝÜÊ^ÂˆYŠÛÝ[
	›ÝÜÊOŠ\™]\›ˆ×NÂˆ	I›ÝÜÖÌNÉX\V×NÙ›Ü™XXÚ
	\È	OO‰ŠIX\×ÜÜÝ—Û›Ü›J	ŠWOINÂˆ	[X\Ù\ÏVÂˆ	ØÛÙIÏO–Éöªv+È6av+ö,v,öaÉË	ö-6a¶)ö,öaÈ6av+ö,v,öaÉË	öªv+É×Kˆ	ÜØÚÛÛ	ÏO–Éöa¶)öaH6av+ö,v,öaÉË	öav+ö,v,öaÉ×Kˆ	Ù\ÝšXÝ	ÏO–Éöa¶)ö+vã6aÈ6(¶avb6,¶-6ã	Ë	öa¶)ö+vã6aÉË	öava¶-ö`¶aÈ6(¶avb6,¶-6ã	×Kˆ	ÙÙ[™\‰ÏO–Éöa¶b6.H6av+ö,v,öaÉË	ö+6a¶,öã6*ˆ6av+ö,v,öaÉË	ö+6a¶,öã6*‰×Kˆ	ØÛÛ\[žIÏO–Éö-6,vªv*ˆ6av+6,vã6,ö,vb6ã6,È6+ö)öa¶-8 #6(¶avb6,¶ã	Ë	ö-6,vªv*ˆ6av+6,vã	Ë	ö-6,vªv*ˆ6,ö,vb6ã6,ø #6+öaöa¶+öaÉË	ö-6,vªv*‰×Kˆ	ÛX[˜YÙ\‰ÏO–Éöav+öã6,H6-6,vªv*‰Ë	öav+öã6,v.v)öava	Ë	öa¶)öaH6av+öã6,I×Kˆ	ÛX[˜YÙ\—Û[Øš[IÏO–Éö*¶a6`vaˆ6aöav,v)öaÈ6av+öã6,v.v)öava	Ë	öavb6*6)öã6a6av+öã6,v.v)öava	Ë	öavb6*6)öã6a6av+öã6,IË	öavb6*6)öã6a	×Kˆ	Û[™[™IÏO–Éö*¶a6`vaˆ6*ö)ö*6*‰Ë	ö*¶a6`vaˆ6-6,vªv*‰Ë	ö*¶a6`va‰×Kˆ	ÜÛ™IÏO–Éö*¶a6`vaˆ6-6,vªv*‰Ë	ö-6av)ö,vaÈ6*¶av)ö,ÉË	öavb6*6)öã6a	×Kˆ	ØY™\ÜÉÏO–Éö(¶+ö,v,ÉË	öa¶-6)öa¶ã	×Kˆ	Û]]YIÏO–Éö.v,v-ˆ6+6.¶,v)ö`vã6)öã6ã	Ë	Û]]YIË	Û]	×Kˆ	ÛÛ™Ú]YIÏO–Éö-öb6a6+6.¶,v)ö`vã6)öã6ã	Ë	ÛÛ™Ú]YIË	Û™É×Kˆ	Ü™YÚ\Ý\™YÜØÚÛÛØÛÝ[	ÏO–Éöav+ö)ö,v,È6*ö*6*¸ #6-6+öaÉË	ö*¶.v+ö)ö+È6av+ö)ö,v,È6*ö*6*¸ #6-6+öaÉ×Kˆ	Ü™\™\Ù[]]™WØÛÝ[	ÏO–Éö*¶.v+ö)ö+È6a¶av)öã6a¶+ö«ö)öa‰Ë	öa¶av)öã6a¶+ö«ö)öa‰×Kˆ	ÜÝ]\ÉÏO–Éöb6-¶.vã6*ˆ6-6,vªv*‰Ë	öb6-¶.vã6*‰×Kˆ	Ü›Ùš[WØÛÛ\]IÏO–Éö*¶ªvavã6a6o¶,vb6`v)öã6a	Ë	öb6-¶.vã6*ˆ6*¶ªvavã6a6o¶,vb6`v)öã6a	×BˆNÂˆ	š[™Y[˜Ý[ÛŠ	Ù^J]\ÙJ	X\	[X\Ù\Ê^Ù›Ü™XXÚ
	[X\Ù\ÖÉÙ^WOÏÖ×H\È	J^ÉOWÜÜÝ—Û›Ü›J	JNÚYŠ\œ˜^WÚÙ^WÙ^\ÝÊ	K	X\
J\™]\›ˆ	X\ÉWNß\™]\›ˆ[ßNÂˆ	YV×NÙ›Ü™XXÚ
\œ˜^WÚÙ^\Ê	[X\Ù\ÊH\È	ÊIYÉ×OIš[™
	ÊNÉÝ]V×NÂˆ›ÜŠ	LNÉÛÝ[
	›ÝÜÊNÉŠÊÊ^È	I›ÝÜÖÉ—NÉÙ]Y›Š	ÊOO‰YÉ×OOO[[ÉÉÎš[J
Ýš[™ÊJ	ÉYÉ×WOÏÉÉÊJNÉØÚÛÛIÙ]
	ÜØÚÛÛ	ÊNÉÛÛ\[žOIÙ]
	ØÛÛ\[žIÊNÚYŠ[—Ø\œ˜^J	ÛÛ\[žKÉöa¶)öav-6+¶-IË	öa¶)öav.va6b6aIË	ËIË	ø %	×KYJJIÛÛ\[žOIÉÎÚYŠ	ØÚÛÛOOIÉÉ‰‰ÛÛ\[žOOOIÉÊXÛÛ[YNÉÝ]×OVÉØÛÙIÏO‰Ù]
	ØÛÙIÊK	ÜØÚÛÛ	ÏO‰ØÚÛÛ	Ù\ÝšXÝ	ÏO‰Ù]
	Ù\ÝšXÝ	ÊK	ÙÙ[™\‰ÏO‰Ù]
	ÙÙ[™\‰ÊK	ØÛÛ\[žIÏO‰ÛÛ\[žK	ÛX[˜YÙ\‰ÏO‰Ù]
	ÛX[˜YÙ\‰ÊK	ÛX[˜YÙ\—Û[Øš[IÏO‰Ù]
	ÛX[˜YÙ\—Û[Øš[IÊK	Û[™[™IÏO‰Ù]
	Û[™[™IÊK	ÜÛ™IÏO‰Ù]
	ÜÛ™IÊK	ØY™\ÜÉÏO‰Ù]
	ØY™\ÜÉÊK	Û]]YIÏO‰Ù]
	Û]]YIÊK	ÛÛ™Ú]YIÏO‰Ù]
	ÛÛ™Ú]YIÊK	Ü™YÚ\Ý\™YÜØÚÛÛØÛÝ[	ÏO‰Ù]
	Ü™YÚ\Ý\™YÜØÚÛÛØÛÝ[	ÊK	Ü™\™\Ù[]]™WØÛÝ[	ÏO‰Ù]
	Ü™\™\Ù[]]™WØÛÝ[	ÊK	ÜÝ]\ÉÏO‰Ù]
	ÜÝ]\ÉÊK	Ü›Ùš[WØÛÛ\]IÏO‰Ù]
	Ü›Ùš[WØÛÛ\]IÊWNßBˆ™]\›ˆ	Ý]ÂŸB‚‚œ›Ý]J	ÔÔÕ	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\ÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÙY]	ÊN×ÜÜÝ—ÝX›\Ê
NÉ˜[YOWÜÜÝ—Û›Ü›J	–ÉÛ˜[YI×OÏÉÉÊNÚYŠ	˜[YOOOIÉÊRŽ™\œ›ÜŠ	öa¶)öaH6-6,vªv*ˆ6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÚYŠŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘H˜[YOOÈ‹É˜[YWJJRŽ™\œ›ÜŠ	ö)öã6aˆ6-6,vªv*ˆ6`¶*6a6)öbÈ6*ö*6*ˆ6-6+öaÈ6)ö,ö*‰ËJNÑŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWØÛÛ\[šY\Ê˜[YKX[˜YÙ\—Û˜[YKÛ™KY™\ÜËX[˜YÙ\—Û[Øš[K[™[™WÜÛ™K]]YKÛ™Ú]YK™YÚ\Ý\™YÜØÚÛÛØÛÝ[™\™\Ù[]]™WØÛÝ[Ý]\Ë›Ùš[WØÛÛ\]JHSQTÊËËËËËËËËËËËÊH‹É˜[YKÜÜÝ—Û›Ü›J	–ÉÛX[˜YÙ\—Û˜[YI×OÏÉÉÊOÎ›[š[J	–ÉÜÛ™I×OÏÉÉÊOÎ›[ÜÜÝ—Û›Ü›J	–ÉØY™\ÜÉ×OÏÉÉÊOÎ›[š[J	–ÉÛX[˜YÙ\—Û[Øš[I×OÏÉÉÊOÎ›[š[J	–ÉÛ[™[™WÜÛ™I×OÏÉÉÊOÎ›[\ÜÙ]
	–ÉÛ]]YI×JI‰‰–ÉÛ]]YI×HOOIÉÏÊ›Ø]
I–ÉÛ]]YI×N›[\ÜÙ]
	–ÉÛÛ™Ú]YI×JI‰‰–ÉÛÛ™Ú]YI×HOOIÉÏÊ›Ø]
I–ÉÛÛ™Ú]YI×N›[X^

[
J	–ÉÜ™YÚ\Ý\™YÜØÚÛÛØÛÝ[	×OÏÌ
JKX^

[
J	–ÉÜ™\™\Ù[]]™WØÛÝ[	×OÏÌ
JKÜÜÝ—Û›Ü›J	–ÉÜÝ]\É×OÏÉö`v.v)öa	ÊOÎ‰ö`v.v)öa	ËY[\J	–ÉÜ›Ùš[WØÛÛ\]I×JOÌNŒJNÜ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏOŠ[
QŽŽœÊ
KO›\Ý[œÙ\Y

WNßJNÂœ›Ý]J	ÔU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\ËÞÚYIË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÙY]	ÊN×ÜÜÝ—ÝX›\Ê
NÉYJ[
IÉÚY	×NÚYŠQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘HYOÈ‹ÉYJJRŽ™\œ›ÜŠ	ö-6,vªv*ˆ6ã6)ö`v*ˆ6a¶-6+ÉË
NÉ˜[YOWÜÜÝ—Û›Ü›J	–ÉÛ˜[YI×OÏÉÉÊNÚYŠ	˜[YOOOIÉÊRŽ™\œ›ÜŠ	öa¶)öaH6-6,vªv*ˆ6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÑŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÑU˜[YOOËX[˜YÙ\—Û˜[YOOËÛ™OOËY™\ÜÏOËX[˜YÙ\—Û[Øš[OOË[™[™WÜÛ™OOË]]YOOËÛ™Ú]YOOË™YÚ\Ý\™YÜØÚÛÛØÛÝ[OË™\™\Ù[]]™WØÛÝ[OËÝ]\ÏOË›Ùš[WØÛÛ\]OOË\×ØXÝ]™OOÈÒT‘HYOÈ‹É˜[YKÜÜÝ—Û›Ü›J	–ÉÛX[˜YÙ\—Û˜[YI×OÏÉÉÊOÎ›[š[J	–ÉÜÛ™I×OÏÉÉÊOÎ›[ÜÜÝ—Û›Ü›J	–ÉØY™\ÜÉ×OÏÉÉÊOÎ›[š[J	–ÉÛX[˜YÙ\—Û[Øš[I×OÏÉÉÊOÎ›[š[J	–ÉÛ[™[™WÜÛ™I×OÏÉÉÊOÎ›[	–ÉÛ]]YI×HOOIÉÉ‰š\ÜÙ]
	–ÉÛ]]YI×JOÊ›Ø]
I–ÉÛ]]YI×N›[	–ÉÛÛ™Ú]YI×HOOIÉÉ‰š\ÜÙ]
	–ÉÛÛ™Ú]YI×JOÊ›Ø]
I–ÉÛÛ™Ú]YI×N›[X^

[
J	–ÉÜ™YÚ\Ý\™YÜØÚÛÛØÛÝ[	×OÏÌ
JKX^

[
J	–ÉÜ™\™\Ù[]]™WØÛÝ[	×OÏÌ
JKÜÜÝ—Û›Ü›J	–ÉÜÝ]\É×OÏÉö`v.v)öa	ÊOÎ‰ö`v.v)öa	ËY[\J	–ÉÜ›Ùš[WØÛÛ\]I×JOÌNŒ\ÜÙ]
	–ÉÚ\×ØXÝ]™I×JOÊ[
HHI–ÉÚ\×ØXÝ]™I×NŒK	YJNÜ™]\›ˆÉÛÚÉÏOYWNßJNÂœ›Ý]J	ÑSUIË	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\ËÞÚYIË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	Ù[]IÊN×ÜÜÝ—ÝX›\Ê
NÉYJ[
IÉÚY	×NÑŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÑU\×ØXÝ]™OLÝ]\ÏIö.¶ã6,v`v.v)öa	ÈÒT‘HYOÈ‹ÉYJNÜ™]\›ˆÉÛÚÉÏOYWNßJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛÉË[˜Ý[ÛŠ		‹	J^ÂˆYŠš[J
Ýš[™ÊJ	–ÉÛ˜[YI×OÏÉÉÊJOOOIÉÊ^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
N×ÜÜÝ—Ø]]ÜÙYYÜØÚÛÛÊ
NÂˆ	OWÜÜÝ—Û›Ü›J	–ÉÜÙX\˜Ú	×OÏÉÑÑUÉÜÙX\˜Ú	×OÏÉÉÊNÉÛÛ\[žOJ[
J	–ÉØÛÛ\[žWÚY	×OÏÉÑÑUÉØÛÛ\[žWÚY	×OÏÌ
NÉ\ÝšXÝWÜÜÝ—Ù\ÝšXÝÚÙ^J	–ÉÙ\ÝšXÝ	×OÏÉÑÑUÉÙ\ÝšXÝ	×OÏÉÉÊNÉÏVÉÜËš\×ØXÝ]™OLI×NÉ\™ÜÏV×NÂˆYŠ	HOOIÉÊ^ÉÖ×OIÊË›˜[YHRÑHÈÔˆË˜ÛÙHRÑHÊIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎßBˆYŠ	ÛÛ\[žJ^ÉÖ×OIÑVTÕÊÑSPÕH”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈÒT‘HœØÚÛÛÚY\ËšYS‘˜ÛÛ\[žWÚYOÊIÎÉ\™ÜÖ×OIÛÛ\[žNßBˆYŠ	\ÝšXÝOOIÉÊ^ÉÖ×OWÜÜÝ—Ù\ÝšXÝÜÜ[
	ÜË™YXØ][Û˜[Ù\ÝšXÝ	ÊK‰ÏOÉÎÉ\™ÜÖ×OWÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	\ÝšXÝ
NßBˆ	Ú\™OZ[\ÙJ	ÈS‘	Ë	ÊNÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕËšYË˜ÛÙKË›˜[YKË™YXØ][Û˜[Ù\ÝšXÝË™Ù[™\‹Ë˜Y™\ÜËË›]]YKË›Û™Ú]YKË›ØØ][Û—Ü™YÚ\Ý\™YØ]
ÑSPÕØÞ˜ÛÛ\[žWÚY”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÞÒT‘HØÞœØÚÛÛÚY\ËšYÔ‘Tˆ–HØÞš\×Üš[X\žHTÐËØÞ˜ÛÛ\[žWÚYTÐÈSRUJHÛÛ\[žWÚYÔ“ÕTÐÓÓÐU
TÕSÕË›˜[YHÔ‘Tˆ–HË›˜[YHÑTTUÔˆ	Ë	ÊHÛÛ\[žWÛ˜[Y\È”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØËœØÚÛÛÚY\ËšYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšY\ØË˜ÛÛ\[žWÚYÒT‘H	Ú\™HÔ“ÕT–HËšYÔ‘Tˆ–HË›˜[YHSRUL‹	\™ÜÊWNÂˆBˆÜÜÝ—Û™YY
	K	ØÜ™X]IÊN×ÜÜÝ—ÝX›\Ê
NÉ˜[YOWÜÜÝ—Û›Ü›J	–ÉÛ˜[YI×OÏÉÉÊNÚYŠ	˜[YOOOIÉÊRŽ™\œ›ÜŠ	öa¶)öaH6av+ö,v,öaÈ6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÉ\ÝšXÝWÜÜÝ—Ù\ÝšXÝÚÙ^J	–ÉÙYXØ][Û˜[Ù\ÝšXÝ	×OÏÉÉÊNÚYŠ	\ÝšXÝOOIÉßWÜÜÝ—Ý˜[YÙ\ÝšXÝ
	\ÝšXÝ
JRŽ™\œ›ÜŠ	öa¶)ö+vã6aÈ6(¶avb6,¶-6ã6)öa¶*¶+¶)ö*8 #6-6+öaÈ6av.v*¶*6,H6ã6)È6`v.v)öa6a¶ã6,ö*‹‰ËŒŠNÉÏZ[—Ø\œ˜^J	–ÉÙÙ[™\‰×OÏÉÉËÉö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉ×KYJOÉ–ÉÙÙ[™\‰×N‰öa¶)öav-6+¶-IÎÉÚYHY[\J	–ÉØÛÛ\[žWÚY	×JOÊ[
I–ÉØÛÛ\[žWÚY	×NŒÚYŠ	ÚY	‰ˆQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉÚYJJRŽ™\œ›ÜŠ	ö-6,vªv*ˆ6av+6,vã6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÖÉ]	™×O]˜[YÙ[Ê	–ÉÛ]]YI×OÏÛ[	–ÉÛÛ™Ú]YI×OÏÛ[
NÑŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛÊÛÙK˜[YKYXØ][Û˜[Ù\ÝšXÝÙ[™\‹Y™\ÜË]]YKÛ™Ú]YKØØ][Û—Ü™YÚ\Ý\™YØ]
HSQTÊËËËËËËËÊH‹×ÜÜÝ—Û›Ü›J	–ÉØÛÙI×OÏÉÉÊOÎ›[	˜[YK	\ÝšXÝÎ›[	ËÜÜÝ—Û›Ü›J	–ÉØY™\ÜÉ×OÏÉÉÊOÎ›[	]	™Ë
	]OO[[	‰‰™ÈOO[[
OÙ]J	ÖK[KYšNœÉÊN›[JNÉÚYJ[
QŽŽœÊ
KO›\Ý[œÙ\Y

NÚYŠ	ÚY
QŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÊØÚÛÛÚYÛÛ\[žWÚY\×Üš[X\žJHSQTÊËËJH‹ÉÚY	ÚYJNÜ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏO‰ÚYNÂŸJNÂœ›Ý]J	ÔU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛËÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÙY]	ÊN×ÜÜÝ—ÝX›\Ê
NÉYJ[
IÉÚY	×NÉ^\Ý[™ÏQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘HYOÈ‹ÉYJNÚYŠI^\Ý[™ÊRŽ™\œ›ÜŠ	öav+ö,v,öaÈ6ã6)ö`v*ˆ6a¶-6+ÉË
NÂˆ	˜[YOWÜÜÝ—Û›Ü›J	–ÉÛ˜[YI×OÏÉ^\Ý[™ÖÉÛ˜[YI×JNÚYŠ	˜[YOOOIÉÊRŽ™\œ›ÜŠ	öa¶)öaH6av+ö,v,öaÈ6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÉÏZ[—Ø\œ˜^J	–ÉÙÙ[™\‰×OÏÉ^\Ý[™ÖÉÙÙ[™\‰×KÉö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉ×KYJOÉ–ÉÙÙ[™\‰×NŠ	^\Ý[™ÖÉÙÙ[™\‰×OÎ‰öa¶)öav-6+¶-IÊNÂˆ	ÛÙOX\œ˜^WÚÙ^WÙ^\ÝÊ	ØÛÙIË	ŠOÊÜÜÝ—Û›Ü›J	–ÉØÛÙI×JOÎ›[
N‰^\Ý[™ÖÉØÛÙI×NÉ\ÝšXÝX\œ˜^WÚÙ^WÙ^\ÝÊ	ÙYXØ][Û˜[Ù\ÝšXÝ	Ë	ŠOÊÜÜÝ—Ù\ÝšXÝÚÙ^J	–ÉÙYXØ][Û˜[Ù\ÝšXÝ	×JOÎ›[
N—ÜÜÝ—Ù\ÝšXÝÚÙ^J	^\Ý[™ÖÉÙYXØ][Û˜[Ù\ÝšXÝ	×JNÚYŠ	\ÝšXÝOO[[WÜÜÝ—Ý˜[YÙ\ÝšXÝ
	\ÝšXÝ
JRŽ™\œ›ÜŠ	öa¶)ö+vã6aÈ6(¶avb6,¶-6ã6)öa¶*¶+¶)ö*8 #6-6+öaÈ6av.v*¶*6,H6ã6)È6`v.v)öa6a¶ã6,ö*‹‰ËŒŠNÉY™\ÜÏX\œ˜^WÚÙ^WÙ^\ÝÊ	ØY™\ÜÉË	ŠOÊÜÜÝ—Û›Ü›J	–ÉØY™\ÜÉ×JOÎ›[
N‰^\Ý[™ÖÉØY™\ÜÉ×NÂˆYŠ\œ˜^WÚÙ^WÙ^\ÝÊ	Û]]YIË	Š_\œ˜^WÚÙ^WÙ^\ÝÊ	ÛÛ™Ú]YIË	ŠJ^ÖÉ]	™×O]˜[YÙ[Ê	–ÉÛ]]YI×OÏÛ[	–ÉÛÛ™Ú]YI×OÏÛ[
NÑŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÑUÛÙOOË˜[YOOËYXØ][Û˜[Ù\ÝšXÝOËÙ[™\OËY™\ÜÏOË]]YOOËÛ™Ú]YOOËØØ][Û—Ü™YÚ\Ý\™YØ]OÈÒT‘HYOÈ‹ÉÛÙK	˜[YK	\ÝšXÝ	Ë	Y™\ÜË	]	™Ë
	]OO[[	‰‰™ÈOO[[
OÙ]J	ÖK[KYšNœÉÊN›[	YJNßBˆ[ÙHŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÑUÛÙOOË˜[YOOËYXØ][Û˜[Ù\ÝšXÝOËÙ[™\OËY™\ÜÏOÈÒT‘HYOÈ‹ÉÛÙK	˜[YK	\ÝšXÝ	Ë	Y™\ÜË	YJNÂˆYŠ\œ˜^WÚÙ^WÙ^\ÝÊ	ØÛÛ\[žWÚY	Ë	ŠJ^ÑŽŽœ[Š‘SUH”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈÒT‘HØÚÛÛÚYOÈ‹ÉYJNÉÚYJ[
I–ÉØÛÛ\[žWÚY	×NÚYŠ	ÚY
^ÚYŠQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉÚYJJRŽ™\œ›ÜŠ	ö-6,vªv*ˆ6av+6,vã6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÑŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÊØÚÛÛÚYÛÛ\[žWÚY\×Üš[X\žJHSQTÊËËJH‹ÉY	ÚYJNß_Bˆ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏO‰YNÂŸJNÂœ›Ý]J	ÑSUIË	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛËÞÚYIË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	Ù[]IÊN×ÜÜÝ—ÝX›\Ê
NÑŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÑU\×ØXÝ]™OLÒT‘HYOÈ‹Ê[
IÉÚY	×WJNÜ™]\›ˆÉÛÚÉÏOYWNßJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKØXØÙ\ÜÉË[˜Ý[ÛŠ		‹	J^ÂˆËÈ\›Z\ÜÚ[Ûˆ›Ø™H\È™XY[Û›Kˆ™]™\ˆ[ˆ›Y]ÜØÚ[XHXZ[[˜[˜ÙH]ÙÚ[‹‚ˆ	YZ[WÜÜÝ—Ü›ÛWÚ\×ØYZ[Š	JNÂˆ	IYZ[Ö×N‘ŽŽ›Û™J”ÑSPÕØ[—ÝšY]ËØ[—ØÜ™X]KØ[—ÙY]Ø[—Ù[]KØ[—Ú[\ÜØ[—Ü™\Ü”“ÓHØÚÛÛÜÙ\šXÙWÜ\›Z\ÜÚ[ÛœÈÒT‘H›ÛWÚYOÈ‹Ê[
IVÉÜ›ÛWÚY	×WJNÂˆ	Ý]VÉØ[ÝÙY	ÏO‰YZ[ŸY[\J	–ÉØØ[—ÝšY]É×JWNÂˆ›Ü™XXÚ
ÉØÜ™X]IË	ÙY]	Ë	Ù[]IË	Ú[\Ü	Ë	Ü™\Ü	×H\È	XÝ[ÛŠIÝ]ÉØØ[—ÉË‰XÝ[Û—OIYZ[ŸY[\J	–ÉØØ[—ÉË‰XÝ[Û—JNÂˆ™]\›ˆ	Ý]ÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKØ›ÛÝÝ˜\	Ë[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊNÈÜÜÝ—ÝX›\Ê
NÈÜÜÝ—Ø]]ÜÙYYÜØÚÛÛÊ
NÂˆ	\ÝšXÝ›ÝÜÏQŽŽ˜[
”ÑSPÕTÕSÕ’SJYXØ][Û˜[Ù\ÝšXÝ
HTÈ]H”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘H\×ØXÝ]™OLHS‘YXØ][Û˜[Ù\ÝšXÝTÈ“Õ•SS‘’SJYXØ][Û˜[Ù\ÝšXÝ
O‰ÉÈÔ‘Tˆ–H]HŠNÂˆ	\ÝšXÝÏV×NÈ›Ü™XXÚ
	\ÝšXÝ›ÝÜÈ\È	›ÝÊ^É]OWÜÜÝ—Û›Ü›J	›ÝÖÉÝ]I×OÏÉÉÊNÚYŠ	]HOOIÉÉ‰ˆZ[—Ø\œ˜^J	]K	\ÝšXÝËYJJI\ÝšXÝÖ×OI]NßBˆ	Y]OVÂˆ	Ù\ÝšXÝÉÏO‰\ÝšXÝËˆ	ÙÙ[™\œÉÏO–Éö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉË	öa¶)öav-6+¶-I×Kˆ	Ùš]™\—ÙÙ[™\œÉÏO–Éö+¶)öa¶aIË	ö(¶`¶)ÉË	öa¶)öav-6+¶-I×Kˆ	Ý™ZXÛWÝ\\ÉÏO˜\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ]H”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\ÈÒT‘H\×ØXÝ]™OLHÔ‘Tˆ–HÛÜÛÜ™\‹YŠK	Ý]IÊKˆ	Ý™ZXÛWØÛÛÜœÉÏO˜\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ]H”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÈÒT‘H\×ØXÝ]™OLHÔ‘Tˆ–HÛÜÛÜ™\‹YŠK	Ý]IÊKˆ	Ýš[Û][ÛœÉÏO‘ŽŽ˜[
”ÑSPÕY]H”“ÓHØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈÒT‘H\×ØXÝ]™OLHÔ‘Tˆ–HÛÜÛÜ™\‹YŠBˆNÂˆ	ÛÛ\[šY\ÏQŽŽ˜[
”ÑSPÕËšYË›˜[YKË›X[˜YÙ\—Û˜[YKË›X[˜YÙ\—Û[Øš[KË›[™[™WÜÛ™KËœÛ™KË˜Y™\ÜËË›]]YKË›Û™Ú]YKËœ™YÚ\Ý\™YÜØÚÛÛØÛÝ[Ëœ™\™\Ù[]]™WØÛÝ[ËœÝ]\ËËœ›Ùš[WØÛÛ\]KËš\×ØXÝ]™KÓÕS•
TÕSÕØËœØÚÛÛÚY
HØÚÛÛØÛÝ[”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØË˜ÛÛ\[žWÚYXËšYÒT‘HËš\×ØXÝ]™OLHÔ“ÕT–HËšYÔ‘Tˆ–HË›˜[YHŠNÂˆ	ØÚÛÛÏQŽŽ˜[
”ÑSPÕËšYË˜ÛÙKË›˜[YKË™YXØ][Û˜[Ù\ÝšXÝË™Ù[™\‹Ë˜Y™\ÜËË›]]YKË›Û™Ú]YKË›ØØ][Û—Ü™YÚ\Ý\™YØ]
ÑSPÕØÞ˜ÛÛ\[žWÚY”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÞÒT‘HØÞœØÚÛÛÚY\ËšYÔ‘Tˆ–HØÞš\×Üš[X\žHTÐËØÞ˜ÛÛ\[žWÚYTÐÈSRUJHÛÛ\[žWÚYÔ“ÕTÐÓÓÐU
TÕSÕË›˜[YHÔ‘Tˆ–HË›˜[YHÑTTUÔˆ	Ë	ÊHÛÛ\[žWÛ˜[Y\È”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØËœØÚÛÛÚY\ËšYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšY\ØË˜ÛÛ\[žWÚYÒT‘HËš\×ØXÝ]™OLHÔ“ÕT–HËšYÔ‘Tˆ–HË›˜[YHŠNÂˆ™]\›ˆÉÝ™\œÚ[Û‰ÏOŒK	ÙÙ[™\˜]YØ]	ÏO™]J	ØÉÊK	ÛY]IÏO‰Y]K	ØÛÛ\[šY\ÉÏO‰ÛÛ\[šY\Ë	ÜØÚÛÛÉÏO‰ØÚÛÛË	ØÛÝ[ÉÏO–ÉÙ\ÝšXÝÉÏO˜ÛÝ[
	\ÝšXÝÊK	ØÛÛ\[šY\ÉÏO˜ÛÝ[
	ÛÛ\[šY\ÊK	ÜØÚÛÛÉÏO˜ÛÝ[
	ØÚÛÛÊWWNÂŸJNÂ‹ËÈØ[›ÛšXØ[ØÚÛÛ\Ù\šXÙH\Ú›Ø\™›Ý]NÈ\ÈYš[š][Ûˆ[œÈ™Y›Ü™H›Ý]\×Ù^˜Kœ‚œ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÙ\Ú›Ø\™	Ë[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
N×ÜÜÝ—Ø]]ÜÙYYÜØÚÛÛÊ
NÂˆ	\ÝšXÝWÜÜÝ—Ù\ÝšXÝÚÙ^J	ÑÑUÉÙ\ÝšXÝ	×OÏÉÉÊNÉÛÛ\[žOJ[
J	ÑÑUÉØÛÛ\[žWÚY	×OÏÌ
NÉÏVÉÌOLI×NÉOV×NÂˆYŠ	\ÝšXÝOOIÉÊ^ÉÖ×OWÜÜÝ—Ù\ÝšXÝÜÜ[
	ÚK™YXØ][Û˜[Ù\ÝšXÝ	ÊK‰ÏOÉÎÉV×OI\ÝšXÝßBˆYŠ	ÛÛ\[žJ^ÉÖ×OIÚK˜ÛÛ\[žWÚYOÉÎÉV×OIÛÛ\[žNßBˆ	Ú\™OZ[\ÙJ	ÈS‘	Ë	ÊNÂˆ	XÝ]™TØÚÛÛÏJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘H\×ØXÝ]™OLHŠVÉÛ‰×OÏÌ
NÂˆ	ÝY[Ý[J[
JŽŽ›Û™J”ÑSPÕÓÐSTÐÑJÕSJÝY[ØÛÝ[
K
Hˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘H\×ØXÝ]™OLHŠVÉÛ‰×OÏÌ
NÂˆ	XÝ]™PÛÛ\[šY\ÏJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘H\×ØXÝ]™OLHŠVÉÛ‰×OÏÌ
NÂˆ	XÝ]™U™ZXÛ\ÏJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\ÈÒT‘H\×ØXÝ]™OLHŠVÉÛ‰×OÏÌ
NÂˆ	[œÜXÝ[ÛœÏJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘H	Ú\™H‹	JVÉÛ‰×OÏÌ
NÂˆ	[œÜXÝ[ÛœÌÌJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘HK˜Ü™X]YØ]QUWÔÕPŠ“ÕÊ
KS•T•SÌVJHS‘	Ú\™H‹	JVÉÛ‰×OÏÌ
NÂˆ	š[Û][ÛœÏJ[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ“ÒSˆØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÓˆKšY^š[œÜXÝ[Û—ÚY“ÒSˆØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈˆÓˆ‹šY^š[Û][Û—Ý\WÚYÒT‘H	Ú\™HS‘‹š\×ØXÝ]™OLH‹	JVÉÛ‰×OÏÌ
NÂˆ	[˜[YÙ\J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘HK˜Ù\YšXØ]WÜÝ]\ÈSˆ
	öa¶)öav.v*¶*6,IË	ö)ö,v)ö)¶aÈ6a¶-6+ÉÊHS‘	Ú\™H‹	JVÉÛ‰×OÏÌ
NÂˆ	]™Õš[ÛI[œÜXÝ[ÛœÏŒÜ›Ý[™
	š[Û][ÛœËÉ[œÜXÝ[ÛœËŠNŒÂˆ	žQ\ÝšXÝQŽŽ˜[
”ÑSPÕÓÐSTÐÑJ•SQŠ’SJK™YXØ][Û˜[Ù\ÝšXÝ
K	ÉÊK	öa¶)öav-6+¶-IÊHX™[ÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘H	Ú\™HÔ“ÕT–HK™YXØ][Û˜[Ù\ÝšXÝÔ‘Tˆ–HˆTÐÈ‹	JNÂˆ	žPÛÛ\[žOQŽŽ˜[
”ÑSPÕÓÐSTÐÑJ•SQŠ’SJË›˜[YJK	ÉÊK	öa¶)öav-6+¶-IÊHX™[ÓÕS•
KšY
Hˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšYZK˜ÛÛ\[žWÚYÒT‘H	Ú\™HÔ“ÕT–HËšYË›˜[YHÔ‘Tˆ–HˆTÐÈSRULˆ‹	JNÂˆ	žUš[Û][ÛQŽŽ˜[
”ÑSPÕÓÐSTÐÑJ•SQŠ’SJ‹]JK	ÉÊK	öa¶)öav-6+¶-IÊHX™[ÓÕS•
]‹š[œÜXÝ[Û—ÚY
Hˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ]ˆ“ÒSˆØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈˆÓˆ‹šYZ]‹š[Û][Û—Ý\WÚY“ÒSˆØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÓˆKšYZ]‹š[œÜXÝ[Û—ÚYÒT‘H	Ú\™HS‘‹š\×ØXÝ]™OLHÔ“ÕT–H‹šY‹]HÔ‘Tˆ–HˆTÐÈSRUŒ‹	JNÂˆ	žUš[Û][ÛX\œ˜^WÝ˜[Y\Ê\œ˜^WÙš[\Š	žUš[Û][Û‹[˜Ý[ÛŠ	›ÝÊ^Ü™]\›ˆWÜÜÝ—Ú\×ØÙ\YšXØ]WÝš[Û][Û—Ý]J	›ÝÖÉÛX™[	×OÏÉÉÊNßJJNÂˆ	žTØÚÛÛQŽŽ˜[
”ÑSPÕÓÐSTÐÑJ•SQŠ’SJË›˜[YJK	ÉÊK	öa¶)öav-6+¶-IÊHX™[ÓÕS•
KšY
Hˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈÓˆËšYZKœØÚÛÛÚYÒT‘H	Ú\™HÔ“ÕT–HËšYË›˜[YHÔ‘Tˆ–HˆTÐÈSRULˆ‹	JNÂˆ	™ZXÛU\\ÏQŽŽ˜[
”ÑSPÕÓÐSTÐÑJ•SQŠ’SJ™ZXÛWÝ\JK	ÉÊK	öa¶)öav-6+¶-IÊHX™[ÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\ÈÒT‘H\×ØXÝ]™OLHÔ“ÕT–H™ZXÛWÝ\HÔ‘Tˆ–HˆTÐÈSRULŠNÂˆ	Ù\YšXØ]\ÏQŽŽ˜[
”ÑSPÕK˜Ù\YšXØ]WÜÝ]\ÈX™[ÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘H	Ú\™HÔ“ÕT–HK˜Ù\YšXØ]WÜÝ]\ÈÔ‘Tˆ–HˆTÐÈ‹	JNÂˆËÈ6*6)ö,¶aöe6a¶avb6+ö)ö,H6*6,H6)ö,ö)ö,È6av)öaÈ6-6av,öã6+6)ö,vã6*¶.vã6ã6aˆ6avã8 #6-6b6+ö#6a¶aÈ6av)öaÈ6avã6a6)ö+öã‚ˆ	Ù^O[™]È]U[YR[[]]X›J	ÝÙ^IÊNÂˆ	˜[[T\ÏY[˜Ý[ÛŠ]U[YR[[]]X›H	]J^Âˆ	ÞOJ[
I]KO™›Ü›X]
	ÖIÊNÉÛOJ[
I]KO™›Ü›X]
	Û‰ÊNÉÙJ[
I]KO™›Ü›X]
	Ú‰ÊNÂˆ	ÙOVÌÌKNKLLŒMLKNKŒL‹ËÌËÌÌÍNÂˆYŠ	ÞOŒMŒ
^ÉžONMÎNÉÞKOLMŒßY[Ù^ÉžOLÉÞKOMŒŒNßBˆ	ÞLIÛOŒÉÞJÌN‰ÞNÂˆ	^\ÏLÍJ‰ÞJÊ[
Y›ÛÜŠ
	ÞLŠÌÊKÍ
KJ[
Y›ÛÜŠ
	ÞLŠÎNJKÌL
JÊ[
Y›ÛÜŠ
	ÞLŠÌÎNJKÍ
KN
ÉÙ
ÉÙVÉÛKLWNÂˆ	žJÏLÌÊŠ[
Y›ÛÜŠ	^\ËÌLŒLÊNÉ^\ÉOLLŒLÎÂˆ	žJÏM
Š[
Y›ÛÜŠ	^\ËÌMŒJNÉ^\ÉOLMŒNÂˆYŠ	^\ÏŒÍJ^ÉžJÏJ[
Y›ÛÜŠ
	^\ËLJKÌÍJNÉ^\ÏJ	^\ËLJILÍNßBˆ	›OI^\ÏNÌJÊ[
Y›ÛÜŠ	^\ËÌÌJNÊÊ[
Y›ÛÜŠ
	^\ËLNŠKÌÌ
NÂˆ	™LJÊ	^\ÏNÉ^\ÉLÌNŠ	^\ËLNŠILÌ
NÂˆ™]\›ˆÉžK	›K	™NÂˆNÂˆÉÝ\œ™[–YX\‹	Ý\œ™[“[ÛOI˜[[T\Ê	Ù^JNÂˆ	[ÛÝ\IÙ^NÂˆ›ÜŠ	Ý\LÉÝ\ÌNÉÝ\
ÊÊ^Âˆ	™]I[ÛÝ\O›[ÙYžJ	ËLH^IÊNÖÉK	WOI˜[[T\Ê	™]ŠNÂˆYŠ	HOOIÝ\œ™[–YX\Ÿ	HOOIÝ\œ™[“[Û
Xœ™XZÎÂˆ	[ÛÝ\I™]ŽÂˆBˆ	[Û[™IÙ^NÂˆ›ÜŠ	Ý\LÉÝ\ÌNÉÝ\
ÊÊ^Âˆ	™^I[Û[™O›[ÙYžJ	ÊÌH^IÊNÖÉžK	›WOI˜[[T\Ê	™^
NÂˆYŠ	žHOOIÝ\œ™[–YX\Ÿ	›HOOIÝ\œ™[“[Û
Xœ™XZÎÂˆ	[Û[™I™^ÂˆBˆ	™[™›ÝÜÏQŽŽ˜[
”ÑSPÕUJK˜Ü™X]YØ]
H^WÚÙ^KÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘HK˜Ü™X]YØ]OÈS‘K˜Ü™X]YØ]ÈS‘	Ú\™HÔ“ÕT–HUJK˜Ü™X]YØ]
HÔ‘Tˆ–H^WÚÙ^HTÐÈ‹\œ˜^WÛY\™ÙJÉ[ÛÝ\O™›Ü›X]
	ÖK[KYŒŒ	ÊK	[Û[™O›[ÙYžJ	ÊÌH^IÊKO™›Ü›X]
	ÖK[KYŒŒ	ÊWK	JJNÂˆ	™[™ÛÝ[ÏV×NÂˆ›Ü™XXÚ
	™[™›ÝÜÈ\È	Š^É™[™ÛÝ[ÖÊÝš[™ÊI–ÉÙ^WÚÙ^I×WOJ[
I–ÉÛ‰×NßBˆ	™[™V×NÂˆ›ÜŠ	^OI[ÛÝ\É^OI[Û[™É^OI^KO›[ÙYžJ	ÊÌH^IÊJ^Âˆ	Ù^OI^KO™›Ü›X]
	ÖK[KY	ÊNÂˆ	™[™×OVÉÞ[IÏO‰Ù^K	Û‰ÏO‰™[™ÛÝ[ÖÉÙ^WOÏÌNÂˆBˆ	\ÝšXÝØÚÛÛÏQŽŽ˜[
”ÑSPÕÓÐSTÐÑJ•SQŠ’SJYXØ][Û˜[Ù\ÝšXÝ
K	ÉÊK	öa¶)öav-6+¶-IÊHX™[ÓÕS•

ŠH‹ÓÐSTÐÑJÕSJÝY[ØÛÝ[
K
HÝY[È”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘H\×ØXÝ]™OLHÔ“ÕT–HYXØ][Û˜[Ù\ÝšXÝÔ‘Tˆ–HˆTÐÈŠNÂˆ	XÝ]™R[œÜXÝÜœÏV×NÉXÝ]™R[œÜXÝÜÛÝ[LÂˆËÈ6+ö,H6+öã6*¶)ö*6ã6,ø #6aö)öã6`¶+öã6avã6-6a¶)ö,öaöe6*ö*6*¸ #6ªva¶a¶+öaÈ6avavªvaˆ6)ö,ö*ˆ6*6)È6a¶)öaH6+öã6«ö,vã6,6+¶ã6,vaÈ6-6+öaÈ6*6)ö-6+ö&È6,ö*¶b6aˆ6avb6+6b6+È6,v)È6)ö,ˆ6+¶b6+ÈØÚ[XH6*¶-6+¶ã6-H6*6+öaË‚ˆ	[œÜXÝ[ÛÛÛ[[œÏV×NÂˆž^Ù›Ü™XXÚ
ŽŽ˜[
”ÒÕÈÓÓSS”È”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈŠH\È	ÛÛ[[Š^ÉšY[JÝš[™ÊJ	ÛÛ[[–ÉÑšY[	×OÏÉÛÛ[[–ÉÙšY[	×OÏÉÉÊNÚYŠ	šY[OOIÉÊI[œÜXÝ[ÛÛÛ[[œÖÉšY[O]YNß_XØ]Ú
›ÝØX›H	J^Ù\œ›Ü—ÛÙÊ	ÔØÚÛÛÙ\šXÙH[œÜXÝÜˆØÚ[XH[œÜXÝ[Ûˆ˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNßBˆ	[œÜXÝÜ‘šY[ÏV×NÂˆ›Ü™XXÚ
ÉÚ[œÜXÝÜ—Ý\Ù\—ÚY	Ë	Ú[œÜXÝÜ—ÚY	Ë	Ý\Ù\—ÚY	Ë	ØÜ™X]YØžWÝ\Ù\—ÚY	Ë	ØÜ™X]YØžI×H\È	šY[
^ÚYŠ\ÜÙ]
	[œÜXÝ[ÛÛÛ[[œÖÉšY[JJI[œÜXÝÜ‘šY[Ö×OIÓ•SQŠK˜	Ë‰šY[‰Ø
IÎßBˆ	[œÜXÝÜ‘^XÛÝ[
	[œÜXÝÜ‘šY[ÊOÉÐÓÐSTÐÑJ	Ëš[\ÙJ	Ë	Ë	[œÜXÝÜ‘šY[ÊK‰ÊIÎ‰Ó•S	ÎÂˆYŠ	[œÜXÝÜ‘^ˆOOIÓ•S	Ê^Âˆž^Âˆ	XÝ]™R[œÜXÝÜÛÝ[J[
JŽŽ›Û™J”ÑSPÕÓÕS•
TÕSÕ	[œÜXÝÜ‘^ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘H	[œÜXÝÜ‘^ˆTÈ“Õ•SS‘K˜Ü™X]YØ]QUWÔÕPŠ“ÕÊ
KS•T•SÌVJHS‘	Ú\™H‹	JVÉÛ‰×OÏÌ
NÂˆXØ]Ú
›ÝØX›H	J^Ù\œ›Ü—ÛÙÊ	ÔØÚÛÛÙ\šXÙHXÝ]™H[œÜXÝÜˆÛÝ[˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNßBˆž^Âˆ	XÝ]™R[œÜXÝÜœÏQŽŽ˜[
”ÑSPÕ	[œÜXÝÜ‘^ˆYˆÓÐSTÐÑJ•SQŠ’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJK	ÉÊKÓÓÐU
	ö*6)ö,¶,v,ÈÉË	[œÜXÝÜ‘^ŠJH˜[YKˆÓÐSTÐÑJ‹]K	ÉÊH›ÛWÝ]KÓÕS•

ŠH[œÜXÝ[Û—ØÛÝ[ˆÕSJÐTÑHÒSˆK˜Ü™X]YØ]QUWÔÕPŠ“ÕÊ
KS•T•SÌVJHSˆHSÑHS‘
H[œÜXÝ[Û—ØÛÝ[ÌÌˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈBˆQ•“ÒSˆ\Ù\œÈHÓˆKšYI[œÜXÝÜ‘^‚ˆQ•“ÒSˆ›Û\ÈˆÓˆ‹šY]Kœ›ÛWÚYˆÒT‘H	[œÜXÝÜ‘^ˆTÈ“Õ•SS‘K˜Ü™X]YØ]QUWÔÕPŠ“ÕÊ
KS•T•SÌVJHS‘	Ú\™BˆÔ“ÕT–H	[œÜXÝÜ‘^‹K™š\œÝÛ˜[YKK›\ÝÛ˜[YK‹]BˆÔ‘Tˆ–H[œÜXÝ[Û—ØÛÝ[ÌÌTÐË[œÜXÝ[Û—ØÛÝ[TÐË˜[YHTÐÈ‹	JNÂˆYŠIXÝ]™R[œÜXÝÜÛÝ[
IXÝ]™R[œÜXÝÜÛÝ[XÛÝ[
	XÝ]™R[œÜXÝÜœÊNÂˆXØ]Ú
›ÝØX›H	J^ÉXÝ]™R[œÜXÝÜœÏV×NÙ\œ›Ü—ÛÙÊ	ÔØÚÛÛÙ\šXÙHXÝ]™H[œÜXÝÜˆ\Ý˜Z[Yˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNßBˆBˆ™]\›ˆÉØØ\™ÉÏO–ÉØXÝ]™WÜØÚÛÛÉÏO‰XÝ]™TØÚÛÛË	ÜÝY[ÉÏO‰ÝY[Ý[	ØXÝ]™WØÛÛ\[šY\ÉÏO‰XÝ]™PÛÛ\[šY\Ë	ØXÝ]™WÝ™ZXÛ\ÉÏO‰XÝ]™U™ZXÛ\Ë	Ú[œÜXÝ[ÛœÉÏO‰[œÜXÝ[ÛœË	Ú[œÜXÝ[Ûœ×ÌÌ	ÏO‰[œÜXÝ[ÛœÌÌ	ØXÝ]™WÚ[œÜXÝÜœÉÏO‰XÝ]™R[œÜXÝÜÛÝ[	Ýš[Û][ÛœÉÏO‰š[Û][ÛœË	Ú[˜[YØÙ\YšXØ]\ÉÏO‰[˜[YÙ\	Ø]™×Ýš[Û][Ûœ×Ü\—Ú[œÜXÝ[Û‰ÏO‰]™Õš[ÛKˆ	ØžWÙ\ÝšXÝ	ÏO‰žQ\ÝšXÝ	ØžWØÛÛ\[žIÏO‰žPÛÛ\[žK	ØžWÝš[Û][Û‰ÏO‰žUš[Û][Û‹	ØžWÜØÚÛÛ	ÏO‰žTØÚÛÛ	Ý™ZXÛWÝ\\ÉÏO‰™ZXÛU\\Ë	ØÙ\YšXØ]\ÉÏO‰Ù\YšXØ]\Ë	Ý™[™	ÏO‰™[™	Ù\ÝšXÝÜØÚÛÛÉÏO‰\ÝšXÝØÚÛÛË	ØXÝ]™WÚ[œÜXÝÜœÉÏO‰XÝ]™R[œÜXÝÜœË	ÙÙ[™\˜]YØ]	ÏO™]J	ÖK[KYšNœÉÊWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÛY]IË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊNÈÜÜÝ—ÝX›\Ê
NÂˆËÈ6`vaö,v,ö*ˆ6a¶b6)ö+vã6)ö,ˆ6+¶b6+È6+ö)ö+öaöe6av+ö)ö,v,È6+¶b6)öa¶+öaÈ6avã8 #6-6b6+ö&È6+6+öb6a6*¶a¶.6ã6av)ö*ˆ6`v`¶-È6*¶a¶.6ã6av)ö*‚ˆËÈ6ªvavªvã6)ö,ö*ˆ6b6a¶*6)öã6+È6*6)ö.v*È6+v,6`H6a¶b6)ö+vã6b6)ö`¶.vã6avb6+6b6+È6+ö,HØÚÛÛÜÙ\šXÙWÜØÚÛÛÈ6-6b6+Ë‚ˆ	\ÝšXÝ›ÝÜÏQŽŽ˜[
”ÑSPÕTÕSÕ’SJYXØ][Û˜[Ù\ÝšXÝ
HTÈ]Bˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÂˆÒT‘H\×ØXÝ]™OLBˆS‘YXØ][Û˜[Ù\ÝšXÝTÈ“Õ•SˆS‘’SJYXØ][Û˜[Ù\ÝšXÝ
O‰ÉÂˆÔ‘Tˆ–H]HŠNÂˆ	\ÝšXÝÏV×NÂˆ›Ü™XXÚ
	\ÝšXÝ›ÝÜÈ\È	›ÝÊ^Âˆ	]OWÜÜÝ—Û›Ü›J	›ÝÖÉÝ]I×OÏÉÉÊNÂˆYŠ	]HOOIÉÈ	‰ˆZ[—Ø\œ˜^J	]K	\ÝšXÝËYJJH	\ÝšXÝÖ×OI]NÂˆBˆ™]\›ˆÂˆ	Ù\ÝšXÝÉÏO‰\ÝšXÝËˆ	ÙÙ[™\œÉÏO–Éö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉË	öa¶)öav-6+¶-I×Kˆ	Ùš]™\—ÙÙ[™\œÉÏO–Éö+¶)öa¶aIË	ö(¶`¶)ÉË	öa¶)öav-6+¶-I×Kˆ	Ý™ZXÛWÝ\\ÉÏO˜\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ]H”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\ÈÒT‘H\×ØXÝ]™OLHÔ‘Tˆ–HÛÜÛÜ™\‹YŠK	Ý]IÊKˆ	Ý™ZXÛWØÛÛÜœÉÏO˜\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ]H”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÈÒT‘H\×ØXÝ]™OLHÔ‘Tˆ–HÛÜÛÜ™\‹YŠK	Ý]IÊKˆ	Ýš[Û][ÛœÉÏO‘ŽŽ˜[
”ÑSPÕY]H”“ÓHØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈÒT‘H\×ØXÝ]™OLHÔ‘Tˆ–HÛÜÛÜ™\‹YŠBˆNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\ÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
NÉOWÜÜÝ—Û›Ü›J	ÑÑUÉÜÙX\˜Ú	×OÏÉÉÊNÉYÙO[X^
K
[
J	ÑÑUÉÜYÙI×OÏÌJJNÉ[Z][X^
KZ[ŠL
[
J	ÑÑUÉÛ[Z]	×OÏÍL
JJNÉÚ\™OIHOOIÉÏÉÕÒT‘HËš\×ØXÝ]™OLHS‘Ë›˜[YHRÑHÉÎ‰ÕÒT‘HËš\×ØXÝ]™OLIÎÉ\™ÜÏIHOOIÉÏÖÉÉIË‰K‰ÉI×N–×NÉÝ[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈ	Ú\™H‹	\™ÜÊVÉÛ‰×OÏÌ
NÉÙ™œÙ]J	YÙKLJJ‰[Z]É][\ÏQŽŽ˜[
”ÑSPÕËšYË›˜[YKË›X[˜YÙ\—Û˜[YKË›X[˜YÙ\—Û[Øš[KË›[™[™WÜÛ™KËœÛ™KË˜Y™\ÜËË›]]YKË›Û™Ú]YKËœ™YÚ\Ý\™YÜØÚÛÛØÛÝ[Ëœ™\™\Ù[]]™WØÛÝ[ËœÝ]\ËËœ›Ùš[WØÛÛ\]KËš\×ØXÝ]™KÓÕS•
TÕSÕØËœØÚÛÛÚY
HØÚÛÛØÛÝ[”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØË˜ÛÛ\[žWÚYXËšY	Ú\™HÔ“ÕT–HËšYÔ‘Tˆ–HË›˜[YHSRU	[Z]Ñ‘”ÑU	Ù™œÙ]‹	\™ÜÊNÜ™]\›ˆÉÚ][\ÉÏO‰][\Ë	ÜYÙIÏO‰YÙK	Û[Z]	ÏO‰[Z]	ÝÝ[	ÏO‰Ý[	ÜYÙ\ÉÏO›X^
K
[
XÙZ[
	Ý[É[Z]
JWNßJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
N×ÜÜÝ—Ø]]ÜÙYYÜØÚÛÛÊ
NÉOWÜÜÝ—Û›Ü›J	ÑÑUÉÜÙX\˜Ú	×OÏÉÉÊNÉÛÛ\[žOJ[
J	ÑÑUÉØÛÛ\[žWÚY	×OÏÌ
NÉ\ÝšXÝWÜÜÝ—Ù\ÝšXÝÚÙ^J	ÑÑUÉÙ\ÝšXÝ	×OÏÉÉÊNÉYÙO[X^
K
[
J	ÑÑUÉÜYÙI×OÏÌJJNÉ[Z][X^
KZ[ŠL
[
J	ÑÑUÉÛ[Z]	×OÏÍL
JJNÉÏVÉÜËš\×ØXÝ]™OLI×NÉ\™ÜÏV×NÚYŠ	HOOIÉÊ^ÉÖ×OIÊË›˜[YHRÑHÈÔˆË˜ÛÙHRÑHÊIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎßZYŠ	ÛÛ\[žJ^ÉÖ×OIÑVTÕÊÑSPÕH”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈÒT‘HœØÚÛÛÚY\ËšYS‘˜ÛÛ\[žWÚYOÊIÎÉ\™ÜÖ×OIÛÛ\[žNßZYŠ	\ÝšXÝOOIÉÊ^ÉÖ×OWÜÜÝ—Ù\ÝšXÝÜÜ[
	ÜË™YXØ][Û˜[Ù\ÝšXÝ	ÊK‰ÏOÉÎÉ\™ÜÖ×OWÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	\ÝšXÝ
NßIÚ\™OZ[\ÙJ	ÈS‘	Ë	ÊNÉÝ[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈÒT‘H	Ú\™H‹	\™ÜÊVÉÛ‰×OÏÌ
NÉÙ™œÙ]J	YÙKLJJ‰[Z]É][\ÏQŽŽ˜[
”ÑSPÕËšYË˜ÛÙKË›˜[YKË™YXØ][Û˜[Ù\ÝšXÝË™Ù[™\‹Ë˜Y™\ÜËË›]]YKË›Û™Ú]YKË›ØØ][Û—Ü™YÚ\Ý\™YØ]
ÑSPÕØÞ˜ÛÛ\[žWÚY”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÞÒT‘HØÞœØÚÛÛÚY\ËšYÔ‘Tˆ–HØÞš\×Üš[X\žHTÐËØÞ˜ÛÛ\[žWÚYTÐÈSRUJHÛÛ\[žWÚYÔ“ÕTÐÓÓÐU
TÕSÕË›˜[YHÔ‘Tˆ–HË›˜[YHÑTTUÔˆ	Ë	ÊHÛÛ\[žWÛ˜[Y\È”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØËœØÚÛÛÚY\ËšYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšY\ØË˜ÛÛ\[žWÚYÒT‘H	Ú\™HÔ“ÕT–HËšYÔ‘Tˆ–HË›˜[YHSRU	[Z]Ñ‘”ÑU	Ù™œÙ]‹	\™ÜÊNÜ™]\›ˆÉÚ][\ÉÏO‰][\Ë	ÜYÙIÏO‰YÙK	Û[Z]	ÏO‰[Z]	ÝÝ[	ÏO‰Ý[	ÜYÙ\ÉÏO›X^
K
[
XÙZ[
	Ý[É[Z]
JWNßJNÂ™[˜Ý[ÛˆÜÜÝ—ÜÞ[˜×Ý™ZXÛWÙœ›ÛWÚ[œÜXÝ[ÛŠ	Y
^ÂˆÜÜÝ—ÝX›\Ê
NÈ	YJ[
IYÈYŠ	YL
\™]\›ŽÂˆ	QŽŽ›Û™J”ÑSPÕ]WÝÛË]WÛ]\‹]WÝ™YK]WÜ™YÚ[Û—ØÛÙK™ZXÛWÝ\K™ZXÛWØÛÛÜ‹\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[\ÜÙ[™Ù\—Ü™X\—ØÛÝ[š]™\—ÙÙ[™\‹Ù\YšXØ]WÜÝ]\ËÜ™X]YØ]”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈÒT‘HYOÈ‹ÉYJNÂˆYŠIˆš[J
Ýš[™ÊI–ÉÜ]WÝÛÉ×JOOOIÉÈš[J
Ýš[™ÊI–ÉÜ]WÝ™YI×JOOOIÉÈš[J
Ýš[™ÊI–ÉÜ]WÛ]\‰×JOOOIÉÈš[J
Ýš[™ÊI–ÉÜ]WÜ™YÚ[Û—ØÛÙI×JOOOIÉÊH™]\›ŽÂˆŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÝ™ZXÛ\Ê]WÝÛË]WÛ]\‹]WÝ™YK]WÜ™YÚ[Û—ØÛÙK™ZXÛWÝ\K™ZXÛWØÛÛÜ‹\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[\ÜÙ[™Ù\—Ü™X\—ØÛÝ[š]™\—ÙÙ[™\‹Ù\YšXØ]WÜÝ]\Ë\ÝÚ[œÜXÝ[Û—ÚY\ÝÚ[œÜXÝ[Û—Ø]\×ØXÝ]™JBˆSQTÊËËËËËËËËËËËËJBˆÓˆTPÐUHÑVHTUH™ZXÛWÝ\OUSQTÊ™ZXÛWÝ\JK™ZXÛWØÛÛÜUSQTÊ™ZXÛWØÛÛÜŠK\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[USQTÊ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[
K\ÜÙ[™Ù\—Ü™X\—ØÛÝ[USQTÊ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[
Kš]™\—ÙÙ[™\USQTÊš]™\—ÙÙ[™\ŠKÙ\YšXØ]WÜÝ]\ÏUSQTÊÙ\YšXØ]WÜÝ]\ÊK\ÝÚ[œÜXÝ[Û—ÚYUSQTÊ\ÝÚ[œÜXÝ[Û—ÚY
K\ÝÚ[œÜXÝ[Û—Ø]USQTÊ\ÝÚ[œÜXÝ[Û—Ø]
K\×ØXÝ]™OLH‹ˆÉ–ÉÜ]WÝÛÉ×K	–ÉÜ]WÛ]\‰×K	–ÉÜ]WÝ™YI×K	–ÉÜ]WÜ™YÚ[Û—ØÛÙI×K	–ÉÝ™ZXÛWÝ\I×K	–ÉÝ™ZXÛWØÛÛÜ‰×K
[
I–ÉÜ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	×K
[
I–ÉÜ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	×K	–ÉÙš]™\—ÙÙ[™\‰×K	–ÉØÙ\YšXØ]WÜÝ]\É×K	Y	–ÉØÜ™X]YØ]	×WJNÂŸB™[˜Ý[ÛˆÜÜÝ—Ø˜XÚÙš[Ý™ZXÛ\Ê
^ÂˆÜÜÝ—ÝX›\Ê
NÂˆž^Âˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕKšYKœ]WÝÛËKœ]WÛ]\‹Kœ]WÝ™YKKœ]WÜ™YÚ[Û—ØÛÙKK™ZXÛWÝ\KK™ZXÛWØÛÛÜ‹Kœ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[Kœ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[K™š]™\—ÙÙ[™\‹K˜Ù\YšXØ]WÜÝ]\ËK˜Ü™X]YØ]ˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈBˆS“‘Tˆ“ÒSˆ
ÑSPÕ]WÝÛË]WÛ]\‹]WÝ™YK]WÜ™YÚ[Û—ØÛÙKPV
Y
HX^ÚY”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈÔ“ÕT–H]WÝÛË]WÛ]\‹]WÝ™YK]WÜ™YÚ[Û—ØÛÙJHˆÓˆ‹›X^ÚYZKšYˆÒT‘HÓÐSTÐÑJKœ]WÝÛË	ÉÊO‰ÉÈS‘ÓÐSTÐÑJKœ]WÝ™YK	ÉÊO‰ÉÈS‘ÓÐSTÐÑJKœ]WÛ]\‹	ÉÊO‰ÉÈS‘ÓÐSTÐÑJKœ]WÜ™YÚ[Û—ØÛÙK	ÉÊO‰ÉÈŠNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	Š^ÂˆŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÝ™ZXÛ\Ê]WÝÛË]WÛ]\‹]WÝ™YK]WÜ™YÚ[Û—ØÛÙK™ZXÛWÝ\K™ZXÛWØÛÛÜ‹\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[\ÜÙ[™Ù\—Ü™X\—ØÛÝ[š]™\—ÙÙ[™\‹Ù\YšXØ]WÜÝ]\Ë\ÝÚ[œÜXÝ[Û—ÚY\ÝÚ[œÜXÝ[Û—Ø]\×ØXÝ]™JBˆSQTÊËËËËËËËËËËËËJHÓˆTPÐUHÑVHTUH\ÝÚ[œÜXÝ[Û—ÚYRQŠÓÐSTÐÑJ\ÝÚ[œÜXÝ[Û—ÚY
OSQTÊ\ÝÚ[œÜXÝ[Û—ÚY
KSQTÊ\ÝÚ[œÜXÝ[Û—ÚY
K\ÝÚ[œÜXÝ[Û—ÚY
K\ÝÚ[œÜXÝ[Û—Ø]RQŠÓÐSTÐÑJ\ÝÚ[œÜXÝ[Û—ÚY
OSQTÊ\ÝÚ[œÜXÝ[Û—ÚY
KSQTÊ\ÝÚ[œÜXÝ[Û—Ø]
K\ÝÚ[œÜXÝ[Û—Ø]
K\×ØXÝ]™OLH‹ˆÉ–ÉÜ]WÝÛÉ×K	–ÉÜ]WÛ]\‰×K	–ÉÜ]WÝ™YI×K	–ÉÜ]WÜ™YÚ[Û—ØÛÙI×K	–ÉÝ™ZXÛWÝ\I×K	–ÉÝ™ZXÛWØÛÛÜ‰×K
[
I–ÉÜ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	×K
[
I–ÉÜ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	×K	–ÉÙš]™\—ÙÙ[™\‰×K	–ÉØÙ\YšXØ]WÜÝ]\É×K
[
I–ÉÚY	×K	–ÉØÜ™X]YØ]	×WJNÂˆBˆXØ]Ú
›ÝØX›H	J^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙH™ZXÛH˜XÚÙš[ˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNßBŸB‚œ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÝ™ZXÛ\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊNÈÜÜÝ—Ø˜XÚÙš[Ý™ZXÛ\Ê
NÈÜÜÝ—ÜÙ\[™ÜØÚ[XJ
NÂˆ	OWÜÜÝ—Û›Ü›J	ÑÑUÉÜÙX\˜Ú	×OÏÉÉÊNÈ	YÙO[X^
K
[
J	ÑÑUÉÜYÙI×OÏÌJJNÈ	[Z][X^
KZ[ŠŒ
[
J	ÑÑUÉÛ[Z]	×OÏÍL
JJNÂˆ	Ú\™OVÉÝ‹š\×ØXÝ]™OLI×NÉ\™ÜÏV×NÂˆYŠ	HOOIÉÊ^Âˆ	]T]Y\žO\™Y×Ü™\XÙJ	ËÖ××WJËÝIË	ÉËÜÜÝ—Ù[Š	JJNÂˆ	Ú\™V×OHŠÓÓÐU
‹œ]WÝÛË‹œ]WÛ]\‹‹œ]WÝ™YK‹œ]WÜ™YÚ[Û—ØÛÙJHRÑHÈÔˆ‹™ZXÛWÝ\HRÑHÈÔˆ‹™ZXÛWØÛÛÜˆRÑHÈÔˆ™š\œÝÛ˜[YHRÑHÈÔˆ›\ÝÛ˜[YHRÑHÈÔˆ‹œÙ\[™Ùš]™\—Û˜][Û˜[ØÛÙHRÑHÊHŽÂˆ	\™ÜÖ×OIÉIË‰]T]Y\žK‰ÉIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎÂˆBˆ›Ü™XXÚ
ÉÜ]WÝÛÉË	Ü]WÛ]\‰Ë	Ü]WÝ™YIË	Ü]WÜ™YÚ[Û—ØÛÙI×H\È	ÙYÛY[
^Âˆ	˜[YOWÜÜÝ—Û›Ü›JÜÜÝ—Ù[Š	ÑÑUÉÙYÛY[OÏÉÉÊJNÂˆYŠ	ÙYÛY[OOIÜ]WÛ]\‰ÊI˜[YO\™Y×Ü™\XÙJ	Ë×ÉË	ÉË	˜[YJNÂˆYŠ	˜[YHOOIÉÊ^ÉÚ\™V×OH‹‰ÙYÛY[RÑHÈŽÉ\™ÜÖ×OIÉIË‰˜[YK‰ÉIÎßBˆBˆ›Ü™XXÚ
ÉÝ™ZXÛWÝ\IË	Ý™ZXÛWØÛÛÜ‰Ë	Ùš]™\—ÙÙ[™\‰Ë	ØÙ\YšXØ]WÜÝ]\É×H\È	šY[
^Âˆ	˜[YOWÜÜÝ—Û›Ü›J	ÑÑUÉšY[OÏÉÉÊNÂˆYŠ	˜[YHOOIÉÊ^ÉÚ\™V×OH‹‰šY[OÈŽÉ\™ÜÖ×OI˜[YNßBˆBˆ	ÏZ[\ÙJ	ÈS‘	Ë	Ú\™JNÉ›Ú[IÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜÙ\[™Ùš]™\œÈÓˆ›˜][Û˜[ØÛÙO]‹œÙ\[™Ùš]™\—Û˜][Û˜[ØÛÙH	ÎÂˆ	ÛÜÛÛ[[œÏVÂˆ	Ü]IÏO‰ÐÓÓÐU
‹œ]WÝÛË‹œ]WÛ]\‹‹œ]WÝ™YK‹œ]WÜ™YÚ[Û—ØÛÙJIËˆ	Ý\IÏO‰Ý‹™ZXÛWÝ\IË	ØÛÛÜ‰ÏO‰Ý‹™ZXÛWØÛÛÜ‰Ëˆ	Ü\ÜÙ[™Ù\œÉÏO‰ÊÓÐSTÐÑJ‹œ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[
JÐÓÐSTÐÑJ‹œ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[
JIËˆ	Ùš]™\‰ÏOˆ•’SJÓÓÐU
ÓÐSTÐÑJ™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ›\ÝÛ˜[YK	ÉÊJJH‹ˆ	ØÙ\YšXØ]IÏO‰Ý‹˜Ù\YšXØ]WÜÝ]\ÉË	Ú[œÜXÝ[Û—ØÛÝ[	ÏO‰Ú[œÜXÝ[Û—ØÛÝ[	Ëˆ	Û\ÝÚ[œÜXÝ[Û‰ÏO‰ÐÓÐSTÐÑJ‹›\ÝÚ[œÜXÝ[Û—Ø]‹˜Ü™X]YØ]
IÂˆNÂˆ	ÛÜžOJÝš[™ÊJ	ÑÑUÉÜÛÜØžI×OÏÉÛ\ÝÚ[œÜXÝ[Û‰ÊNÂˆ	ÛÜ^IÛÜÛÛ[[œÖÉÛÜžWOÏÉÛÜÛÛ[[œÖÉÛ\ÝÚ[œÜXÝ[Û‰×NÂˆ	ÛÜ\\ÝÛÝÙ\Š
Ýš[™ÊJ	ÑÑUÉÜÛÜÙ\‰×OÏÉÙ\ØÉÊJOOOIØ\ØÉÏÉÐTÐÉÎ‰ÑTÐÉÎÂˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\Èˆ	›Ú[ˆÒT‘H	È‹	\™ÜÊVÉÛ‰×OÏÌ
NÉÙ™J	YÙKLJJ‰[Z]Âˆ	][\ÏQŽŽ˜[
”ÑSPÕ‹Š‹’SJÓÓÐU
ÓÐSTÐÑJ™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJ›\ÝÛ˜[YK	ÉÊJJHÙ\[™Ùš]™\—Û˜[YK›[Øš[HÙ\[™Ùš]™\—Û[Øš[KœÙ\[™ÜÝ]\ÈÙ\[™Ùš]™\—ÜÝ]\Ë
ÑSPÕÓÕS•

ŠH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘HKœ]WÝÛÏ]‹œ]WÝÛÈS‘Kœ]WÛ]\]‹œ]WÛ]\ˆS‘Kœ]WÝ™YO]‹œ]WÝ™YHS‘Kœ]WÜ™YÚ[Û—ØÛÙO]‹œ]WÜ™YÚ[Û—ØÛÙJH[œÜXÝ[Û—ØÛÝ[ˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\Èˆ	›Ú[ˆÒT‘H	ÈÔ‘Tˆ–H	ÛÜ^ˆ	ÛÜ\‹‹šYTÐÈSRU	[Z]Ñ‘”ÑU	Ù™ˆ‹	\™ÜÊNÂˆ›Ü™XXÚ
	][\È\È	‰Š^É–ÉÜ]I×OI–ÉÜ]WÝÛÉ×K‰È	Ë‰–ÉÜ]WÛ]\‰×K‰È	Ë‰–ÉÜ]WÝ™YI×K‰ÈH6)öã6,v)öaˆ	Ë‰–ÉÜ]WÜ™YÚ[Û—ØÛÙI×Nß][œÙ]
	ŠNÂˆ™]\›ˆÉÚ][\ÉÏO‰][\Ë	ÜYÙIÏO‰YÙK	Û[Z]	ÏO‰[Z]	ÝÝ[	ÏO‰Ý[	ÜYÙ\ÉÏO›X^
K
[
XÙZ[
	Ý[É[Z]
JWNÂŸJNÂœ›Ý]J	ÔU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÝ™ZXÛ\ËÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÙY]	ÊN×ÜÜÝ—ÝX›\Ê
NÉYJ[
IÉÚY	×NÉQŽŽ›Û™J”ÑSPÕ
ˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\ÈÒT‘HYOÈ‹ÉYJNÚYŠIŠRŽ™\œ›ÜŠ	ö+¶b6+ö,vb6ã6)ö`v*ˆ6a¶-6+Ë‰Ë
NÂˆ	\OWÜÜÝ—Û›Ü›J	–ÉÝ™ZXÛWÝ\I×OÏÉÉÊNÉÛÛÜWÜÜÝ—Û›Ü›J	–ÉÝ™ZXÛWØÛÛÜ‰×OÏÉÉÊNÂˆYŠ	\HOOIÉÉ‰ˆWÜÜÝ—Ý˜[YÛÜ[ÛŠ	ÜØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\ÉË	\JI‰‰\HOOIö,ö)öã6,IÊRŽ™\œ›ÜŠ	öa¶b6.H6+¶b6+ö,vb6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆYŠ	ÛÛÜˆOOIÉÉ‰ˆWÜÜÝ—Ý˜[YÛÜ[ÛŠ	ÜØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÉË	ÛÛÜŠI‰‰ÛÛÜˆOOIö,ö)öã6,IÊRŽ™\œ›ÜŠ	ö,va¶«È6+¶b6+ö,vb6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆ	ÏZ[—Ø\œ˜^J	–ÉÙš]™\—ÙÙ[™\‰×OÏÉÉËÉö+¶)öa¶aIË	ö(¶`¶)ÉË	öa¶)öav-6+¶-I×KYJOÉ–ÉÙš]™\—ÙÙ[™\‰×N‰öa¶)öav-6+¶-IÎÂˆ	Ù\Z[—Ø\œ˜^J	–ÉØÙ\YšXØ]WÜÝ]\É×OÏÉÉËÉöav.v*¶*6,IË	öa¶)öav.v*¶*6,IË	ö)ö,v)ö)¶aÈ6a¶-6+É×KYJOÉ–ÉØÙ\YšXØ]WÜÝ]\É×N‰ö)ö,v)ö)¶aÈ6a¶-6+ÉÎÂˆ	œ›Û[X^

[
J	–ÉÜ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	×OÏÌ
JNÉ™X\[X^

[
J	–ÉÜ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	×OÏÌ
JNÂˆŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\ÈÑU™ZXÛWÝ\OOË™ZXÛWØÛÛÜOË\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[OË\ÜÙ[™Ù\—Ü™X\—ØÛÝ[OËš]™\—ÙÙ[™\OËÙ\YšXØ]WÜÝ]\ÏOË\×ØXÝ]™OLHÒT‘HYOÈ‹É\OÎ›[	ÛÛÜÎ›[	œ›Û	™X\‹	Ë	Ù\	YJNÂˆ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏO‰YNÂŸJNÂœ›Ý]J	ÑSUIË	ËØ\KÜØÚÛÛ\Ù\šXÙKÝ™ZXÛ\ËÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	Ù[]IÊN×ÜÜÝ—ÝX›\Ê
NÉYJ[
IÉÚY	×NÚYŠQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\ÈÒT‘HYOÈ‹ÉYJJRŽ™\œ›ÜŠ	ö+¶b6+ö,vb6ã6)ö`v*ˆ6a¶-6+Ë‰Ë
NÑŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\ÈÑU\×ØXÝ]™OLÒT‘HYOÈ‹ÉYJNÜ™]\›ˆÉÛÚÉÏOYWNÂŸJNÂ‹ËÈ[˜]]Üš\ÙYØÚÛÛ˜[œÜÜ\È™XÛÜ™Y[™\[™[HÙˆÙ\[™›Ùš[\Â‹ËÈ[™[œÜXÝ[Ûˆ\ÝÜžKˆ™KZ[\ÜÈ[™™\X]Yš\Ú]ÈØ[››ÝÛX\ˆ[\Ë‚™[˜Ý[ÛˆÜÜÝ—Ý[˜]]Üš^™YÜØÚ[XJ
^ÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈØÚÛÛÜÙ\šXÙWÝ[˜]]Üš^™YÝ™ZXÛ\È
ˆY’QÒS•S”ÒQÓ‘QUU×ÒSÔ‘SQS•’SPT–HÑVKˆ]WÝÛÈTÒTŠŠH“Õ•S]WÛ]\ˆTÒTŠLŠH“Õ•Sˆ]WÝ™YHTÒTŠÊH“Õ•S]WÜ™YÚ[Û—ØÛÙHTÒTŠŠH“Õ•Sˆ™ZXÛWÝ\HTÒTŠL
H“Õ•S™ZXÛWØÛÛÜˆTÒTŠ
H“Õ•Sˆ™\Ü[™×ØÛÛ\[žWÚYS•“Õ•S™YÚ\Ý\™YØžWÝ\Ù\—ÚYS•“Õ•Sˆ\×ØXÝ]™HS–RS•
JH“Õ•SQUSKˆÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆ\]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTÓˆTUHÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\WÜÜÝ—Ý[˜]]Üš^™YÜ]J]WÝÛË]WÛ]\‹]WÝ™YK]WÜ™YÚ[Û—ØÛÙJKˆÑVHYÜÜÝ—Ý[˜]]Üš^™YØXÝ]™J\×ØXÝ]™JKˆÑVHYÜÜÝ—Ý[˜]]Üš^™YØÛÛ\[žJ™\Ü[™×ØÛÛ\[žWÚY
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂŸB™[˜Ý[ÛˆÜÜÝ—Ý[˜]]Üš^™YÜ]J	ÛË	]\‹	™YK	™YÚ[ÛŠ^Âˆž^Ü™]\›ˆŽŽ›Û™J”ÑSPÕ‹šY‹™ZXÛWÝ\K‹™ZXÛWØÛÛÜ‹‹˜Ü™X]YØ]‹\]YØ]Ë›˜[YH™\Ü[™×ØÛÛ\[žWÛ˜[YBˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ[˜]]Üš^™YÝ™ZXÛ\È‚ˆ“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšY]‹œ™\Ü[™×ØÛÛ\[žWÚYˆÒT‘H‹œ]WÝÛÏOÈS‘‹œ]WÛ]\OÈS‘‹œ]WÝ™YOOÈS‘‹œ]WÜ™YÚ[Û—ØÛÙOOÈS‘‹š\×ØXÝ]™OLHSRUH‹ˆÉÛË	]\‹	™YK	™YÚ[Û—JNßBˆØ]Ú
Ñ^Ù\[Ûˆ	J^ÂˆËÈ\š[™È›Û[™È\Þ[Y[H™]ÈX›HX^H›Ý^\ÝY]‚ˆYŠ[—Ø\œ˜^J
Ýš[™ÊIKO™Ù]ÛÙJ
KÉÍ”Ì‰×KYJJ\™]\›ˆ[Âˆ›ÝÈ	NÂˆBŸBœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÝ[˜]]Üš^™Y]™ZXÛ\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—Ý[˜]]Üš^™YÜØÚ[XJ
NÂˆ	YÙO[X^
K
[
J	ÑÑUÉÜYÙI×OÏÌJJNÂˆ	YÙTÚ^™O[X^
KZ[ŠL
[
J	ÑÑUÉÜYÙWÜÚ^™I×OÏÌJJJNÂˆ	ÙX\˜Ú\™Y×Ü™\XÙJ	ËÖ××WJËÝIË	ÉËÜÜÝ—Ù[ŠÜÜÝ—Û›Ü›J	ÑÑUÉÜÙX\˜Ú	×OÏÉÉÊJJNÂˆ	Ú\™OIÝ‹š\×ØXÝ]™OLIÎÉ\™ÜÏV×NÂˆYŠ	ÙX\˜ÚOOIÉÊ^ÉÚ\™KIÈS‘ÓÓÐU
‹œ]WÝÛË‹œ]WÛ]\‹‹œ]WÝ™YK‹œ]WÜ™YÚ[Û—ØÛÙJHRÑHÉÎÉ\™ÜÖ×OIÉIË‰ÙX\˜Ú‰ÉIÎßBˆ›Ü™XXÚ
ÉÜ]WÝÛÉË	Ü]WÛ]\‰Ë	Ü]WÝ™YIË	Ü]WÜ™YÚ[Û—ØÛÙI×H\È	ÙYÛY[
^Âˆ	˜[YOWÜÜÝ—Û›Ü›JÜÜÝ—Ù[Š	ÑÑUÉÙYÛY[OÏÉÉÊJNÂˆYŠ	ÙYÛY[OOIÜ]WÛ]\‰ÊI˜[YO\™Y×Ü™\XÙJ	Ë×ÉË	ÉË	˜[YJNÂˆYŠ	˜[YHOOIÉÊ^ÉÚ\™KHˆS‘‹‰ÙYÛY[RÑHÈŽÉ\™ÜÖ×OIÉIË‰˜[YK‰ÉIÎßBˆBˆ	ÛÜÛÛ[[œÏVÉÝ\]Y	ÏO‰Ý‹\]YØ]	Ë	Ü]IÏO‰ÐÓÓÐU
‹œ]WÝÛË‹œ]WÛ]\‹‹œ]WÝ™YK‹œ]WÜ™YÚ[Û—ØÛÙJIË	Ý\IÏO‰Ý‹™ZXÛWÝ\IË	ØÛÛÜ‰ÏO‰Ý‹™ZXÛWØÛÛÜ‰Ë	ØÛÛ\[žIÏO‰ØË›˜[YI×NÂˆ	ÛÜžOJÝš[™ÊJ	ÑÑUÉÜÛÜØžI×OÏÉÝ\]Y	ÊNÂˆ	ÛÜ^IÛÜÛÛ[[œÖÉÛÜžWOÏÉÛÜÛÛ[[œÖÉÝ\]Y	×NÂˆ	ÛÜ\\ÝÛÝÙ\Š
Ýš[™ÊJ	ÑÑUÉÜÛÜÙ\‰×OÏÉÙ\ØÉÊJOOOIØ\ØÉÏÉÐTÐÉÎ‰ÑTÐÉÎÂˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHÝ[”“ÓHØÚÛÛÜÙ\šXÙWÝ[˜]]Üš^™YÝ™ZXÛ\ÈˆÒT‘H	Ú\™H‹	\™ÜÊVÉÝÝ[	×OÏÌ
NÂˆ	YÙ\Ï[X^
K
[
XÙZ[
	Ý[ÉYÙTÚ^™JJNÂˆ	YÙO[Z[Š	YÙK	YÙ\ÊNÂˆ	Ù™œÙ]J	YÙKLJJ‰YÙTÚ^™NÂˆ™]\›ˆÉÚ][\ÉÏO‘ŽŽ˜[
”ÑSPÕ‹šY‹œ]WÝÛË‹œ]WÛ]\‹‹œ]WÝ™YK‹œ]WÜ™YÚ[Û—ØÛÙK‹™ZXÛWÝ\K‹™ZXÛWØÛÛÜ‹‹˜Ü™X]YØ]‹\]YØ]ˆË›˜[YH™\Ü[™×ØÛÛ\[žWÛ˜[YH”“ÓHØÚÛÛÜÙ\šXÙWÝ[˜]]Üš^™YÝ™ZXÛ\È‚ˆ“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšY]‹œ™\Ü[™×ØÛÛ\[žWÚYÒT‘H	Ú\™HÔ‘Tˆ–H	ÛÜ^ˆ	ÛÜ\‹‹šYTÐÈSRU	YÙTÚ^™HÑ‘”ÑU	Ù™œÙ]‹	\™ÜÊKˆ	ÜYÙIÏO‰YÙK	ÜYÙWÜÚ^™IÏO‰YÙTÚ^™K	ÜYÙ\ÉÏO‰YÙ\Ë	ÝÝ[	ÏO‰Ý[NÂŸJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÝ[˜]]Üš^™Y]™ZXÛ\ÉË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÙY]	ÊN×ÜÜÝ—Ý[˜]]Üš^™YÜØÚ[XJ
NÂˆÉ™YK	]\‹	ÛË	™YÚ[Û—OWÜÜÝ—Ü]J	ŠNÂˆYŠI™Y_I]\ŸIÛßI™YÚ[ÛŠRŽ™\œ›ÜŠ	ö-6av)ö,vaÈ6o¶a6)öªH6*6)öã6+È6*6aø #6-vb6,v*ˆ6ªv)öava6b6)ö,v+È6-6b6+Ë‰ËŒŠNÂˆ	\OWÜÜÝ—Û›Ü›J	–ÉÝ™ZXÛWÝ\I×OÏÉÉÊNÉÛÛÜWÜÜÝ—Û›Ü›J	–ÉÝ™ZXÛWØÛÛÜ‰×OÏÉÉÊNÂˆ	ÛÛ\[žOJ[
J	–ÉÜ™\Ü[™×ØÛÛ\[žWÚY	×OÏÌ
NÂˆYŠI\_IÛÛÜŸX—ÜÝ›[Š	\JOŒLX—ÜÝ›[Š	ÛÛÜŠOŽ
RŽ™\œ›ÜŠ	öa¶b6.H6b6,va¶«È6+¶b6+ö,vb6)öa6,¶)öavã6)ö,ö*‹‰ËŒŠNÂˆYŠQŽŽ›Û™J	ÔÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘HYOÈS‘\×ØXÝ]™OLIËÉÛÛ\[žWJJRŽ™\œ›ÜŠ	ö-6,vªv*ˆ6)ö.va6)öax #6ªva¶a¶+öaÈ6av.v*¶*6,H6a¶ã6,ö*‹‰ËŒŠNÂˆŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÝ[˜]]Üš^™YÝ™ZXÛ\Âˆ
]WÝÛË]WÛ]\‹]WÝ™YK]WÜ™YÚ[Û—ØÛÙK™ZXÛWÝ\K™ZXÛWØÛÛÜ‹™\Ü[™×ØÛÛ\[žWÚY™YÚ\Ý\™YØžWÝ\Ù\—ÚY\×ØXÝ]™JBˆSQTÊËËËËËËËËJHÓˆTPÐUHÑVHTUH™ZXÛWÝ\OUSQTÊ™ZXÛWÝ\JK™ZXÛWØÛÛÜUSQTÊ™ZXÛWØÛÛÜŠKˆ™\Ü[™×ØÛÛ\[žWÚYUSQTÊ™\Ü[™×ØÛÛ\[žWÚY
K™YÚ\Ý\™YØžWÝ\Ù\—ÚYUSQTÊ™YÚ\Ý\™YØžWÝ\Ù\—ÚY
K\×ØXÝ]™OLH‹ˆÉÛË	]\‹	™YK	™YÚ[Û‹	\K	ÛÛÜ‹	ÛÛ\[žK
[
IVÉÚY	×WJNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸJNÂœ›Ý]J	ÑSUIË	ËØ\KÜØÚÛÛ\Ù\šXÙKÝ[˜]]Üš^™Y]™ZXÛ\ËÞÚYIË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÙY]	ÊN×ÜÜÝ—Ý[˜]]Üš^™YÜØÚ[XJ
NÂˆŽŽœ[Š	ÕTUHØÚÛÛÜÙ\šXÙWÝ[˜]]Üš^™YÝ™ZXÛ\ÈÑU\×ØXÝ]™OLÒT‘HYOÉËÊ[
IÉÚY	×WJNÂˆ™]\›ˆÉÛÚÉÏOYWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÝ™ZXÛK[ÛÚÝ\	Ë[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊNÈÜÜÝ—Ø˜XÚÙš[Ý™ZXÛ\Ê
NÈÜÜÝ—ÜÙ\[™ÜØÚ[XJ
NÂˆ	]UÛÏ\™Y×Ü™\XÙJ	Ë×ÉË	ÉËÜÜÝ—Ù[Š	ÑÑUÉÜ]WÝÛÉ×OÏÉÉÊJNÉ]U™YO\™Y×Ü™\XÙJ	Ë×ÉË	ÉËÜÜÝ—Ù[Š	ÑÑUÉÜ]WÝ™YI×OÏÉÉÊJNÉ™YÚ[Û\™Y×Ü™\XÙJ	Ë×ÉË	ÉËÜÜÝ—Ù[Š	ÑÑUÉÜ]WÜ™YÚ[Û—ØÛÙI×OÏÉÉÊJNÉ]\WÜÜÝ—Û›Ü›J	ÑÑUÉÜ]WÛ]\‰×OÏÉÉÊNÂˆYŠÝ›[Š	]UÛÊHOOLŸÝ›[Š	]U™YJHOOLßÝ›[Š	™YÚ[ÛŠHOOLŸ	]\OOIÉÊRŽ™\œ›ÜŠ	ö*6,v)öã6)ö,ö*¶.va6)öav#6o¶a6)öªH6,v)È6ªv)öava6b6)ö,v+È6ªva¶ã6+Ë‰ËŒŠNÂˆ	[˜]]Üš^™YWÜÜÝ—Ý[˜]]Üš^™YÜ]J	]UÛË	]\‹	]U™YK	™YÚ[ÛŠNÂˆ	›ÝÏQŽŽ›Û™J”ÑSPÕ‹Šˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛ\ÈˆÒT‘H‹œ]WÝÛÏOÈS‘‹œ]WÝ™YOOÈS‘‹œ]WÛ]\OÈS‘‹œ]WÜ™YÚ[Û—ØÛÙOOÈS‘‹š\×ØXÝ]™OLHSRUH‹É]UÛË	]U™YK	]\‹	™YÚ[Û—JNÂˆ	\ÝÜžOQŽŽ˜[
”ÑSPÕKšYKœØÚÛÛÚYK˜ÛÛ\[žWÚYKš[Û][Û—Ù]KKš[Û][Û—Ý[YKK™ZXÛWÝ\KK™ZXÛWØÛÛÜ‹K˜Ù\YšXØ]WÜÝ]\ËË›˜[YHØÚÛÛÛ˜[YKË›˜[YHÛÛ\[žWÛ˜[YH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈÓˆËšYZKœØÚÛÛÚYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšYZK˜ÛÛ\[žWÚYÒT‘HKœ]WÝÛÏOÈS‘Kœ]WÝ™YOOÈS‘Kœ]WÛ]\OÈS‘Kœ]WÜ™YÚ[Û—ØÛÙOOÈÔ‘Tˆ–HKšYTÐÈSRUŒ‹É]UÛË	]U™YK	]\‹	™YÚ[Û—JNÂˆ›Ü™XXÚ
	\ÝÜžH\È	‰
^ÉÉÝš[Û][ÛœÉ×OX\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ‹]H”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ“ÒSˆØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈˆÓˆ‹šY^š[Û][Û—Ý\WÚYÒT‘Hš[œÜXÝ[Û—ÚYOÈ‹Ê[
IÉÚY	×WJK	Ý]IÊNß][œÙ]
	
NÂˆ	š]™\[[ÂˆYŠ	›ÝÉ‰ˆY[\J	›ÝÖÉÜÙ\[™Ùš]™\—Û˜][Û˜[ØÛÙI×JJ^Âˆ	š]™\QŽŽ›Û™J	ÔÑSPÕ˜][Û˜[ØÛÙKš\œÝÛ˜[YK\ÝÛ˜[YKÙ[™\‹[Øš[Kš[‹ÛÛ\[žWÛ˜[YKÙ\[™ÜÝ]\È”“ÓHØÚÛÛÜÙ\šXÙWÜÙ\[™Ùš]™\œÈÒT‘H˜][Û˜[ØÛÙOOÈSRUIËÉ›ÝÖÉÜÙ\[™Ùš]™\—Û˜][Û˜[ØÛÙI×WJNÂˆBˆ	™ZXÛOI›ÝÏÖÉÚY	ÏOŠ[
I›ÝÖÉÚY	×K	Ü]WÝÛÉÏO‰›ÝÖÉÜ]WÝÛÉ×K	Ü]WÛ]\‰ÏO‰›ÝÖÉÜ]WÛ]\‰×K	Ü]WÝ™YIÏO‰›ÝÖÉÜ]WÝ™YI×K	Ü]WÜ™YÚ[Û—ØÛÙIÏO‰›ÝÖÉÜ]WÜ™YÚ[Û—ØÛÙI×K	Ý™ZXÛWÝ\IÏO‰›ÝÖÉÝ™ZXÛWÝ\I×K	Ý™ZXÛWØÛÛÜ‰ÏO‰›ÝÖÉÝ™ZXÛWØÛÛÜ‰×K	Ü\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	ÏO‰›ÝÖÉÜ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	×K	Ü\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	ÏO‰›ÝÖÉÜ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	×K	Ùš]™\—ÙÙ[™\‰ÏO‰›ÝÖÉÙš]™\—ÙÙ[™\‰×K	ØÙ\YšXØ]WÜÝ]\ÉÏO‰›ÝÖÉØÙ\YšXØ]WÜÝ]\É×K	ÜÙ\[™Ýš[‰ÏO‰›ÝÖÉÜÙ\[™Ýš[‰×K	ÜÙ\[™ÜÞ\Ý[IÏO‰›ÝÖÉÜÙ\[™ÜÞ\Ý[I×K	ÜÙ\[™Ý\	ÏO‰›ÝÖÉÜÙ\[™Ý\	×K	ÜÙ\[™ÛXZÙWÞYX\‰ÏO‰›ÝÖÉÜÙ\[™ÛXZÙWÞYX\‰×K	ÜÙ\[™ØØ\XÚ]IÏO‰›ÝÖÉÜÙ\[™ØØ\XÚ]I×K	ÜÙ\[™ÙY[Ý\IÏO‰›ÝÖÉÜÙ\[™ÙY[Ý\I×K	ÜÙ\[™Ù[™Ú[™WÛ[X™\‰ÏO‰›ÝÖÉÜÙ\[™Ù[™Ú[™WÛ[X™\‰×K	ÜÙ\[™ØÚ\ÜÚ\×Û[X™\‰ÏO‰›ÝÖÉÜÙ\[™ØÚ\ÜÚ\×Û[X™\‰×K	ÜÙ\[™Ú[œÝ\˜[˜ÙWÛ[X™\‰ÏO‰›ÝÖÉÜÙ\[™Ú[œÝ\˜[˜ÙWÛ[X™\‰×K	ÜÙ\[™Ùš]™\—Û˜][Û˜[ØÛÙIÏO‰›ÝÖÉÜÙ\[™Ùš]™\—Û˜][Û˜[ØÛÙI×K	ÜÙ\[™ØÛÛ\[žWÛ˜][Û˜[ÚY	ÏO‰›ÝÖÉÜÙ\[™ØÛÛ\[žWÛ˜][Û˜[ÚY	×WN›[Âˆ™]\›ˆÉÙ›Ý[™	ÏOŠ›ÛÛ
I›ÝË	Ý™ZXÛIÏO‰™ZXÛK	Ùš]™\‰ÏO‰š]™\‹	ÜÙ\[™Ü™YÚ\Ý\™Y	ÏOŠ›ÛÛ
J	›ÝÉ‰Š	›ÝÖÉÜÙ\[™Ýš[‰×_	›ÝÖÉÜÙ\[™Ùš]™\—Û˜][Û˜[ØÛÙI×_	›ÝÖÉÜÙ\[™Ý\	×JJK	Û\Ý	ÏO‰\ÝÜžVÌOÏÛ[	Ú\ÝÜžIÏO‰\ÝÜžK	Ý[˜]]Üš^™Y	ÏO‰[˜]]Üš^™YNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXÝ[ÛœÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
NÉÏVÉÌOLI×NÉ\™ÜÏV×NÉOWÜÜÝ—Û›Ü›J	ÑÑUÉÜÙX\˜Ú	×OÏÉÉÊNÚYŠ	HOOIÉÊ^ÉÖ×OIÊË›˜[YHRÑHÈÔˆË›˜[YHRÑHÈÔˆK›ØØ][Û—Ý^RÑHÈÔˆÓÓÐU
Kœ]WÝ™YKKœ]WÛ]\‹Kœ]WÝÛÊHRÑHÊIÎÉ\™ÜÏX\œ˜^WÛY\™ÙJ	\™ÜËÉÉIË‰K‰ÉIË	ÉIË‰K‰ÉIË	ÉIË‰K‰ÉIË	ÉIË‰K‰ÉI×JNßZYŠY[\J	ÑÑUÉØÛÛ\[žWÚY	×JJ^ÉÖ×OIÚK˜ÛÛ\[žWÚYOÉÎÉ\™ÜÖ×OJ[
IÑÑUÉØÛÛ\[žWÚY	×NßZYŠY[\J	ÑÑUÉÙ\ÝšXÝ	×JJ^ÉÖ×OWÜÜÝ—Ù\ÝšXÝÜÜ[
	ÚK™YXØ][Û˜[Ù\ÝšXÝ	ÊK‰ÏOÉÎÉ\™ÜÖ×OWÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	ÑÑUÉÙ\ÝšXÝ	×JNßZYŠY[\J	ÑÑUÉÛZ[™I×JJ^ÉÖ×OIÚKš[œÜXÝÜ—Ý\Ù\—ÚYOÉÎÉ\™ÜÖ×OJ[
IVÉÚY	×NßIÚ\™OZ[\ÙJ	ÈS‘	Ë	ÊNÉ›ÝÜÏQŽŽ˜[
”ÑSPÕKŠ‹Ë›˜[YHØÚÛÛÛ˜[YKË›˜[YHÛÛ\[žWÛ˜[YK’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH[œÜXÝÜ—Û˜[YH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈÓˆËšYZKœØÚÛÛÚYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšYZK˜ÛÛ\[žWÚYQ•“ÒSˆ\Ù\œÈHÓˆKšYZKš[œÜXÝÜ—Ý\Ù\—ÚYÒT‘H	Ú\™HÔ‘Tˆ–HKšYTÐÈSRUL‹	\™ÜÊNÙ›Ü™XXÚ
	›ÝÜÈ\È	‰Š^É–ÉÜ]I×O]š[J
	–ÉÜ]WÝ™YI×OÏÉÉÊK‰È	ËŠ	–ÉÜ]WÛ]\‰×OÏÉÉÊK‰È	ËŠ	–ÉÜ]WÝÛÉ×OÏÉÉÊK‰È6)öã6,v)öaˆ	ËŠ	–ÉÜ]WÜ™YÚ[Û—ØÛÙI×OÏÉÉÊJNÉ–ÉÝš[Û][ÛœÉ×OX\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ‹]H”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ“ÒSˆØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈˆÓˆ‹šY^š[Û][Û—Ý\WÚYÒT‘Hš[œÜXÝ[Û—ÚYOÈ‹Ê[
I–ÉÚY	×WJK	Ý]IÊNß][œÙ]
	ŠNÜ™]\›ˆÉÚ][\ÉÏO‰›ÝÜ×NßJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXÝ[ÛœÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ØÜ™X]IÊN×ÜÜÝ—ÝX›\Ê
N×ÜÜÝ—Ü™\]Z\™WÚ[œÜXÝ[Û—ØÛÜ™J	ŠNÉÛY[]ZYWÜÜÝ—Û›Ü›J	–ÉØÛY[Ý]ZY	×OÏÉÉÊNÚYŠ	ÛY[]ZYOOIÉÊ^È	^\Ý[™ÏQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈÒT‘H[œÜXÝÜ—Ý\Ù\—ÚYOÈS‘ÛY[Ý]ZYOÈ‹Ê[
IVÉÚY	×K	ÛY[]ZYJNÚYŠ	^\Ý[™Ê\™]\›ˆÉÛÚÉÏOYK	ÚY	ÏOŠ[
I^\Ý[™ÖÉÚY	×K	Ù\XØ]IÏOYWNÈVÉK		Ë	—OWÜÜÝ—Ü]J	ŠNÉØÚÛÛYJ[
J	–ÉÜØÚÛÛÚY	×OÏÌ
NÉÛÛ\[žRYJ[
J	–ÉØÛÛ\[žWÚY	×OÏÌ
NÚYŠ	ØÚÛÛY	‰ˆIÛÛ\[žRY
^ÉX\QŽŽ›Û™J”ÑSPÕÛÛ\[žWÚY”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈÒT‘HØÚÛÛÚYOÈSRUH‹ÉØÚÛÛYJNÚYŠ	X\
IÛÛ\[žRYJ[
IX\ÉØÛÛ\[žWÚY	×NßIš[ÛI–ÉÝš[Û][Û—ÚYÉ×OÏÖ×NÚYŠ\×ÜÝš[™Ê	š[Û
JIš[ÛZœÛÛ—ÙXÛÙJ	š[ÛYJOÎ–×NÉš[ÛX\œ˜^WÝ˜[Y\Ê\œ˜^WÝ[š\]YJ\œ˜^WÛX\
	Ú[˜[	Ë
\œ˜^JIš[Û
JJNÚYŠIØÚÛÛY
IØÚÛÛY[[ÚYŠIÛÛ\[žRY
IÛÛ\[žRY[[É\ÝšXÝWÜÜÝ—Ù\ÝšXÝÚÙ^J	–ÉÙYXØ][Û˜[Ù\ÝšXÝ	×OÏÉÉÊNÚYŠ	\ÝšXÝOOIÉßWÜÜÝ—Ý˜[YÙ\ÝšXÝ
	\ÝšXÝ
JRŽ™\œ›ÜŠ	öa¶)ö+vã6aÈ6(¶avb6,¶-6ã6)öa¶*¶+¶)ö*8 #6-6+öaÈ6av.v*¶*6,H6ã6)È6`v.v)öa6a¶ã6,ö*‹‰ËŒŠNÉ™ZXÛU\OWÜÜÝ—Û›Ü›J	–ÉÝ™ZXÛWÝ\WØÝ\ÝÛI×OÏÉÉÊOÎ—ÜÜÝ—Û›Ü›J	–ÉÝ™ZXÛWÝ\I×OÏÉÉÊNÉ™ZXÛU\PÝ\ÝÛOHY[\J	–ÉÝ™ZXÛWÝ\WØÝ\ÝÛI×JNÚYŠ	™ZXÛU\PÝ\ÝÛJ^ÚYŠ	™ZXÛU\OOOIÉÊRŽ™\œ›ÜŠ	öa¶b6.H6+¶b6+ö,vb6,ö)öã6,H6*6)öã6+È6b6)ö,v+È6-6b6+Ë‰ËŒŠNÚYŠX—ÜÝ›[Š	™ZXÛU\JOŒL
RŽ™\œ›ÜŠ	öa¶b6.H6+¶b6+ö,vb6b6)ö,v+ö-6+öaÈ6*6ã6-6)ö,ˆ6+v+È6av+6)ö,ˆ6)ö,ö*‹‰ËŒŠNßY[ÙZYŠ	™ZXÛU\HOOIÉÉ‰ˆWÜÜÝ—Ý˜[YÛÜ[ÛŠ	ÜØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\ÉË	™ZXÛU\JJRŽ™\œ›ÜŠ	öa¶b6.H6+¶b6+ö,vb6)öa¶*¶+¶)ö*8 #6-6+öaÈ6av.v*¶*6,H6ã6)È6`v.v)öa6a¶ã6,ö*‹‰ËŒŠNÉ™ZXÛPÛÛÜWÜÜÝ—Û›Ü›J	–ÉÝ™ZXÛWØÛÛÜ—ØÝ\ÝÛI×OÏÉÉÊOÎ—ÜÜÝ—Û›Ü›J	–ÉÝ™ZXÛWØÛÛÜ‰×OÏÉÉÊNÉ™ZXÛPÛÛÜÝ\ÝÛOHY[\J	–ÉÝ™ZXÛWØÛÛÜ—ØÝ\ÝÛI×JNÚYŠ	™ZXÛPÛÛÜÝ\ÝÛJ^ÚYŠ	™ZXÛPÛÛÜOOIÉÊRŽ™\œ›ÜŠ	ö,va¶«È6+¶b6+ö,vb6,ö)öã6,H6*6)öã6+È6b6)ö,v+È6-6b6+Ë‰ËŒŠNÚYŠX—ÜÝ›[Š	™ZXÛPÛÛÜŠOŽ
RŽ™\œ›ÜŠ	ö,va¶«È6+¶b6+ö,vb6b6)ö,v+ö-6+öaÈ6*6ã6-6)ö,ˆ6+v+È6av+6)ö,ˆ6)ö,ö*‹‰ËŒŠNßY[ÙZYŠ	™ZXÛPÛÛÜˆOOIÉÉ‰ˆWÜÜÝ—Ý˜[YÛÜ[ÛŠ	ÜØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÉË	™ZXÛPÛÛÜŠJRŽ™\œ›ÜŠ	ö,va¶«È6+¶b6+ö,vb6)öa¶*¶+¶)ö*8 #6-6+öaÈ6av.v*¶*6,H6ã6)È6`v.v)öa6a¶ã6,ö*‹‰ËŒŠN×ÜÜÝ—ÜØÚÛÛØÛÛ\[žWÝ˜[Y]J	ØÚÛÛYÏÌ	ÛÛ\[žRYÏÌ	\ÝšXÝ
NÉÙ[™\Z[—Ø\œ˜^J	–ÉÜØÚÛÛÙÙ[™\‰×OÏÉÉËÉö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉË	öa¶)öav-6+¶-I×KYJOÉ–ÉÜØÚÛÛÙÙ[™\‰×N‰öa¶)öav-6+¶-IÎÉÏZ[—Ø\œ˜^J	–ÉÙš]™\—ÙÙ[™\‰×OÏÉÉËÉö+¶)öa¶aIË	ö(¶`¶)ÉË	öa¶)öav-6+¶-I×KYJOÉ–ÉÙš]™\—ÙÙ[™\‰×N‰öa¶)öav-6+¶-IÎÉÙ\Z[—Ø\œ˜^J	–ÉØÙ\YšXØ]WÜÝ]\É×OÏÉÉËÉöav.v*¶*6,IË	öa¶)öav.v*¶*6,IË	ö)ö,v)ö)¶aÈ6a¶-6+É×KYJOÉ–ÉØÙ\YšXØ]WÜÝ]\É×N‰ö)ö,v)ö)¶aÈ6a¶-6+ÉÎÖÉ\ÜÑœ›Û	\ÜÔ™X\‹	\Ü×OWÜÜÝ—Ü\ÜÙ[™Ù\œÊ	ŠNÉ]OWÜÜÝ—Ù[Š	–ÉÝš[Û][Û—Ù]I×OÏÉÉÊNÉ[YOWÜÜÝ—Ù[Šš[J
Ýš[™ÊJ	–ÉÝš[Û][Û—Ý[YI×OÏÉÉÊJJNÚYŠ	]HOOIÉÉ‰ˆ\™Y×ÛX]Ú
	Ë×ŒMÌŸV×ËWWÌKŸV×ËWWÌKŸIÉË	]JJRŽ™\œ›ÜŠ	ö*¶)ö,vã6+ˆ6*ö*6*ˆ6*¶+¶a6`H6a¶)öav.v*¶*6,H6)ö,ö*‹‰ËŒŠNÚYŠ	[YHOOIÉÉ‰ˆ\™Y×ÛX]Ú
	Ë×ŠÎ–ÌWO×–ÌL×JN–ÌMWW	ÉË	[YJJRŽ™\œ›ÜŠ	ö,ö)ö.v*ˆ6*ö*6*ˆ6*¶+¶a6`H6a¶)öav.v*¶*6,H6)ö,ö*‹‰ËŒŠNÉ\ÙTØÚÛÛØØ][ÛHY[\J	–ÉÝ\ÙWÜØÚÛÛÛØØ][Û‰×JNÉØØ][Û•^WÜÜÝ—Û›Ü›J	–ÉÛØØ][Û—Ý^	×OÏÉÉÊOÎ›[ÚYŠ	\ÙTØÚÛÛØØ][ÛŠ^ÚYŠIØÚÛÛY
RŽ™\œ›ÜŠ	ö*6,v)öã6)ö,ö*¶`v)ö+öaÈ6)ö,ˆ6avªv)öaˆ6av+ö,v,öaö#6)ö*6*¶+ö)È6av+ö,v,öaÈ6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+Ë‰ËŒŠNÉØÚÛÛØÏQŽŽ›Û™J”ÑSPÕ]]YKÛ™Ú]YKY™\ÜÈ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉØÚÛÛYJNÚYŠIØÚÛÛØß	ØÚÛÛØÖÉÛ]]YI×OOO[[	ØÚÛÛØÖÉÛÛ™Ú]YI×OOO[[
RŽ™\œ›ÜŠ	öavb6`¶.vã6*ˆ6)öã6aˆ6av+ö,v,öaÈ6*ö*6*ˆ6a¶-6+öaÈ6)ö,ö*¶&È6)ö*6*¶+ö)È6avb6`¶.vã6*ˆ6av+ö,v,öaÈ6,v)È6)ö-va6)ö+H6ã6)È6*ö*6*ˆ6ªva¶ã6+Ë‰ËŒŠNÉ]J›Ø]
IØÚÛÛØÖÉÛ]]YI×NÉ™ÏJ›Ø]
IØÚÛÛØÖÉÛÛ™Ú]YI×NÉØØ][Û•^WÜÜÝ—Û›Ü›J	ØÚÛÛØÖÉØY™\ÜÉ×OÏÉÉÊOÎ‰öavªv)öaˆ6av+ö,v,öaÉÎßY[Ù^ÖÉ]	™×O]˜[YÙ[Ê	–ÉÛ]]YI×OÏÛ[	–ÉÛÛ™Ú]YI×OÏÛ[
NßQŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÊ[œÜXÝÜ—Ý\Ù\—ÚYÛY[Ý]ZYYXØ][Û˜[Ù\ÝšXÝÛÛ\[žWÚYØÚÛÛÚYØÚÛÛÙÙ[™\‹]WÝ™YK]WÛ]\‹]WÝÛË\˜[—ØÛÙK]WÜ™YÚ[Û—ØÛÙK™ZXÛWÝ\K™ZXÛWØÛÛÜ‹\ÜÙ[™Ù\—ØÛÝ[\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[\ÜÙ[™Ù\—Ü™X\—ØÛÝ[š]™\—ÙÙ[™\‹Ù\YšXØ]WÜÝ]\Ëš[Û][Û—Ù]Kš[Û][Û—Ý[YKØØ][Û—Ý^]]YKÛ™Ú]YK\ØÜš\[ÛŠHSQTÊËËËËËËËËËËËËËËËËËËËËËËËÊH‹Ê[
IVÉÚY	×KÜÜÝ—Û›Ü›J	–ÉØÛY[Ý]ZY	×OÏÉÉÊOÎ›[	\ÝšXÝ	ÛÛ\[žRYÎ›[	ØÚÛÛYÎ›[	Ù[™\‹	K		Ë	ö)öã6,v)öa‰Ë	‹	™ZXÛU\K	™ZXÛPÛÛÜ‹	\ÜË	\ÜÑœ›Û	\ÜÔ™X\‹	Ë	Ù\	]OÎ›[	[YOÎ›[	ØØ][Û•^	]	™Ëš[J
Ýš[™ÊJ	–ÉÙ\ØÜš\[Û‰×OÏÉÉÊJOÎ›[JNÉYJ[
QŽŽœÊ
KO›\Ý[œÙ\Y

N×ÜÜÝ—ÜÞ[˜×Ý™ZXÛWÙœ›ÛWÚ[œÜXÝ[ÛŠ	Y
NÙ›Ü™XXÚ
	š[Û\È	šY
^ÚYŠŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈÒT‘HYOÈS‘\×ØXÝ]™OLH‹ÉšYJJQŽŽœ[Š’S”ÑT•QÓ“Ô‘HS•ÈØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÊ[œÜXÝ[Û—ÚYš[Û][Û—Ý\WÚY
HSQTÊËÊH‹ÉY	šYJNß\™]\›ˆÉÛÚÉÏOYK	ÚY	ÏO‰YNßJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[\Ü	Ë[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	Ú[\Ü	ÊN×ÜÜÝ—ÝX›\Ê
NÉÚY]ÏWÜÜÝ—ÞÞÜ›ÝÜÊ	Ñ’STÖÉÙš[I×OÏÛ[
NÉ™XÛÜ™ÏV×NÙ›Ü™XXÚ
	ÚY]È\È	˜[YOO‰›ÝÜÊ^É™XÛÜ™ÏX\œ˜^WÛY\™ÙJ	™XÛÜ™ËÜÜÝ—ÜÚY]Ü™XÛÜ™Ê	›ÝÜÊJNßZYŠI™XÛÜ™ÊRŽ™\œ›ÜŠ	öaöã6¡ˆ6,v+öã6`H6`¶)ö*6a6-6a¶)ö,ö)öã6ã6+ö,H6`v)öã6a^Ù[6o¶ã6+ö)È6a¶-6+Ëˆ6,ö*¶b6a¸ #6aö)öã0ªöa¶)öaH6av+ö,v,öað®È6b0ªö-6,vªv*ˆ6av+6,vã6,ö,vb6ã6,È6+ö)öa¶-8 #6(¶avb6,¶ã0®È6,v)È6*6,v,v,öã6ªva¶ã6+Ë‰ËŒŠNÉØÏLÉØÏLÉXÏLÉ\œœÏV×NÙ›Ü™XXÚ
	™XÛÜ™È\È	Š^Ýž^ÉÛWÜÜÝ—Û›Ü›J	–ÉØÛÛ\[žI×JNÉÛWÜÜÝ—Û›Ü›J	–ÉÜØÚÛÛ	×JNÉ\ÝšXÝWÜÜÝ—Ù\ÝšXÝÚÙ^J	–ÉÙ\ÝšXÝ	×JNÚYŠ	\ÝšXÝOOIÉßWÜÜÝ—Ý˜[YÙ\ÝšXÝ
	\ÝšXÝ
J]›ÝÈ™]È[[YQ^Ù\[ÛŠ	öa¶)ö+vã6aÈ6(¶avb6,¶-6ã6a¶)öav.v*¶*6,Nˆ	ËŠ	–ÉÙ\ÝšXÝ	×OÏÉÉÊJNÚYŠ	ÛˆOOIÉÊ^ÉÛÏQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÒT‘H˜[YOOÈ‹ÉÛ—JNÚYŠ	ÛÊIÚYJ[
IÛÖÉÚY	×NÙ[Ù^ÑŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWØÛÛ\[šY\Ê˜[YKX[˜YÙ\—Û˜[YKÛ™KY™\ÜËX[˜YÙ\—Û[Øš[K[™[™WÜÛ™K]]YKÛ™Ú]YK™YÚ\Ý\™YÜØÚÛÛØÛÝ[™\™\Ù[]]™WØÛÝ[Ý]\Ë›Ùš[WØÛÛ\]JHSQTÊËËËËËËËËËËËÊH‹ÉÛ‹	–ÉÛX[˜YÙ\‰×OÎ›[	–ÉÜÛ™I×OÎ›[	–ÉØY™\ÜÉ×OÎ›[	–ÉÛX[˜YÙ\—Û[Øš[I×OÎ›[	–ÉÛ[™[™I×OÎ›[	–ÉÛ]]YI×HOOIÉÏÊ›Ø]
I–ÉÛ]]YI×N›[	–ÉÛÛ™Ú]YI×HOOIÉÏÊ›Ø]
I–ÉÛÛ™Ú]YI×N›[X^

[
J	–ÉÜ™YÚ\Ý\™YÜØÚÛÛØÛÝ[	×OÎŒ
JKX^

[
J	–ÉÜ™\™\Ù[]]™WØÛÝ[	×OÎŒ
JKÜÜÝ—Û›Ü›J	–ÉÜÝ]\É×OÎ‰ö`v.v)öa	ÊOÎ‰ö`v.v)öa	Ë[—Ø\œ˜^JÜÜÝ—Û›Ü›J	–ÉÜ›Ùš[WØÛÛ\]I×OÏÉÉÊKÉöìIË	ÌIË	ö*6a6aÉË	ö*¶ªvavã6a	×KYJOÌNŒJNÉÚYJ[
QŽŽœÊ
KO›\Ý[œÙ\Y

NÉØÊÊÎß_Y[Ù^ÉÚY[[ßIÛÙOWÜÜÝ—Û›Ü›J	–ÉØÛÙI×JNÉØÚÛÛ[[ÚYŠ	ÛÙHOOIÉÊIØÚÛÛQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘HÛÙOOÈ‹ÉÛÙWJNÚYŠIØÚÛÛ
IØÚÛÛQŽŽ›Û™J”ÑSPÕY”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÒT‘H˜[YOOÈS‘YXØ][Û˜[Ù\ÝšXÝOÈ‹ÉÛ‹	\ÝšXÝJNÚYŠ	ØÚÛÛ
^ÉÚYJ[
IØÚÛÛÉÚY	×NÑŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÑU˜[YOOËYXØ][Û˜[Ù\ÝšXÝOËÙ[™\OËY™\ÜÏOË\×ØXÝ]™OLHÒT‘HYOÈ‹ÉÛ‹	\ÝšXÝ[—Ø\œ˜^J	–ÉÙÙ[™\‰×KÉö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉ×KYJOÉ–ÉÙÙ[™\‰×N‰öa¶)öav-6+¶-IË	–ÉØY™\ÜÉ×OÎ›[	ÚYJNßY[Ù^ÑŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛÊÛÙK˜[YKYXØ][Û˜[Ù\ÝšXÝÙ[™\‹Y™\ÜÊHSQTÊËËËËÊH‹ÉÛÙOÎ›[	Û‹	\ÝšXÝ[—Ø\œ˜^J	–ÉÙÙ[™\‰×KÉö+ö+¶*¶,v)öa¶aÉË	öo¶,ö,v)öa¶aÉ×KYJOÉ–ÉÙÙ[™\‰×N‰öa¶)öav-6+¶-IË	–ÉØY™\ÜÉ×OÎ›[JNÉÚYJ[
QŽŽœÊ
KO›\Ý[œÙ\Y

NÉØÊÊÎßZYŠ	ÚY
^ÉÛX\QŽŽ›Û™J”ÑSPÕÛÛ\[žWÚY”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈÒT‘HØÚÛÛÚYOÈ‹ÉÚYJNÚYŠ	ÛX\
^ÚYŠ
[
IÛX\ÉØÛÛ\[žWÚY	×HOOJ[
IÚY
^ÑŽŽœ[Š•TUHØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈÑUÛÛ\[žWÚYOË\×Üš[X\žOLHÒT‘HØÚÛÛÚYOÈ‹ÉÚY	ÚYJNÉXÊÊÎß_Y[Ù^ÑŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÊØÚÛÛÚYÛÛ\[žWÚY\×Üš[X\žJHSQTÊËËJH‹ÉÚY	ÚYJNÉXÊÊÎß__XØ]Ú
›ÝØX›H	J^É\œœÖ×OIö,v+öã6`H6av+ö,v,öaÈ0ªÉËŠ	–ÉÜØÚÛÛ	×OÏÉÉÊK‰ð®Îˆ	Ë‰KO™Ù]Y\ÜØYÙJ
NÚYŠÛÝ[
	\œœÊOLL
Xœ™XZÎß_QŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÚ[\ÜÛÙÜÊ\Ù\—ÚYš[WÛ˜[YKÛÛ\[šY\×ØÛÝ[ØÚÛÛ×ØÛÝ[X\[™Ü×ØÛÝ[\œ›Üœ×ØÛÝ[\œ›Üœ×Ý^
HSQTÊËËËËËËÊH‹Ê[
IVÉÚY	×K	Ñ’STÖÉÙš[I×VÉÛ˜[YI×OÏÉÑ^Ù[	Ë	ØË	ØË	XËÛÝ[
	\œœÊK[\ÙJ—ˆ‹	\œœÊWJNÜ™]\›ˆÉÛÚÉÏOYK	ØÛÛ\[šY\×ØÛÝ[	ÏO‰ØË	ÜØÚÛÛ×ØÛÝ[	ÏO‰ØË	ÛX\[™Ü×ØÛÝ[	ÏO‰XË	Ù\œ›ÜœÉÏO‰\œœ×NßK˜[ÙKNJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÙ^Ü	Ë[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	Ü™\Ü	ÊN×ÜÜÝ—ÝX›\Ê
NÉ\OIÑÑUÉÝ\I×OÏÉÚ[œÜXÝ[ÛœÉÎÉ›ÝÜÏV×NÉXYV×NÚYŠ	\OOOIÜØÚÛÛÉÊ^ÉXYVÉö,v+öã6`IË	öªv+È6av+ö,v,öaÉË	öa¶)öaH6av+ö,v,öaÉË	öa¶)ö+vã6aÈ6(¶avb6,¶-6ã	Ë	öa¶b6.H6av+ö,v,öaÉË	ö-6,vªv*‹ö-6,vªv*¸ #6aö)öã6av+6,vã	Ë	ö(¶+ö,v,É×NÉ›ÝÜÏQŽŽ˜[
”ÑSPÕËšYË˜ÛÙKË›˜[YKË™YXØ][Û˜[Ù\ÝšXÝË™Ù[™\‹Ë˜Y™\ÜËÔ“ÕTÐÓÓÐU
TÕSÕË›˜[YHÔ‘Tˆ–HË›˜[YHÑTTUÔˆ	ö#	ÊHÛÛ\[žWÛ˜[Y\È”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØËœØÚÛÛÚY\ËšYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšY\ØË˜ÛÛ\[žWÚYÒT‘HËš\×ØXÝ]™OLHÔ“ÕT–HËšYÔ‘Tˆ–HË›˜[YHSRULŠNÙ›Ü™XXÚ
	›ÝÜÈ\È	OO‰‰ŠIVÉJÌK	–ÉØÛÙI×K	–ÉÛ˜[YI×K	–ÉÙYXØ][Û˜[Ù\ÝšXÝ	×K	–ÉÙÙ[™\‰×K	–ÉØÛÛ\[žWÛ˜[Y\É×K	–ÉØY™\ÜÉ×WNÝ[œÙ]
	ŠNßY[ÙZYŠ	\OOOIØÛÛ\[šY\ÉÊ^ÉXYVÉö,v+öã6`IË	ö-6a¶)ö,öaÉË	öa¶)öaH6-6,vªv*‰Ë	öav+öã6,v.v)öava	Ë	öavb6*6)öã6a6av+öã6,v.v)öava	Ë	ö*¶a6`vaˆ6*ö)ö*6*‰Ë	ö(¶+ö,v,ÉË	ö.v,v-ˆ6+6.¶,v)ö`vã6)öã6ã	Ë	ö-öb6a6+6.¶,v)ö`vã6)öã6ã	Ë	ö*¶.v+ö)ö+È6av+ö)ö,v,ÉË	öav+ö)ö,v,È6*ö*6*¸ #6-6+öaÉË	ö*¶.v+ö)ö+È6a¶av)öã6a¶+ö«ö)öa‰Ë	öb6-¶.vã6*‰Ë	ö*¶ªvavã6a6o¶,vb6`v)öã6a	×NÉ›ÝÜÏQŽŽ˜[
”ÑSPÕËŠ‹ÓÕS•
TÕSÕØËœØÚÛÛÚY
HØÚÛÛØÛÝ[”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØË˜ÛÛ\[žWÚYXËšYÒT‘HËš\×ØXÝ]™OLHÔ“ÕT–HËšYÔ‘Tˆ–HË›˜[YHSRULŠNÙ›Ü™XXÚ
	›ÝÜÈ\È	OO‰‰ŠIVÉJÌK	–ÉÚY	×K	–ÉÛ˜[YI×K	–ÉÛX[˜YÙ\—Û˜[YI×K	–ÉÛX[˜YÙ\—Û[Øš[I×K	–ÉÛ[™[™WÜÛ™I×OÎ‰–ÉÜÛ™I×K	–ÉØY™\ÜÉ×K	–ÉÛ]]YI×K	–ÉÛÛ™Ú]YI×K	–ÉÜØÚÛÛØÛÝ[	×K	–ÉÜ™YÚ\Ý\™YÜØÚÛÛØÛÝ[	×K	–ÉÜ™\™\Ù[]]™WØÛÝ[	×K	–ÉÜÝ]\É×K

[
I–ÉÜ›Ùš[WØÛÛ\]I×OÉö*¶ªvavã6a	Î‰öa¶)ö`¶-IÊWNÝ[œÙ]
	ŠNßY[Ù^ÉXYVÉö,v+öã6`IË	öa¶)ö+vã6aÉË	ö-6,vªv*‰Ë	öa¶b6.H6av+ö,v,öaÉË	öav+ö,v,öaÉË	öo¶a6)öªIË	öa¶b6.H6+¶b6+ö,vb	Ë	ö,va¶«È6+¶b6+ö,vb	Ë	ö*¶+¶a6`v)ö*‰Ë	ö,ö,va¶-6ã6aˆ6+6a6b	Ë	ö,ö,va¶-6ã6aˆ6.v`¶*	Ë	öav+6avb6.H6,ö,va¶-6ã6a‰Ë	öa¶b6.H6,v)öa¶a¶+öaÉË	öb6-¶.vã6*ˆ6«öb6)öaöã6-va6)ö+vã6*‰Ë	ö*¶)ö,vã6+‰Ë	ö,ö)ö.v*‰Ë	öav+va6*ö*6*ˆ6*¶+¶a6`IË	ö*¶b6-¶ã6+v)ö*‰Ë	ö*6)ö,¶,v,É×NÉ›ÝÜÏQŽŽ˜[
”ÑSPÕKŠ‹Ë›˜[YHØÚÛÛÛ˜[YKË›˜[YHÛÛ\[žWÛ˜[YK’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH[œÜXÝÜ—Û˜[YH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈÓˆËšYZKœØÚÛÛÚYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšYZK˜ÛÛ\[žWÚYQ•“ÒSˆ\Ù\œÈHÓˆKšYZKš[œÜXÝÜ—Ý\Ù\—ÚYÔ‘Tˆ–HKšYTÐÈSRUŒŠNÙ›Ü™XXÚ
	›ÝÜÈ\È	Š^ÉœÏQŽŽ˜[
”ÑSPÕ‹]H”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ“ÒSˆØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈˆÓˆ‹šY^š[Û][Û—Ý\WÚYÒT‘Hš[œÜXÝ[Û—ÚYOÈ‹Ê[
I–ÉÚY	×WJNÉ›ÝÜÌ–×OVØÛÝ[
	›ÝÜÌÏÖ×JJÌK	–ÉÙYXØ][Û˜[Ù\ÝšXÝ	×K	–ÉØÛÛ\[žWÛ˜[YI×K	–ÉÜØÚÛÛÙÙ[™\‰×K	–ÉÜØÚÛÛÛ˜[YI×Kš[J
	–ÉÜ]WÝ™YI×OÏÉÉÊK‰È	ËŠ	–ÉÜ]WÛ]\‰×OÏÉÉÊK‰È	ËŠ	–ÉÜ]WÝÛÉ×OÏÉÉÊK‰È6)öã6,v)öaˆ	ËŠ	–ÉÜ]WÜ™YÚ[Û—ØÛÙI×OÏÉÉÊJK	–ÉÝ™ZXÛWÝ\I×K	–ÉÝ™ZXÛWØÛÛÜ‰×K[\ÙJ	ö#	Ë\œ˜^WØÛÛ[[Š	œË	Ý]IÊJK	–ÉÜ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	×OÏÌ	–ÉÜ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	×OÏÌ
	–ÉÜ\ÜÙ[™Ù\—ØÛÝ[	×OÏÊ
[
J	–ÉÜ\ÜÙ[™Ù\—Ùœ›ÛØÛÝ[	×OÏÌ
JÊ[
J	–ÉÜ\ÜÙ[™Ù\—Ü™X\—ØÛÝ[	×OÏÌ
JJK	–ÉÙš]™\—ÙÙ[™\‰×K	–ÉØÙ\YšXØ]WÜÝ]\É×K	–ÉÝš[Û][Û—Ù]I×K	–ÉÝš[Û][Û—Ý[YI×K	–ÉÛØØ][Û—Ý^	×K	–ÉÙ\ØÜš\[Û‰×K	–ÉÚ[œÜXÝÜ—Û˜[YI×WNßI›ÝÜÏI›ÝÜÌÏÖ×NßIÏ[™]ÈÞÜš]\Š	XY
NÙ›Ü™XXÚ
	›ÝÜÈ\È	›ÝÊIËO˜Y›ÝÊ	›ÝÊNÉËO›Ý]]
	ö,ö,vb6ã6,×öav+ö)ö,v,×ÉË‰\K‰ËžÞ	Ë	ö,ö,vb6ã6,È6av+ö)ö,v,ÉÊNßK˜[ÙKNJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ\[šY\Ë\YÙIË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
NÉYÙO[X^
K
[
J	ÑÑUÉÜYÙI×OÏÌJJNÉÚ^™O[X^
LZ[ŠL
[
J	ÑÑUÉÜYÙWÜÚ^™I×OÏÌJJJNÂˆ	OWÜÜÝ—Û›Ü›J	ÑÑUÉÜÙX\˜Ú	×OÏÉÉÊNÉÚ\™OVÉØËš\×ØXÝ]™OLI×NÉ\™ÜÏV×NÂˆYŠ	HOOIÉÊ^ÉÚ\™V×OIÊË›˜[YHRÑHÈÔˆË›X[˜YÙ\—Û˜[YHRÑHÈÔˆË›X[˜YÙ\—Û[Øš[HRÑHÊIÎØ\œ˜^WÜ\Ú
	\™ÜË	ÉIË‰K‰ÉIË	ÉIË‰K‰ÉIË	ÉIËˆÜÜÝ—Ù[Š	JK‰ÉIÊNßBˆ	›Ùš[OJÝš[™ÊJ	ÑÑUÉÜ›Ùš[I×OÏÉÉÊNÚYŠ[—Ø\œ˜^J	›Ùš[KÉÌ	Ë	ÌI×KYJJ^ÉÚ\™V×OIØËœ›Ùš[WØÛÛ\]OOÉÎÉ\™ÜÖ×OJ[
I›Ùš[NßBˆ	ÏZ[\ÙJ	ÈS‘	Ë	Ú\™JNÂˆ	ÛÜÛÛ[[œÏVÉÛ˜[YIÏO‰ØË›˜[YIË	ÛX[˜YÙ\‰ÏO‰ØË›X[˜YÙ\—Û˜[YIË	Û[Øš[IÏO‰ØË›X[˜YÙ\—Û[Øš[IË	ÜÛ™IÏO‰ÐÓÐSTÐÑJË›[™[™WÜÛ™KËœÛ™JIË	ÜØÚÛÛÉÏO‰ÜØÚÛÛØÛÝ[	Ë	Ü™YÚ\Ý\™Y	ÏO‰ØËœ™YÚ\Ý\™YÜØÚÛÛØÛÝ[	Ë	Ü™\™\Ù[]]™\ÉÏO‰ØËœ™\™\Ù[]]™WØÛÝ[	Ë	ÜÝ]\ÉÏO‰ØËœÝ]\ÉË	Ü›Ùš[IÏO‰ØËœ›Ùš[WØÛÛ\]I×NÂˆ	ÛÜ^IÛÜÛÛ[[œÖÊÝš[™ÊJ	ÑÑUÉÜÛÜØžI×OÏÉÛ˜[YIÊWOÏÉØË›˜[YIÎÉ\\ÝÛÝÙ\Š
Ýš[™ÊJ	ÑÑUÉÜÛÜÙ\‰×OÏÉØ\ØÉÊJOOOIÙ\ØÉÏÉÑTÐÉÎ‰ÐTÐÉÎÂˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÒT‘H	È‹	\™ÜÊVÉÛ‰×OÏÌ
NÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕËšYË›˜[YKË›X[˜YÙ\—Û˜[YKË›X[˜YÙ\—Û[Øš[KË›[™[™WÜÛ™KËœÛ™KË˜Y™\ÜËË›]]YKË›Û™Ú]YKËœ™YÚ\Ý\™YÜØÚÛÛØÛÝ[Ëœ™\™\Ù[]]™WØÛÝ[ËœÝ]\ËËœ›Ùš[WØÛÛ\]KËš\×ØXÝ]™KÓÕS•
TÕSÕØËœØÚÛÛÚY
HØÚÛÛØÛÝ[”“ÓHØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØË˜ÛÛ\[žWÚYXËšYÒT‘H	ÈÔ“ÕT–HËšYÔ‘Tˆ–H	ÛÜ^ˆ	\‹ËšYTÐÈSRU	Ú^™HÑ‘”ÑU‹Š
	YÙKLJJ‰Ú^™JK	\™ÜÊNÂˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜË	ÜYÙIÏO‰YÙK	ÜYÙWÜÚ^™IÏO‰Ú^™K	ÝÝ[	ÏO‰Ý[	ÜYÙ\ÉÏO›X^
K
[
XÙZ[
	Ý[ÉÚ^™JJWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÜØÚÛÛË\YÙIË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
N×ÜÜÝ—Ø]]ÜÙYYÜØÚÛÛÊ
NÉYÙO[X^
K
[
J	ÑÑUÉÜYÙI×OÏÌJJNÉÚ^™O[X^
LZ[ŠL
[
J	ÑÑUÉÜYÙWÜÚ^™I×OÏÌJJJNÂˆ	OWÜÜÝ—Û›Ü›J	ÑÑUÉÜÙX\˜Ú	×OÏÉÉÊNÉ\ÝšXÝWÜÜÝ—Ù\ÝšXÝÚÙ^J	ÑÑUÉÙ\ÝšXÝ	×OÏÉÉÊNÉÚ\™OVÉÌOLI×NÉ\™ÜÏV×NÂˆYŠ	HOOIÉÊ^ÉÚ\™V×OIÊË›˜[YHRÑHÈÔˆË˜ÛÙHRÑHÊIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎÉ\™ÜÖ×OIÉIË‰K‰ÉIÎßBˆYŠ	\ÝšXÝOOIÉÊ^ÉÚ\™V×OWÜÜÝ—Ù\ÝšXÝÜÜ[
	ÜË™YXØ][Û˜[Ù\ÝšXÝ	ÊK‰ÏOÉÎÉ\™ÜÖ×OWÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	\ÝšXÝ
NßBˆ	ÏZ[\ÙJ	ÈS‘	Ë	Ú\™JNÂˆ	ÛÜÛÛ[[œÏVÉÛ˜[YIÏO‰ÜË›˜[YIË	ØÛÙIÏO‰ÜË˜ÛÙIË	Ù\ÝšXÝ	ÏO‰ÜË™YXØ][Û˜[Ù\ÝšXÝ	Ë	ÙÙ[™\‰ÏO‰ÜË™Ù[™\‰Ë	ØÛÛ\[žIÏO‰ØÛÛ\[žWÛ˜[Y\ÉË	ÛØØ][Û‰ÏO‰ÜË›ØØ][Û—Ü™YÚ\Ý\™YØ]	×NÂˆ	ÛÜ^IÛÜÛÛ[[œÖÊÝš[™ÊJ	ÑÑUÉÜÛÜØžI×OÏÉÛ˜[YIÊWOÏÉÜË›˜[YIÎÉ\\ÝÛÝÙ\Š
Ýš[™ÊJ	ÑÑUÉÜÛÜÙ\‰×OÏÉØ\ØÉÊJOOOIÙ\ØÉÏÉÑTÐÉÎ‰ÐTÐÉÎÂˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈÒT‘H	È‹	\™ÜÊVÉÛ‰×OÏÌ
NÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕËšYË˜ÛÙKË›˜[YKË™YXØ][Û˜[Ù\ÝšXÝË™Ù[™\‹Ë˜Y™\ÜËË›]]YKË›Û™Ú]YKË›ØØ][Û—Ü™YÚ\Ý\™YØ]Ëš\×ØXÝ]™KÔ“ÕTÐÓÓÐU
TÕSÕË›˜[YHÔ‘Tˆ–HË›˜[YHÑTTUÔˆ	Ë	ÊHÛÛ\[žWÛ˜[Y\È”“ÓHØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛØÛÛ\[šY\ÈØÈÓˆØËœØÚÛÛÚY\ËšYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšY\ØË˜ÛÛ\[žWÚYÒT‘H	ÈÔ“ÕT–HËšYÔ‘Tˆ–H	ÛÜ^ˆ	\‹ËšYTÐÈSRU	Ú^™HÑ‘”ÑU‹Š
	YÙKLJJ‰Ú^™JK	\™ÜÊNÂˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜË	ÜYÙIÏO‰YÙK	ÜYÙWÜÚ^™IÏO‰Ú^™K	ÝÝ[	ÏO‰Ý[	ÜYÙ\ÉÏO›X^
K
[
XÙZ[
	Ý[ÉÚ^™JJWNÂŸJNÂ‰ÜÝ’[œÜXÝ[Û”YÙOY[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
NÂˆ	YÙO[X^
K
[
J	ÑÑUÉÜYÙI×OÏÌJJNÉÚ^™O[X^
LZ[ŠL
[
J	ÑÑUÉÜYÙWÜÚ^™I×OÏÌJJJNÂˆ	OWÜÜÝ—Û›Ü›J	ÑÑUÉÜÙX\˜Ú	×OÏÉÉÊNÂˆ	šY[JÝš[™ÊJ	ÑÑUÉÜÙX\˜ÚÙšY[	×OÏÉØ[	ÊNÂˆYŠZ[—Ø\œ˜^J	šY[ÉØ[	Ë	ÜØÚÛÛ	Ë	ØÛÛ\[žIË	Ü]IË	Ú[œÜXÝÜ‰×KYJJIšY[IØ[	ÎÂˆ	Ú\™OVÉÌOLI×NÉ\™ÜÏV×NÂˆYŠ	HOOIÉÊ^Âˆ	]TO\™Y×Ü™\XÙJ	ËÖ××WJËÝIË	ÉËÜÜÝ—Ù[Š	JJNÂˆ	ÛÚÝ\ÏVÂˆ	ÜØÚÛÛ	ÏO–ÉÜË›˜[YHRÑHÉËÉÉIË‰K‰ÉI×WKˆ	ØÛÛ\[žIÏO–ÉØË›˜[YHRÑHÉËÉÉIË‰K‰ÉI×WKˆ	Ú[œÜXÝÜ‰ÏO–È•’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJHRÑHÈ‹ÉÉIË‰K‰ÉI×WKˆ	Ü]IÏO–ÉÊÓÓÐU
Kœ]WÝ™YKKœ]WÛ]\‹Kœ]WÝÛËKœ]WÜ™YÚ[Û—ØÛÙJHRÑHÈÔˆÓÓÐU
Kœ]WÝÛËKœ]WÛ]\‹Kœ]WÝ™YKKœ]WÜ™YÚ[Û—ØÛÙJHRÑHÊIËÉÉIË‰]TK‰ÉIË	ÉIË‰]TK‰ÉI×WBˆNÂˆYŠ	šY[OOIØ[	Ê^Âˆ	Ú\™V×OIÊË›˜[YHRÑHÈÔˆË›˜[YHRÑHÈÔˆK›ØØ][Û—Ý^RÑHÈÔˆÓÓÐU
Kœ]WÝ™YKKœ]WÛ]\‹Kœ]WÝÛËKœ]WÜ™YÚ[Û—ØÛÙJHRÑHÈÔˆÓÓÐU
Kœ]WÝÛËKœ]WÛ]\‹Kœ]WÝ™YKKœ]WÜ™YÚ[Û—ØÛÙJHRÑHÈÔˆ’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	×	ÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	×	ÊJJHRÑHÊIÎÂˆ\œ˜^WÜ\Ú
	\™ÜË	ÉIË‰K‰ÉIË	ÉIË‰K‰ÉIË	ÉIË‰K‰ÉIË	ÉIË‰]TK‰ÉIË	ÉIË‰]TK‰ÉIË	ÉIË‰K‰ÉIÊNÂˆY[Ù^Âˆ	Ú\™V×OIÛÚÝ\ÖÉšY[VÌNØ\œ˜^WÜ\Ú
	\™ÜË‹‹‰ÛÚÝ\ÖÉšY[VÌWJNÂˆBˆBˆ›Ü™XXÚ
ÉÜ]WÝÛÉË	Ü]WÛ]\‰Ë	Ü]WÝ™YIË	Ü]WÜ™YÚ[Û—ØÛÙI×H\È	ÙYÛY[
^Âˆ	˜[YOWÜÜÝ—Û›Ü›JÜÜÝ—Ù[Š	ÑÑUÉÙYÛY[OÏÉÉÊJNÂˆYŠ	ÙYÛY[OOIÜ]WÛ]\‰ÊI˜[YO\™Y×Ü™\XÙJ	Ë×ÉË	ÉË	˜[YJNÂˆYŠ	˜[YHOOIÉÊ^ÉÚ\™V×OHšK‰ÙYÛY[RÑHÈŽÉ\™ÜÖ×OIÉIË‰˜[YK‰ÉIÎßBˆBˆ	\ÝšXÝWÜÜÝ—Û›Ü›J	ÑÑUÉÙ\ÝšXÝ	×OÏÉÉÊNÂˆYŠ	\ÝšXÝOOIÉÊ^ÉÚ\™V×OWÜÜÝ—Ù\ÝšXÝÜÜ[
	ÚK™YXØ][Û˜[Ù\ÝšXÝ	ÊK‰ÏOÉÎÉ\™ÜÖ×OWÜÜÝ—Ù\ÝšXÝÛ›Ü›X[^™Y
	\ÝšXÝ
NßBˆ›Ü™XXÚ
ÉÙ]WÙœ›ÛIÏO‰ÏIË	Ù]WÝÉÏO‰ÏI×H\È	Ù^OO‰Ü\˜]ÜŠ^Âˆ	]OWÜÜÝ—Ù[ŠÜÜÝ—Û›Ü›J	ÑÑUÉÙ^WOÏÉÉÊJNÂˆYŠ™Y×ÛX]Ú
	Ë×ŒVÌÍWÌŸWÊÎŒÌKNW_VÌL—JWÊÎŒÌKNW_ÌL—WÖÌWJIÉË	]JJ^ÉÚ\™V×OHšKš[Û][Û—Ù]H	Ü\˜]ÜˆÈŽÉ\™ÜÖ×OI]NßBˆBˆ	ÝÏJÝš[™ÊJ	ÑÑUÉÜÝ×Ùš[\‰×OÏÉÉÊNÂˆYŠ	ÝÏOOIÞY\ÉÊIÚ\™V×OIÑVTÕÊÑSPÕH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—ÜÝÜÈÒT‘Hš[œÜXÝ[Û—ÚYZKšY
IÎÂˆYŠ	ÝÏOOIÛ›ÉÊIÚ\™V×OIÓ“ÕVTÕÊÑSPÕH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—ÜÝÜÈÒT‘Hš[œÜXÝ[Û—ÚYZKšY
IÎÂˆ	›Ú[œÏIÓQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈÓˆËšYZKœØÚÛÛÚYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšYZK˜ÛÛ\[žWÚYQ•“ÒSˆ\Ù\œÈHÓˆKšYZKš[œÜXÝÜ—Ý\Ù\—ÚY	ÎÂˆ	ÛÜÛÛ[[œÏVÉÜØÚÛÛ	ÏO‰ÜË›˜[YIË	ØÛÛ\[žIÏO‰ØË›˜[YIË	Ü]IÏO‰ÐÓÓÐU
Kœ]WÝÛËKœ]WÛ]\‹Kœ]WÝ™YKKœ]WÜ™YÚ[Û—ØÛÙJIË	Ú[œÜXÝÜ‰ÏOˆ•’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH‹	Ýš[Û][ÛœÉÏO‰ÊÑSPÕÓÕS•

ŠH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ]ˆÒT‘H]‹š[œÜXÝ[Û—ÚYZKšY
IË	Ù]IÏO‰ÚKš[Û][Û—Ù]IË	ÜÝÜÉÏO‰ÊÑSPÕÓÕS•

ŠH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—ÜÝÜÈ\ÒT‘H\š[œÜXÝ[Û—ÚYZKšY
IË	ÚY	ÏO‰ÚKšY	×NÂˆ	ÛÜžOJÝš[™ÊJ	ÑÑUÉÜÛÜØžI×OÏÉÙ]IÊNÉÛÜ^IÛÜÛÛ[[œÖÉÛÜžWOÏÉÛÜÛÛ[[œÖÉÙ]I×NÂˆ	ÛÜ\\ÝÛÝÙ\Š
Ýš[™ÊJ	ÑÑUÉÜÛÜÙ\‰×OÏÉÙ\ØÉÊJOOOIØ\ØÉÏÉÐTÐÉÎ‰ÑTÐÉÎÂˆ	ÏZ[\ÙJ	ÈS‘	Ë	Ú\™JNÂˆYŠ
	ÔÑT•‘T–ÉÔ‘TUQTÕÓQUÑ	×OÏÉÑÑU	ÊOOOIÔÔÕ	Ê^ÂˆÜÜÝ—Û™YY
	K	Ü™\Ü	ÊNÂˆ›Ü™XXÚ
ÉÙ]WÙœ›ÛIË	Ù]WÝÉ×H\È	Ù^J^Âˆ	˜[YOWÜÜÝ—Ù[ŠÜÜÝ—Û›Ü›J	ÑÑUÉÙ^WOÏÉÉÊJNÂˆYŠ	˜[YHOOIÉÉ‰ˆ\™Y×ÛX]Ú
	Ë×ŒVÌÍWÌŸWÊÎŒÌKNW_VÌL—JWÊÎŒÌKNW_ÌL—WÖÌWJIÉË	˜[YJJRŽ™\œ›ÜŠ	ö*¶)ö,vã6+ˆ6-6av,öã6a¶)öav.v*¶*6,H6)ö,ö*‹‰ËŒŠNÂˆBˆ	œ›ÛOWÜÜÝ—Ù[ŠÜÜÝ—Û›Ü›J	ÑÑUÉÙ]WÙœ›ÛI×OÏÉÉÊJNÉÏWÜÜÝ—Ù[ŠÜÜÝ—Û›Ü›J	ÑÑUÉÙ]WÝÉ×OÏÉÉÊJNÂˆYŠ	œ›ÛHOOIÉÉ‰‰ÈOOIÉÉ‰œÝ˜Û\
	œ›ÛK	ÊOŒ
RŽ™\œ›ÜŠ	ö*6)ö,¶aÈ6*¶)ö,vã6+ˆ6a¶)öav.v*¶*6,H6)ö,ö*‹‰ËŒŠNÂˆËÈ^XÝ\›Ý™Y[\]HÛ›NÈHÜšYÚ[˜[ÐÖ\ÈÝ\YYžHHœ›ÝÜÙ\‹‚ˆ™\]Z\™WÛÛ˜ÙH×ÑT—×Ë‰ËÔØÚÛÛ[œÜXÝ[Û‘ØÞœ	ÎÂˆ	[˜ÛÙYI–ÉÝ[\]WØ˜\ÙM	×OÏÛ[ÂˆYŠZ\×ÜÝš[™Ê	[˜ÛÙY
_Ý›[Š	[˜ÛÙY
OŒÍÌ
RŽ™\œ›ÜŠ	ö`¶)öa6*6,v,öavã6`v,vaH6,v)È6)öa¶*¶+¶)ö*6ªva¶ã6+Ë‰ËŒŠNÂˆ	[\]OX˜\ÙMÙXÛÙJ	[˜ÛÙYYJNÂˆYŠZ\×ÜÝš[™Ê	[\]J_TØÚÛÛ[œÜXÝ[Û‘ØÞŽ˜[Y[\]J	[\]JJRŽ™\œ›ÜŠ	ö`v)öã6a6*6)öã6+È6+ö`¶ã6`¶)öbÈ6`¶)öa6*6)ö-va6ã”‹LNKLŽMË™ØÞ6*6)ö-6+Ë‰ËŒŠNÂˆËÈÛ™H›Ý[™Y]Y\žNÈ™]™\ˆ^ÜÛ›HHÝ\œ™[H\Ü^YY]HÜ›Ý\Ë‚ˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕKŠ‹Ë›˜[YHØÚÛÛÛ˜[YKË›˜[YHÛÛ\[žWÛ˜[YK’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH[œÜXÝÜ—Û˜[YH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈH	›Ú[œÈÒT‘H	ÈÔ‘Tˆ–H	ÛÜ^ˆ	ÛÜ\‹KšYTÐÈSRUŒH‹	\™ÜÊNÂˆYŠÛÝ[
	›ÝÜÊOŒŒ
RŽ™\œ›ÜŠ	ö*6ã6-6)ö,ˆ6ì¶ì6ì6ì6*6)ö,¶+öã6+È6av-ö)ö*6`ˆ6`vã6a6*¶,H6)ö,ö*¶&È6*6)ö,¶aÈ6,v)È6av+v+öb6+È6ªva¶ã6+Ëˆ6aöã6¡ˆ6+¶,vb6+6ã6a¶)ö`¶-vã6)öã6+6)ö+È6a¶-6+Ë‰ËŒŠNÂˆYŠI›ÝÜÊRŽ™\œ›ÜŠ	ö*6)ö,¶+öã6+öã6av-ö)ö*6`ˆ6`vã6a6*¶,H6ã6)ö`v*ˆ6a¶-6+Ë‰ËŒŠNÂˆ	š[Û][ÛœÏV×NÂˆ›Ü™XXÚ
\œ˜^WØÚ[šÊ\œ˜^WØÛÛ[[Š	›ÝÜË	ÚY	ÊKL
H\È	YÊ^Âˆ	X\šÜÏZ[\ÙJ	Ë	Ë\œ˜^WÙš[
ÛÝ[
	YÊK	ÏÉÊJNÂˆ›Ü™XXÚ
ŽŽ˜[
”ÑSPÕš[œÜXÝ[Û—ÚY‹]H”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ“ÒSˆØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈˆÓˆ‹šY^š[Û][Û—Ý\WÚYÒT‘Hš[œÜXÝ[Û—ÚYSˆ
	X\šÜÊH‹	YÊH\È	ŠIš[Û][ÛœÖÊÝš[™ÊI–ÉÚ[œÜXÝ[Û—ÚY	×WV×OI–ÉÝ]I×NÂˆBˆ›Ü™XXÚ
	›ÝÜÈ\È	‰›ÝÊI›ÝÖÉÝš[Û][ÛœÉ×OIš[Û][ÛœÖÊÝš[™ÊI›ÝÖÉÚY	×WOÏÖ×NÝ[œÙ]
	›ÝÊNÂˆž^ÉÝ]]TØÚÛÛ[œÜXÝ[Û‘ØÞŽ˜Z[
	[\]K	›ÝÜÊNßXØ]Ú
›ÝØX›H	J^Ù\œ›Ü—ÛÙÊ	ÜØÚÛÛ[œÜXÝ[ÛˆÐÖˆ	Ë‰KO™Ù]Y\ÜØYÙJ
JNÒŽ™\œ›ÜŠ	ö,ö)ö+¶*ˆ6`v)öã6aÛÜ™6a¶)öavb6`v`ˆ6*6b6+Ë‰ËL
NßBˆXY\Š	ÐÛÛ[U\Nˆ\XØ][Û‹Ý›™›Ü[ž[›Ü›X]Ë[Ù™šXÙYØÝ[Y[ÛÜ™›ØÙ\ÜÚ[™Û[™ØÝ[Y[	ÊNÂˆXY\Š	ÐÛÛ[Q\ÜÜÚ][ÛŽˆ]XÚY[Èš[[˜[YOH‘”‹LNKLŽMË™ØÞ‰ÊNÂˆXY\Š	ÐØXÚKPÛÛ›Ûˆš]˜]K›Ë\ÝÜ™IÊNÚXY\Š	ÖPÛÛ[U\KSÜ[ÛœÎˆ›ÜÛšY™‰ÊNÂˆXY\Š	ÐÛÛ[S[™Ýˆ	ËœÝ›[Š	Ý]]
JNÙXÚÈ	Ý]]Ù^]ÂˆBˆYŠ
	ÑÑUÉÙÜ›Ý\ØžWÜ]I×OÏÉÉÊOOOIÌIÊ^ÂˆËÈ[šÛ›ÝÛ‹Ú[˜ÛÛ\]H]\ÈÝ^HÙ\\˜]NÈ™]™\ˆY\™ÙH[œ™[]Yš\Ú]Ë‚ˆ	]RÙ^OHÐTÑHÒSˆ’SJÓÐSTÐÑJKœ]WÝÛË	ÉÊJOIÉÈÔˆ’SJÓÐSTÐÑJKœ]WÝ™YK	ÉÊJOIÉÈÔˆ’SJÓÐSTÐÑJKœ]WÜ™YÚ[Û—ØÛÙK	ÉÊJOIÉÈSˆÓÓÐU
	Ý[šÛ›ÝÛŽ‰ËKšY
HSÑHÓÓÐUÕÔÊ	ß	Ë’SJKœ]WÝÛÊK’SJÓÐSTÐÑJKœ]WÛ]\‹	ÉÊJK’SJKœ]WÝ™YJK’SJKœ]WÜ™YÚ[Û—ØÛÙJJHS‘ŽÂˆ	Ü›Ý\Ü[H”ÑSPÕPV
KšY
H\ÝÚYÓÕS•

ŠH[œÜXÝ[Û—ØÛÝ[”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈH	›Ú[œÈÒT‘H	ÈÔ“ÕT–H	]RÙ^HŽÂˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓH
	Ü›Ý\Ü[
HÜ›Ý\Y‹	\™ÜÊVÉÛ‰×OÏÌ
NÂˆ	Ü›Ý\ÛÜIÛÜžOOOIÝš\Ú]ÉÏÉÙËš[œÜXÝ[Û—ØÛÝ[	Î‰ÛÜ^ŽÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕKŠ‹Ë›˜[YHØÚÛÛÛ˜[YKË›˜[YHÛÛ\[žWÛ˜[YK’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH[œÜXÝÜ—Û˜[YKËš[œÜXÝ[Û—ØÛÝ[”“ÓH
	Ü›Ý\Ü[
HÈ“ÒSˆØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÓˆKšYYË›\ÝÚY	›Ú[œÈÔ‘Tˆ–H	Ü›Ý\ÛÜ	ÛÜ\‹KšYTÐÈSRU	Ú^™HÑ‘”ÑU‹Š
	YÙKLJJ‰Ú^™JK	\™ÜÊNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	‰œŠIœ–ÉÜ]I×O]š[J
	œ–ÉÜ]WÝ™YI×OÏÉÉÊK‰È	ËŠ	œ–ÉÜ]WÛ]\‰×OÏÉÉÊK‰È	ËŠ	œ–ÉÜ]WÝÛÉ×OÏÉÉÊK‰È6)öã6,v)öaˆ	ËŠ	œ–ÉÜ]WÜ™YÚ[Û—ØÛÙI×OÏÉÉÊJNÝ[œÙ]
	œŠNÂˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜË	ÜYÙIÏO‰YÙK	ÜYÙWÜÚ^™IÏO‰Ú^™K	ÝÝ[	ÏO‰Ý[	ÜYÙ\ÉÏO›X^
K
[
XÙZ[
	Ý[ÉÚ^™JJK	ÙÜ›Ý\YØžWÜ]IÏOYWNÂˆBˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈH	›Ú[œÈÒT‘H	È‹	\™ÜÊVÉÛ‰×OÏÌ
NÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕKŠ‹Ë›˜[YHØÚÛÛÛ˜[YKË›˜[YHÛÛ\[žWÛ˜[YK’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH[œÜXÝÜ—Û˜[YKˆ
ÑSPÕÓÕS•

ŠH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—ÜÝÜÈÒT‘Hš[œÜXÝ[Û—ÚYZKšY
HÝ×ØÛÝ[ˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈH	›Ú[œÈÒT‘H	ÈÔ‘Tˆ–H	ÛÜ^ˆ	ÛÜ\‹KšYTÐÈSRU	Ú^™HÑ‘”ÑU‹Š
	YÙKLJJ‰Ú^™JK	\™ÜÊNÂˆ›Ü™XXÚ
	›ÝÜÈ\È	‰œŠ^Âˆ	œ–ÉÜ]I×O]š[J
	œ–ÉÜ]WÝ™YI×OÏÉÉÊK‰È	ËŠ	œ–ÉÜ]WÛ]\‰×OÏÉÉÊK‰È	ËŠ	œ–ÉÜ]WÝÛÉ×OÏÉÉÊK‰È6)öã6,v)öaˆ	ËŠ	œ–ÉÜ]WÜ™YÚ[Û—ØÛÙI×OÏÉÉÊJNÂˆ	œ–ÉÝš[Û][ÛœÉ×OX\œ˜^WØÛÛ[[ŠŽŽ˜[
”ÑSPÕ‹]H”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[Û—Ýš[Û][ÛœÈ“ÒSˆØÚÛÛÜÙ\šXÙWÝš[Û][Û—Ý\\ÈˆÓˆ‹šY^š[Û][Û—Ý\WÚYÒT‘Hš[œÜXÝ[Û—ÚYOÈ‹Ê[
Iœ–ÉÚY	×WJK	Ý]IÊNÂˆ][œÙ]
	œŠNÂˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜË	ÜYÙIÏO‰YÙK	ÜYÙWÜÚ^™IÏO‰Ú^™K	ÝÝ[	ÏO‰Ý[	ÜYÙ\ÉÏO›X^
K
[
XÙZ[
	Ý[ÉÚ^™JJWNÂŸNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXÝ[ÛœË\YÙIË	ÜÝ’[œÜXÝ[Û”YÙJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXÝ[ÛœËYØÞ	Ë	ÜÝ’[œÜXÝ[Û”YÙJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÚ[œÜXÝ[ÛœË\]KZ\ÝÜžIË[˜Ý[ÛŠ		‹	J^ÂˆÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
NÂˆ	YÙO[X^
K
[
J	ÑÑUÉÜYÙI×OÏÌJJNÉÚ^™O[X^
KZ[ŠL
[
J	ÑÑUÉÜYÙWÜÚ^™I×OÏÌŒ
JJNÂˆ	ÙYÛY[ÏV×NÂˆ›Ü™XXÚ
ÉÜ]WÝÛÉË	Ü]WÛ]\‰Ë	Ü]WÝ™YIË	Ü]WÜ™YÚ[Û—ØÛÙI×H\È	Ù^J^Âˆ	˜[YOWÜÜÝ—Û›Ü›JÜÜÝ—Ù[Š	ÑÑUÉÙ^WOÏÉÉÊJNÂˆYŠ	Ù^HOOIÜ]WÛ]\‰ÊI˜[YO\™Y×Ü™\XÙJ	Ë×ÉË	ÉË	˜[YJNÂˆ	ÙYÛY[Ö×OI˜[YNÂˆBˆ	Ú\™OV×NÉ\™ÜÏV×NÂˆYŠ	ÙYÛY[ÖÌHOOIÉÉ‰‰ÙYÛY[ÖÌ—HOOIÉÉ‰‰ÙYÛY[ÖÌ×HOOIÉÊ^Âˆ›Ü™XXÚ
ÉÜ]WÝÛÉË	Ü]WÛ]\‰Ë	Ü]WÝ™YIË	Ü]WÜ™YÚ[Û—ØÛÙI×H\È	[™^O‰Ù^J^ÉÚ\™V×OH•’SJÓÐSTÐÑJK‰Ù^K	ÉÊJOOÈŽÉ\™ÜÖ×OIÙYÛY[ÖÉ[™^NßBˆY[Ù^Âˆ	YJ[
J	ÑÑUÉÚ[œÜXÝ[Û—ÚY	×OÏÌ
NÂˆYŠ	YJRŽ™\œ›ÜŠ	öo¶a6)öªH6ã6)È6-6a¶)ö,öaÈ6*6)ö,¶+öã6+È6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÂˆ	Ú\™V×OIÚKšYOÉÎÉ\™ÜÖ×OIYÂˆBˆ	ÏZ[\ÙJ	ÈS‘	Ë	Ú\™JNÂˆ	Ý[J[
JŽŽ›Û™J”ÑSPÕÓÕS•

ŠHˆ”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHÒT‘H	È‹	\™ÜÊVÉÛ‰×OÏÌ
NÂˆ	›ÝÜÏQŽŽ˜[
”ÑSPÕKšYKš[Û][Û—Ù]KKš[Û][Û—Ý[YKK›ØØ][Û—Ý^K›]]YKK›Û™Ú]YKK™\ØÜš\[Û‹K™YXØ][Û˜[Ù\ÝšXÝË›˜[YHØÚÛÛÛ˜[YKË›˜[YHÛÛ\[žWÛ˜[YK’SJÓÓÐU
ÓÐSTÐÑJK™š\œÝÛ˜[YK	ÉÊK	È	ËÓÐSTÐÑJK›\ÝÛ˜[YK	ÉÊJJH[œÜXÝÜ—Û˜[YH”“ÓHØÚÛÛÜÙ\šXÙWÚ[œÜXÝ[ÛœÈHQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜØÚÛÛÈÈÓˆËšYZKœØÚÛÛÚYQ•“ÒSˆØÚÛÛÜÙ\šXÙWØÛÛ\[šY\ÈÈÓˆËšYZK˜ÛÛ\[žWÚYQ•“ÒSˆ\Ù\œÈHÓˆKšYZKš[œÜXÝÜ—Ý\Ù\—ÚYÒT‘H	ÈÔ‘Tˆ–HKš[Û][Û—Ù]HTÐËKš[Û][Û—Ý[YHTÐËKšYTÐÈSRU	Ú^™HÑ‘”ÑU‹Š
	YÙKLJJ‰Ú^™JK	\™ÜÊNÂˆ™]\›ˆÉÚ][\ÉÏO‰›ÝÜË	ÝÝ[	ÏO‰Ý[	ÜYÙIÏO‰YÙK	ÜYÙ\ÉÏO›X^
K
[
XÙZ[
	Ý[ÉÚ^™JJWNÂŸJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ™šYÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
NÚYŠWÜÜÝ—Ü\›J	K	ÙY]	ÊJRŽ™\œ›ÜŠ	ö+ö,ö*¶,v,öã6av+öã6,vã6*ˆ6*¶a¶.6ã6av)ö*ˆ6a¶+ö)ö,vã6+ÉËÊNÜ™]\›ˆÉÙ\ÝšXÝÉÏO‘ŽŽ˜[
”ÑSPÕ
ˆ”“ÓHØÚÛÛÜÙ\šXÙWÙ\ÝšXÝÈÔ‘Tˆ–HÛÜÛÜ™\‹YŠK	Ý™ZXÛWÝ\\ÉÏO‘ŽŽ˜[
”ÑSPÕ
ˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\ÈÔ‘Tˆ–HÛÜÛÜ™\‹YŠK	Ý™ZXÛWØÛÛÜœÉÏO‘ŽŽ˜[
”ÑSPÕ
ˆ”“ÓHØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÈÔ‘Tˆ–HÛÜÛÜ™\‹YŠWNßJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ™šYÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÙY]	ÊN×ÜÜÝ—ÝX›\Ê
NÉ\OJÝš[™ÊJ	–ÉÝ\I×OÏÉÉÊNÉ]OWÜÜÝ—Û›Ü›J	–ÉÝ]I×OÏÉÉÊNÚYŠZ[—Ø\œ˜^J	\KÉÙ\ÝšXÝ	Ë	Ý™ZXÛWÝ\IË	Ý™ZXÛWØÛÛÜ‰×KYJ_	]OOOIÉÊRŽ™\œ›ÜŠ	öa¶b6.H6ã6)È6.va¶b6)öaˆ6*¶a¶.6ã6aH6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÚYŠ	\OOOIÙ\ÝšXÝ	Ê^É]OWÜÜÝ—Ù\ÝšXÝÚÙ^J	]JNÚYŠWÜÜÝ—Ý˜[YÙ\ÝšXÝ
	]JJRŽ™\œ›ÜŠ	öa¶)ö+vã6aÈ6`v`¶-È6avã8 #6*¶b6)öa¶+È6ã6ªvã6)ö,ˆ6av`¶)ö+öã6,H6,v,öavã6ìH6*¶)È6íÈ6ã6)È6*¶*6)ö+öªv)öaˆ6*6)ö-6+Ë‰ËŒŠNßH	X›OVÉÙ\ÝšXÝ	ÏO‰ÜØÚÛÛÜÙ\šXÙWÙ\ÝšXÝÉË	Ý™ZXÛWÝ\IÏO‰ÜØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\ÉË	Ý™ZXÛWØÛÛÜ‰ÏO‰ÜØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÉ×VÉ\WNÑŽŽœ[Š’S”ÑT•S•È	X›J]KÛÜÛÜ™\ŠHSQTÊËÊHÓˆTPÐUHÑVHTUH\×ØXÝ]™OLH‹É]K
[
J	–ÉÜÛÜÛÜ™\‰×OÏÎNJWJNÜ™]\›ˆÉÛÚÉÏOYWNßJNÂœ›Ý]J	ÑSUIË	ËØ\KÜØÚÛÛ\Ù\šXÙKØÛÛ™šYÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÙY]	ÊN×ÜÜÝ—ÝX›\Ê
NÉ\OJÝš[™ÊJ	ÑÑUÉÝ\I×OÏÉÉÊNÉYJ[
J	ÑÑUÉÚY	×OÏÌ
NÉX›OVÉÙ\ÝšXÝ	ÏO‰ÜØÚÛÛÜÙ\šXÙWÙ\ÝšXÝÉË	Ý™ZXÛWÝ\IÏO‰ÜØÚÛÛÜÙ\šXÙWÝ™ZXÛWÝ\\ÉË	Ý™ZXÛWØÛÛÜ‰ÏO‰ÜØÚÛÛÜÙ\šXÙWÝ™ZXÛWØÛÛÜœÉ×VÉ\WOÏÉÉÎÚYŠIX›_IY
RŽ™\œ›ÜŠ	ö*¶a¶.6ã6aH6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÑŽŽœ[Š•TUH	X›HÑU\×ØXÝ]™OLÒT‘HYOÈ‹ÉYJNÜ™]\›ˆÉÛÚÉÏOYWNßJNÂœ›Ý]J	ÑÑU	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÜ\›Z\ÜÚ[ÛœÉË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
NÚYŠ[\J	VÉÚ\×ØYZ[‰×JH	‰ˆZ[—Ø\œ˜^J
	VÉÜ›ÛWÝ]I×OÏÉÉÊKÉöav+öã6,H6ªva	Ë	ö,vã6ã6,È6)ö+ö)ö,vaÈ6*6)ö,¶,v,öã	Ë	öa¶ã6,vb6ã6)ö+ö)ö,vã6)ö,v-6+É×KYJJRŽ™\œ›ÜŠ	ö`v`¶-È6av+öã6,H6,ö)öav)öa¶aÈ6avã8 #6*¶b6)öa¶+È6+ö,ö*¶,v,öã8 #6aö)È6,v)È6av+öã6,vã6*ˆ6ªva¶+Ë‰ËÊNÉ›ÝÜÏQŽŽ˜[
”ÑSPÕ‹šY‹]K‹›]™[ÓÐSTÐÑJ˜Ø[—ÝšY]Ë
HØ[—ÝšY]ËÓÐSTÐÑJ˜Ø[—ØÜ™X]K
HØ[—ØÜ™X]KÓÐSTÐÑJ˜Ø[—ÙY]
HØ[—ÙY]ÓÐSTÐÑJ˜Ø[—Ù[]K
HØ[—Ù[]KÓÐSTÐÑJ˜Ø[—Ú[\Ü
HØ[—Ú[\ÜÓÐSTÐÑJ˜Ø[—Ü™\Ü
HØ[—Ü™\Ü”“ÓH›Û\ÈˆQ•“ÒSˆØÚÛÛÜÙ\šXÙWÜ\›Z\ÜÚ[ÛœÈÓˆœ›ÛWÚY\‹šYÔ‘Tˆ–H‹›]™[‹]HŠNÜ™]\›ˆÉÚ][\ÉÏO‰›ÝÜ×NßJNÂœ›Ý]J	ÔÔÕ	Ë	ËØ\KÜØÚÛÛ\Ù\šXÙKÜ\›Z\ÜÚ[ÛœËÞÜ›ÛWÚYIË[˜Ý[ÛŠ		‹	J^×ÜÜÝ—Û™YY
	K	ÝšY]ÉÊN×ÜÜÝ—ÝX›\Ê
NÚYŠ[\J	VÉÚ\×ØYZ[‰×JH	‰ˆZ[—Ø\œ˜^J
	VÉÜ›ÛWÝ]I×OÏÉÉÊKÉöav+öã6,H6ªva	Ë	ö,vã6ã6,È6)ö+ö)ö,vaÈ6*6)ö,¶,v,öã	Ë	öa¶ã6,vb6ã6)ö+ö)ö,vã6)ö,v-6+É×KYJJRŽ™\œ›ÜŠ	ö`v`¶-È6av+öã6,H6,ö)öav)öa¶aÈ6avã8 #6*¶b6)öa¶+È6+ö,ö*¶,v,öã8 #6aö)È6,v)È6av+öã6,vã6*ˆ6ªva¶+Ë‰ËÊNÉšYJ[
IÉÜ›ÛWÚY	×NÚYŠQŽŽ›Û™J”ÑSPÕY”“ÓH›Û\ÈÒT‘HYOÈ‹ÉšYJJRŽ™\œ›ÜŠ	ö,öav*ˆ6a¶)öav.v*¶*6,H6)ö,ö*‰ËŒŠNÉ˜[ÏV×NÙ›Ü™XXÚ
ÉÝšY]ÉË	ØÜ™X]IË	ÙY]	Ë	Ù[]IË	Ú[\Ü	Ë	Ü™\Ü	×H\È	ÊI˜[ÖÉ×OHY[\J	–ÉØØ[—ÉË‰×JOÌNŒÑŽŽœ[Š’S”ÑT•S•ÈØÚÛÛÜÙ\šXÙWÜ\›Z\ÜÚ[ÛœÊ›ÛWÚYØ[—ÝšY]ËØ[—ØÜ™X]KØ[—ÙY]Ø[—Ù[]KØ[—Ú[\ÜØ[—Ü™\Ü
HSQTÊËËËËËËÊHÓˆTPÐUHÑVHTUHØ[—ÝšY]ÏUSQTÊØ[—ÝšY]ÊKØ[—ØÜ™X]OUSQTÊØ[—ØÜ™X]JKØ[—ÙY]USQTÊØ[—ÙY]
KØ[—Ù[]OUSQTÊØ[—Ù[]JKØ[—Ú[\ÜUSQTÊØ[—Ú[\Ü
KØ[—Ü™\ÜUSQTÊØ[—Ü™\Ü
H‹ÉšY	˜[ÖÉÝšY]É×K	˜[ÖÉØÜ™X]I×K	˜[ÖÉÙY]	×K	˜[ÖÉÙ[]I×K	˜[ÖÉÚ[\Ü	×K	˜[ÖÉÜ™\Ü	×WJNÜ™]\›ˆÉÛÚÉÏOYWNßK˜[ÙKNJNÂ‚‚‹ËÈ\È˜[Z[H[˜ÛY\È[\ˆ[˜Ý[ÛœÈØ[YžHÛÜ™HØÚÛÛ\Ù\šXÙH›Ý]\Ë‚‹ËÈÙY\[™YÚ\Ý˜][Ûˆ›ÜˆÓKÚ[œÝ[][ÛˆÛÛœÝ[Y\œÈÙˆ›Ý]\Ëœ‚‰ØÚÛÛ[Ù[T]IÓÐSÖÉÒÒUPT—ÒÔ“ÕUWÔU	×OÏÛ[ÂšYŠ	ØÚÛÛ[Ù[T]OO[[	ØÚÛÛ[Ù[T]OOIËØ\KÜØÚÛÛ\Ù\šXÙIßÝ—ÜÝ\×ÝÚ]
	ØÚÛÛ[Ù[T]	ËØ\KÜØÚÛÛ\Ù\šXÙKÉÊJ^Âˆ›Ü™XXÚ
ÉÜØÚÛÛÜÙ\šXÙWÜ›Ý]\×Ù^˜Kœ	Ë	ÜØÚÛÛÜÙ\šXÙWÜÙ\[™œ	×H\È	ØÚÛÛ[Ù[J^Âˆž^ÂˆYŠZ\×Ùš[J×ÑT—×Ë‰ËÉË‰ØÚÛÛ[Ù[JJ]›ÝÈ™]È[[YQ^Ù\[ÛŠ	Ó[Ù[H›Ý[œÝ[Y	ÊNÂˆ™\]Z\™WÛÛ˜ÙH×ÑT—×Ë‰ËÉË‰ØÚÛÛ[Ù[NÂˆXØ]Ú
›ÝØX›H	J^Âˆ\œ›Ü—ÛÙÊ	ÜØÚÛÛ\Ù\šXÙH[Ù[H[˜]˜Z[X›Nˆ	Ë‰ØÚÛÛ[Ù[K‰È	Ë™Ù]ØÛ\ÜÊ	JJNÂˆËÈ™\Ù\™HÓH™YÚ\Ý˜][Ûˆ[™ÙY\[œ™[]YTH˜[Z[Y\È]˜Z[X›K‚ˆYŠ	ØÚÛÛ[Ù[T]OO[[
RŽ™\œ›ÜŠ	öav)ö¦6b6a6,ö,vb6ã6,È6av+ö)ö,v,È6avb6`¶*¶)öbÈ6+ö,H6+ö,ö*¶,v,È6a¶ã6,ö*‰ËLÊNÂˆBˆBŸB[œÙ]
	ØÚÛÛ[Ù[T]	ØÚÛÛ[Ù[JNÂ‚‹ËÈ‘QÒSˆÓQS•ÔTÒ‘TÔ•Â‹ÊŠˆ]][XØ]Y[™›ÚYÔÐHXYÛ›ÜÝXÈ™\ÜËˆ™]™\ˆ™]Z[ˆH˜]È™\]Y\Ý›ÙKˆ
‹Â˜Û\ÜÈÜ˜\Ú™\ÜÈÂˆÝ]XÈ[˜Ý[ÛˆÛX[Š	˜[YK	[Z]MŒ
HÂˆ	^Z\×ÜØØ[\Š	˜[YJOÊÝš[™ÊI˜[YN‰ÉÎÂˆ	^\™Y×Ü™\XÙJ	ËÐ™X\™\—ÊÖ×—È—	Ï—JËÚIË	Ð™X\™\ˆÜ™YXÝYIË	^
NÂˆ	^\™Y×Ü™\XÙJ	ËÊ
Îœ\ÜÝÛÜ™]]Üš^˜][ÛŸXØÙ\Ü×ÝÚÙ[Ÿ™Yœ™\ÚÝÚÙ[ŸÚÙ[ŸÙXÜ™]\WÚÙ^JVÈ—	×O×Ê–ÎWWÊ–È—	×OÊV×—Éˆ—	ËWJËÚIË	ÉVÜ™YXÝYIË	^
NÂˆ™]\›ˆX—ÜÝXœÝŠ	^	[Z]
NÂˆBˆÝ]XÈ[˜Ý[Ûˆ^[ØY
	›ÙJHÂˆYŠZ\×Ø\œ˜^J	›ÙJJRŽ™\œ›ÜŠ	ö«ö,¶)ö,v-6av.v*¶*6,H6a¶ã6,ö*‰ËŒŠNÂˆ	[˜ÛÙYZœÛÛ—Ù[˜ÛÙJ	›ÙK”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑ_”ÓÓ—ÒS•SQÕUŽÔÕP”ÕUUJNÂˆYŠÝ›[Š	[˜ÛÙY
OMLÍŠRŽ™\œ›ÜŠ	ö+v+6aH6«ö,¶)ö,v-6*6ã6-6)ö,ˆ6í¶í6ªvã6a6b6*6)öã6*ˆ6)ö,ö*‰ËLÊNÂˆ	YJÝš[™ÊJ	›ÙVÉÚY	×OÏÉÉÊNÂˆYŠ\™Y×ÛX]Ú
	Ë×–ÐKV˜K^ŒNWËW^ÌKMŸIÉË	Y
JRŽ™\œ›ÜŠ	ö-6a¶)ö,öaÈ6«ö,¶)ö,v-6av.v*¶*6,H6a¶ã6,ö*‰ËŒŠNÂˆ	Ý]VÉÚY	ÏO‰YNÂˆ›Ü™XXÚ
ÉÛY\ÜØYÙIÏOŒ	ÜÝXÚÉÏOŒLŒ	ØÛÛ\Û™[ÜÝXÚÉÏOŒ	Ü›Ý]IÏOŒMŒ	Ü]›Ü›IÏOŒÌ	Ø\Ý™\œÚ[Û‰ÏOŒ	ØZ[Ý™\œÚ[Û‰ÏOŒ	Ø[™›ÚYÝ™\œÚ[Û‰ÏOŒ	Ù]šXÙWÛ[Ù[	ÏOŒMŒ	ÛX[Y˜XÝ\™\‰ÏOŒL	Ý\IÏOH\È	šY[O‰[Z]
IÝ]ÉšY[O\Ù[ŽŽ˜ÛX[Š	›ÙVÉšY[OÏÉÉË	[Z]
NÂˆYŠš[J	Ý]ÉÛY\ÜØYÙI×JOOOIÉÊRŽ™\œ›ÜŠ	ö-6,v+H6+¶-ö)È6)öa6,¶)öavã6)ö,ö*‰ËŒŠNÂˆ	Ý]ÉÙ˜][	×OHY[\J	›ÙVÉÙ˜][	×JNÂˆËÈXY\œË™\]Y\Ý›ÙY\Ë\ÝØ\H[™ÛY[\Ù[XÝY\Ù\—ÚY\™H[X™\˜][H^ÛYY‚ˆ™]\›ˆ	Ý]ÂˆBˆÝ]XÈ[˜Ý[ÛˆØÚ[XJ
HÂˆŽŽœ[ŠÔ‘PUHP“HQˆ“ÕVTÕÈÛY[ØÜ˜\ÚÜ™\ÜÈ
ˆY’QÒS•S”ÒQÓ‘QUU×ÒSÔ‘SQS•’SPT–HÑVK\Ù\—ÚYS•“Õ•SˆÛY[ÚYTÒTŠMŠHÒTPÕTˆÑU\ØÚZHÓÓUH\ØÚZWØš[ˆ“Õ•Sˆ^[ØYÚœÛÛˆQQUSUV“Õ•SÜ™X]YØ]UUSQH“Õ•SQUSÕT”‘S•ÕSQTÕSTˆS’TUQHÑVH\Ù\—ØÛY[Ü™\Ü
\Ù\—ÚYÛY[ÚY
KS‘V\Ù\—Ü™\ÜÝ[YJ\Ù\—ÚYÜ™X]YØ]
Bˆ
HS‘ÒS‘OR[››ÑˆQUSÒT”ÑU]]ŽXÓÓUO]]ŽXÝ[šXÛÙWØÚHŠNÂˆBˆÝ]XÈ[˜Ý[ÛˆØ]™J	›ÙK	\Ù\ŠHÂˆ	]O\Ù[ŽŽœ^[ØY
	›ÙJNÜÙ[ŽŽœØÚ[XJ
NÉZYJ[
I\Ù\–ÉÚY	×NÂˆ	^\Ý[™ÏQŽŽ›Û™J	ÔÑSPÕY”“ÓHÛY[ØÜ˜\ÚÜ™\ÜÈÒT‘H\Ù\—ÚYOÈS‘ÛY[ÚYOÉËÉZY	]VÉÚY	×WJNÂˆYŠ	^\Ý[™Ê\™]\›ˆÉÛÚÉÏOYK	ÚY	ÏOŠ[
I^\Ý[™ÖÉÚY	×K	Ù\XØ]IÏOYWNÂˆ	ÛÝ[QŽŽ›Û™J	ÔÑSPÕÓÕS•

ŠHˆ”“ÓHÛY[ØÜ˜\ÚÜ™\ÜÈÒT‘H\Ù\—ÚYOÈS‘Ü™X]YØ]QUWÔÕPŠ“ÕÊ
KS•T•SLRS•UJIËÉZYJNÂˆYŠ
[
J	ÛÝ[ÉÛ‰×OÏÌ
OLÌ
RŽ™\œ›ÜŠ	ö*¶.v+ö)ö+È6«ö,¶)ö,v-8 #6aö)È6,¶ã6)ö+È6)ö,ö*¶&È6¡¶a¶+È6+ö`¶ã6`¶aÈ6*6.v+È6*¶a6)ö-6ªva¶ã6+ÉËŽJNÂˆŽŽœ[Š	ÒS”ÑT•S•ÈÛY[ØÜ˜\ÚÜ™\ÜÊ\Ù\—ÚYÛY[ÚY^[ØYÚœÛÛŠHSQTÊËËÊHÓˆTPÐUHÑVHTUHYSTÕÒS”ÑT•ÒQ
Y
IËÉZY	]VÉÚY	×KœÛÛ—Ù[˜ÛÙJ	]K”ÓÓ—ÕS‘TÐÐTQÕS’PÓÑ_”ÓÓ—ÒS•SQÕUŽÔÕP”ÕUUJWJNÂˆ	›ÝÏQŽŽ›Û™J	ÔÑSPÕY”“ÓHÛY[ØÜ˜\ÚÜ™\ÜÈÒT‘H\Ù\—ÚYOÈS‘ÛY[ÚYOÉËÉZY	]VÉÚY	×WJNÂˆYŠI›ÝÊRŽ™\œ›ÜŠ	ö,6+¶ã6,vaÈ6«ö,¶)ö,v-6*¶(öã6ã6+È6a¶-6+ÉËL
NÂˆ™]\›ˆÉÛÚÉÏOYK	ÚY	ÏOŠ[
I›ÝÖÉÚY	×K	Ù\XØ]IÏO™˜[ÙWNÂˆBŸBœ›Ý]J	ÔÔÕ	Ë	ËØ\KØÜ˜\Ú\™\ÜÉË›Š		‹	JOOÜ˜\Ú™\ÜÎŽœØ]™J	‹	JJNÂ‹ËÈS‘ÓQS•ÔTÒ‘TÔ•Â