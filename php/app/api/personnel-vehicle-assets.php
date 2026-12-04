<?php
/* خطیار — پرونده خودرو/موتورسیکلت پرسنل + صحت‌سنجی و تاریخچه چک‌لیست */
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors','0');
date_default_timezone_set('Asia/Tehran');
$ROOT=__DIR__.'/../../';
require "$ROOT/lib/Db.php";
require "$ROOT/lib/Jwt.php";
require "$ROOT/lib/Http.php";
require "$ROOT/lib/XlsxWriter.php";
$CONFIG=require "$ROOT/config.php";

function pva_table_exists(string $table): bool {
  if (!preg_match('/^[A-Za-z0-9_]+$/', $table)) return false;
  try {
    foreach (Db::all("SHOW TABLES") as $row) {
      if (in_array($table, array_values($row), true)) return true;
    }
    return false;
  } catch (Throwable $e) { return false; }
}
function pva_column_exists(string $table,string $column): bool {
  if (!preg_match('/^[A-Za-z0-9_]+$/', $table) || !preg_match('/^[A-Za-z0-9_]+$/', $column)) return false;
  try {
    foreach (Db::all("SHOW COLUMNS FROM `{$table}`") as $row) {
      if ((string)($row['Field'] ?? '') === $column) return true;
    }
    return false;
  } catch (Throwable $e) { return false; }
}
function pva_ensure_schema(): void {
  Db::run("CREATE TABLE IF NOT EXISTS personnel_vehicle_assets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,user_id BIGINT UNSIGNED NOT NULL,asset_type ENUM('car','motorcycle') NOT NULL,plate VARCHAR(100) NOT NULL DEFAULT '',
    plate_part_right VARCHAR(3) NULL,plate_letter VARCHAR(2) NULL,plate_part_left VARCHAR(2) NULL,plate_iran VARCHAR(2) NULL,
    motorcycle_plate_top VARCHAR(3) NULL,motorcycle_plate_bottom VARCHAR(5) NULL,vehicle_type VARCHAR(30) NULL,fuel_type VARCHAR(20) NULL,color VARCHAR(50) NULL,model_year SMALLINT NULL,
    chassis_number VARCHAR(80) NULL,engine_number VARCHAR(80) NULL,vin VARCHAR(80) NULL,motorcycle_usage VARCHAR(20) NULL,motorcycle_system VARCHAR(80) NULL,motorcycle_type VARCHAR(80) NULL,cylinders TINYINT NULL,
    license_number VARCHAR(80) NULL,license_issue_date VARCHAR(10) NULL,license_expiry_date VARCHAR(10) NULL,insurance_number VARCHAR(100) NULL,insurance_company VARCHAR(150) NULL,insurance_issue_date VARCHAR(10) NULL,insurance_expiry_date VARCHAR(10) NULL,
    technical_inspection_number VARCHAR(100) NULL,technical_inspection_issue_date VARCHAR(10) NULL,technical_inspection_expiry_date VARCHAR(10) NULL,fixed_beacon TINYINT(1) NULL,mobile_beacon TINYINT(1) NULL,heating_ok TINYINT(1) NULL,cooling_ok TINYINT(1) NULL,amplifier TINYINT(1) NULL,
    status ENUM('draft','pending','verified','needs_correction') NOT NULL DEFAULT 'pending',verified_by BIGINT UNSIGNED NULL,verified_at DATETIME NULL,checklist_note TEXT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY(id),UNIQUE KEY uq_personnel_asset_user_type(user_id,asset_type),KEY idx_personnel_asset_user(user_id),KEY idx_personnel_asset_status(status),KEY idx_personnel_asset_updated(updated_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  // CREATE TABLE IF NOT EXISTS does not reconcile older production tables.
  // Read the actual table definition with SHOW COLUMNS (works even where INFORMATION_SCHEMA
  // metadata visibility is restricted), then add only genuinely missing columns.
  $assetSchema = [];
  foreach (Db::all("SHOW COLUMNS FROM personnel_vehicle_assets") as $columnRow) {
    $assetSchema[(string)$columnRow['Field']] = strtolower((string)$columnRow['Type']);
  }
  $assetColumns = [
    'plate' => "VARCHAR(100) NOT NULL DEFAULT ''",
    'plate_part_right' => 'VARCHAR(3) NULL',
    'plate_letter' => 'VARCHAR(2) NULL',
    'plate_part_left' => 'VARCHAR(2) NULL',
    'plate_iran' => 'VARCHAR(2) NULL',
    'motorcycle_plate_top' => 'VARCHAR(3) NULL',
    'motorcycle_plate_bottom' => 'VARCHAR(5) NULL',
    'motorcycle_usage' => 'VARCHAR(20) NULL',
    'motorcycle_system' => 'VARCHAR(80) NULL',
    'cylinders' => 'TINYINT NULL',
    'vehicle_type' => 'VARCHAR(30) NULL',
    'fuel_type' => 'VARCHAR(20) NULL',
    'color' => 'VARCHAR(50) NULL',
    'model_year' => 'SMALLINT NULL',
    'chassis_number' => 'VARCHAR(80) NULL',
    'engine_number' => 'VARCHAR(80) NULL',
    'vin' => 'VARCHAR(80) NULL',
    'motorcycle_type' => 'VARCHAR(80) NULL',
    'license_number' => 'VARCHAR(80) NULL',
    'license_issue_date' => 'VARCHAR(10) NULL',
    'license_expiry_date' => 'VARCHAR(10) NULL',
    'insurance_number' => 'VARCHAR(100) NULL',
    'insurance_company' => 'VARCHAR(150) NULL',
    'insurance_issue_date' => 'VARCHAR(10) NULL',
    'insurance_expiry_date' => 'VARCHAR(10) NULL',
    'technical_inspection_number' => 'VARCHAR(100) NULL',
    'technical_inspection_issue_date' => 'VARCHAR(10) NULL',
    'technical_inspection_expiry_date' => 'VARCHAR(10) NULL',
    'fixed_beacon' => 'TINYINT(1) NULL',
    'amplifier' => 'TINYINT(1) NULL',
    'mobile_beacon' => 'TINYINT(1) NULL',
    'heating_ok' => 'TINYINT(1) NULL',
    'cooling_ok' => 'TINYINT(1) NULL',
    'verified_by' => 'BIGINT UNSIGNED NULL',
    'verified_at' => 'DATETIME NULL',
    'checklist_note' => 'TEXT NULL'
  ];
  $addedAssetColumns = [];
  foreach ($assetColumns as $column => $definition) {
    if (!isset($assetSchema[$column])) {
      Db::run("ALTER TABLE personnel_vehicle_assets ADD COLUMN `{$column}` {$definition}");
      $assetSchema[$column] = strtolower($definition);
      $addedAssetColumns[$column] = true;
    }
  }
  // Preserve values from the legacy column names while the API uses its canonical names.
  if (isset($addedAssetColumns['cylinders']) && isset($assetSchema['cylinder_count'])) {
    Db::run("UPDATE personnel_vehicle_assets SET cylinders=CAST(NULLIF(cylinder_count,'') AS UNSIGNED) WHERE cylinders IS NULL AND NULLIF(cylinder_count,'') IS NOT NULL");
  }
  if (isset($addedAssetColumns['mobile_beacon']) && isset($assetSchema['movable_beacon'])) {
    Db::run("UPDATE personnel_vehicle_assets SET mobile_beacon=movable_beacon WHERE mobile_beacon IS NULL");
  }
  if (isset($addedAssetColumns['heating_ok']) && isset($assetSchema['heating_healthy'])) {
    Db::run("UPDATE personnel_vehicle_assets SET heating_ok=heating_healthy WHERE heating_ok IS NULL");
  }
  if (isset($addedAssetColumns['cooling_ok']) && isset($assetSchema['cooling_healthy'])) {
    Db::run("UPDATE personnel_vehicle_assets SET cooling_ok=cooling_healthy WHERE cooling_ok IS NULL");
  }
  // The mobile app submits Jalali YYYY/MM/DD. DATE columns cannot store those values.
  foreach (['license_issue_date','license_expiry_date','insurance_issue_date','insurance_expiry_date','technical_inspection_issue_date','technical_inspection_expiry_date'] as $dateColumn) {
    if (isset($assetSchema[$dateColumn]) && preg_match('/^date(?:\(|$)/i', $assetSchema[$dateColumn])) {
      Db::run("ALTER TABLE personnel_vehicle_assets MODIFY COLUMN `{$dateColumn}` VARCHAR(10) NULL");
      $assetSchema[$dateColumn] = 'varchar(10)';
    }
  }
  Db::run("CREATE TABLE IF NOT EXISTS personnel_vehicle_asset_photos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,asset_id BIGINT UNSIGNED NOT NULL,photo_key VARCHAR(60) NOT NULL,data_uri LONGTEXT NOT NULL,crop_json TEXT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY(id),UNIQUE KEY uq_asset_photo(asset_id,photo_key),KEY idx_asset_photo_asset(asset_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  Db::run("CREATE TABLE IF NOT EXISTS personnel_vehicle_asset_checks (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,asset_id BIGINT UNSIGNED NOT NULL,checker_id BIGINT UNSIGNED NOT NULL,check_key VARCHAR(80) NOT NULL,check_value TINYINT(1) NOT NULL DEFAULT 0,note VARCHAR(500) NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY(id),UNIQUE KEY uq_asset_check(asset_id,checker_id,check_key),KEY idx_asset_check_asset(asset_id),KEY idx_asset_check_checker(checker_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  Db::run("CREATE TABLE IF NOT EXISTS personnel_vehicle_checklist_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,asset_id BIGINT UNSIGNED NOT NULL,checker_id BIGINT UNSIGNED NOT NULL,result ENUM('verified','needs_correction') NOT NULL,note TEXT NULL,checks_json LONGTEXT NULL,checked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(id),KEY idx_pvch_asset(asset_id),KEY idx_pvch_checker(checker_id),KEY idx_pvch_checked_at(checked_at),KEY idx_pvch_asset_time(asset_id,checked_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
  if(pva_table_exists('personnel_vehicle_checklist_history') && !pva_column_exists('personnel_vehicle_checklist_history','checks_json')) Db::run("ALTER TABLE personnel_vehicle_checklist_history ADD COLUMN checks_json LONGTEXT NULL AFTER note");
  if(pva_table_exists('users') && !pva_column_exists('users','national_code')) Db::run("ALTER TABLE users ADD COLUMN national_code VARCHAR(10) NULL AFTER phone");
  if(pva_table_exists('users') && !pva_column_exists('users','device_model')) Db::run("ALTER TABLE users ADD COLUMN device_model VARCHAR(255) NULL AFTER national_code");
  Db::run("CREATE TABLE IF NOT EXISTS personnel_vehicle_assignments (
    user_id BIGINT UNSIGNED NOT NULL,asset_type ENUM('car','motorcycle') NOT NULL,assigned_by BIGINT UNSIGNED NULL,assigned_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY(user_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
}
function pva_json($data,int $status=200): void { http_response_code($status); header('Content-Type: application/json; charset=utf-8'); echo json_encode($data,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES); exit; }
function pva_fail(string $m,int $s=400): void { pva_json(['ok'=>false,'error'=>$m],$s); }
function pva_body(): array { static $b=null; if($b===null){$raw=file_get_contents('php://input');$b=json_decode($raw?:'',true);if(!is_array($b))$b=[];}return $b; }
function pva_norm($s): string { $s=trim((string)$s); $s=strtr($s,['ي'=>'ی','ى'=>'ی','ك'=>'ک','ۀ'=>'ه','ة'=>'ه','۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']); $s=preg_replace('/\s+/u',' ',$s)??$s; return trim($s); }
function pva_auth(): array { global $CONFIG; $tok=Http::bearer(); $p=$tok?Jwt::verify($tok,$CONFIG['jwt_secret']):null; if(!$p||empty($p['sub']))pva_fail('توکن نامعتبر یا منقضی است',401); $u=Db::one("SELECT u.id,u.is_active,u.is_admin,u.role_id,r.title role_title,r.level role_level FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.id=? LIMIT 1",[$p['sub']]); if(!$u||!(int)$u['is_active'])pva_fail('کاربر نامعتبر است',401); return $u; }
function pva_role_kind(string $title,$forChecklist=false){ $t=pva_norm($title); $senior=((mb_strpos($t,'سربازرس')!==false || mb_strpos($t,'بازرس')!==false) && mb_strpos($t,'ارشد')!==false); if($forChecklist)return $senior; if(mb_strpos($t,'گشت موتوری')!==false)return 'motorcycle'; if(mb_strpos($t,'گشت خودرویی')!==false)return 'car'; if(mb_strpos($t,'سربازرس')!==false)return 'car'; return false; }
function pva_is_check_authorized(array $u): bool { return (bool)((int)($u['is_admin']??0) || ((int)($u['role_level']??0)>=1 && (int)($u['role_level']??0)<=3) || pva_role_kind((string)($u['role_title']??''),true)); }
function pva_years(): array { $y=(int)date('Y')-621; $a=[]; for($x=$y;$x>=1390;$x--)$a[]=$x; return $a; }
function pva_asset(int $id): ?array { return Db::one('SELECT a.* FROM personnel_vehicle_assets a JOIN users owner ON owner.id=a.user_id AND owner.is_active=1 WHERE a.id=? LIMIT 1',[$id]); }
function pva_history(int $id): array { static $hasJson=null; if($hasJson===null)$hasJson=pva_column_exists('personnel_vehicle_checklist_history','checks_json'); $json=$hasJson?',h.checks_json':''; return Db::all("SELECT h.id,h.result,h.note{$json},h.checked_at,h.checker_id,CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,'')) checker_name FROM personnel_vehicle_checklist_history h LEFT JOIN users u ON u.id=h.checker_id WHERE h.asset_id=? ORDER BY h.checked_at DESC,h.id DESC",[$id]); }
function pva_photo_keys(string $type): array { return $type==='motorcycle'?['motor_front','motor_back','motor_right','motor_left','motor_card_front','motor_card_back','green_card','insurance','license_front','license_back']:['car_front','car_back','car_right','car_left','license_front','license_back','vehicle_card_front','vehicle_card_back','technical_inspection','insurance','green_card']; }
/**
 * Legacy JSON image compatibility for older APKs only. Modern clients send
 * multipart JPEG to personnel-vehicle-asset-upload.php and submit no inline
 * image bytes in the vehicle form. Never persist an incoming Base64 value.
 * The file candidate is unique and transaction failures remove ONLY its bytes.
 */
function pva_store_legacy_vehicle_photo(int $assetId,int $ownerId,string $key,string $value,array &$created): string {
  if(strlen($value)>4*1024*1024||
    !preg_match('~^data:image/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$~D',$value,$m))
    throw new InvalidArgumentException('فرمت یا حجم تصویر قدیمی معتبر نیست');
  $raw=base64_decode($m[2],true);
  if(!is_string($raw)||strlen($raw)<32||strlen($raw)>3*1024*1024)
    throw new InvalidArgumentException('حجم تصویر قدیمی خارج از محدوده مجاز است');
  $expected=strtolower($m[1])==='jpg'?'image/jpeg':'image/'.strtolower($m[1]);
  $type=(new finfo(FILEINFO_MIME_TYPE))->buffer($raw);
  $dim=@getimagesizefromstring($raw);
  if($type!==$expected||!is_array($dim)||($dim['mime']??'')!==$expected||
    ($dim[0]??0)<1||($dim[1]??0)<1||$dim[0]>4096||$dim[1]>4096||
    $dim[0]*$dim[1]>16777216)throw new InvalidArgumentException('نوع واقعی یا ابعاد تصویر قدیمی نامعتبر است');
  require_once __DIR__.'/../../lib/LineImageCompressor.php';
  $root=dirname(__DIR__,2).'/private/personnel-vehicle-assets/'.$ownerId;
  if(!is_dir($root)&&!@mkdir($root,0700,true)&&!is_dir($root))
    throw new RuntimeException('ایجاد پوشه تصاویر خصوصی ممکن نشد');
  @chmod($root,0700);
  $name=$assetId.'_'.$key.'_'.bin2hex(random_bytes(8)).'.jpg';
  $target=$root.'/'.$name;
  if(!LineImageCompressor::fromBinary($raw,$target))
    throw new RuntimeException('فشرده‌سازی تصویر قدیمی ناموفق بود');
  $created[]=$target;
  return 'private-personnel-vehicle:'.$ownerId.'/'.$name;
}
/**
 * uploads/.htaccess deliberately blocks direct HTTP access to uploaded files.
 * Convert stored upload URLs to data URIs only after resolving the path inside
 * our own vehicle-photo directory. This lets authenticated API consumers render
 * photos without weakening the uploads directory's access-control rules.
 */
function pva_photo_display_value($value): string {
  $value=trim((string)$value);
  if($value===''||preg_match('#^data:image/(?:jpeg|jpg|png|webp);base64,#i',$value)) return $value;
  if(preg_match('~^private-personnel-vehicle:([0-9]+)/([0-9]+)_([a-z_]{3,48})_([a-f0-9]{16})[.]jpg$~D',$value,$m)){
    // Only administrative XLSX export uses this conversion. API lists
    // return authenticated links and never contain inline JPEG bytes.
    $root=realpath(dirname(__DIR__,2).'/private/personnel-vehicle-assets');
    $file=$root?realpath($root.'/'.(int)$m[1].'/'.$m[2].'_'.$m[3].'_'.$m[4].'.jpg'):false;
    if(!$root||!$file||!str_starts_with($file,$root.DIRECTORY_SEPARATOR)||!is_file($file))return '';
    $bytes=@filesize($file);
    if(!$bytes||$bytes>120*1024||(new finfo(FILEINFO_MIME_TYPE))->file($file)!=='image/jpeg')return '';
    $raw=@file_get_contents($file);
    return is_string($raw)?'data:image/jpeg;base64,'.base64_encode($raw):'';
  }
  $path=parse_url($value,PHP_URL_PATH);
  if(!is_string($path)||strpos($path,'/uploads/personnel-vehicle-assets/')!==0||strpos($path,'..')!==false) return $value;
  $base=realpath(dirname(__DIR__).'/uploads/personnel-vehicle-assets');
  $file=realpath(dirname(__DIR__).$path);
  if(!$base||!$file||strpos($file,$base.DIRECTORY_SEPARATOR)!==0||!is_file($file)) return '';
  $size=@filesize($file);
  if(!$size||$size>10*1024*1024) return '';
  $bytes=@file_get_contents($file);
  if(!is_string($bytes)||$bytes==='') return '';
  $mime=function_exists('mime_content_type')?mime_content_type($file):'image/jpeg';
  if(!in_array(strtolower((string)$mime),['image/jpeg','image/jpg','image/png','image/webp'],true)) return '';
  return 'data:'.$mime.';base64,'.base64_encode($bytes);
}
function pva_resolve_photo_rows(array $rows,?int $assetId=null,bool $privateLinks=false): array {
  foreach($rows as &$photo) if(array_key_exists('data_uri',$photo)) {
    if($privateLinks&&$assetId>0&&preg_match('/^[a-z_]{3,48}$/D',(string)($photo['photo_key']??''))) {
      // The app receives an owner-checked streaming URI, not a Base64 blob.
      $revision=substr(hash('sha256',(string)$photo['data_uri'].'|'.(string)($photo['updated_at']??'')),0,16);
      $photo['data_uri']='/api/personnel-vehicle-asset-photo.php?asset_id='.$assetId.'&photo_key='.rawurlencode((string)$photo['photo_key']).'&v='.$revision;
    } else $photo['data_uri']=pva_photo_display_value($photo['data_uri']);
  }
  unset($photo);
  return $rows;
}
function pva_load(int $id,bool $photos=true,bool $privateLinks=false): ?array { $a=pva_asset($id); if(!$a)return null; if($photos)$a['photos']=pva_resolve_photo_rows(Db::all('SELECT photo_key,data_uri,crop_json,created_at,updated_at FROM personnel_vehicle_asset_photos WHERE asset_id=? ORDER BY id',[$id]),$id,$privateLinks); else $a['photo_keys']=array_column(Db::all('SELECT photo_key FROM personnel_vehicle_asset_photos WHERE asset_id=? ORDER BY id',[$id]),'photo_key'); $a['checks']=Db::all('SELECT check_key,check_value,note,checker_id,updated_at FROM personnel_vehicle_asset_checks WHERE asset_id=? ORDER BY check_key',[$id]); $a['checklist_history']=pva_history($id); return $a; }
function pva_list(bool $photos=false): array {
  $rows=Db::all("SELECT a.*,u.first_name,u.last_name,u.username,u.phone,u.national_code,r.title role_title,
    h.checklist_first_at,h.checklist_last_at,h.checklist_count,h.checklist_dates,h.last_result,h.last_checker_name
    FROM personnel_vehicle_assets a
    JOIN users u ON u.id=a.user_id AND u.is_active=1
    LEFT JOIN roles r ON r.id=u.role_id
    LEFT JOIN (SELECT x.asset_id,MIN(x.checked_at) checklist_first_at,MAX(x.checked_at) checklist_last_at,COUNT(*) checklist_count,
      GROUP_CONCAT(DATE_FORMAT(x.checked_at,'%Y/%m/%d %H:%i:%s') ORDER BY x.checked_at DESC SEPARATOR ' | ') checklist_dates,
      SUBSTRING_INDEX(GROUP_CONCAT(x.result ORDER BY x.checked_at DESC,x.id DESC SEPARATOR ','),',',1) last_result,
      SUBSTRING_INDEX(GROUP_CONCAT(COALESCE(CONCAT(COALESCE(c.first_name,''),' ',COALESCE(c.last_name,'')),'') ORDER BY x.checked_at DESC,x.id DESC SEPARATOR '||'),'||',1) last_checker_name
      FROM personnel_vehicle_checklist_history x LEFT JOIN users c ON c.id=x.checker_id GROUP BY x.asset_id) h ON h.asset_id=a.id
    ORDER BY CASE WHEN a.status='pending' THEN 0 WHEN a.status='needs_correction' THEN 1 ELSE 2 END,a.updated_at DESC,a.id DESC");
  foreach($rows as &$r){$r['photos']=$photos?pva_resolve_photo_rows(Db::all('SELECT photo_key,data_uri,crop_json,updated_at FROM personnel_vehicle_asset_photos WHERE asset_id=? ORDER BY id',[$r['id']]),(int)$r['id'],true):[];$r['checklist_history']=[];} unset($r); return $rows;
}
function pva_admin_allowed(array $u): bool { return (bool)((int)($u['is_admin']??0) || pva_is_check_authorized($u)); }
function pva_plate(array $r): string { $stored=trim((string)($r['plate']??'')); if($stored!=='')return $stored; if(($r['asset_type']??'')==='motorcycle')return trim(($r['motorcycle_plate_top']??'').' / '.($r['motorcycle_plate_bottom']??'')); return trim(($r['plate_part_right']??'').' '.($r['plate_letter']??'').' '.($r['plate_part_left']??'').' ایران '.($r['plate_iran']??'')); }

/** Format persisted Gregorian or already-Jalali dates for Iranian management reports. */
function pva_excel_jdate($value): string {
  $value=trim(pva_norm($value));
  if($value==='')return '';
  if(!preg_match('/^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})(.*)$/u',$value,$m))return pva_excel_fa($value);
  $y=(int)$m[1];$month=(int)$m[2];$day=(int)$m[3];$tail=trim($m[4]);
  if($y>=1300&&$y<=1499)return pva_excel_fa(sprintf('%04d/%02d/%02d',$y,$month,$day).($tail?' '.$tail:''));
  if($y<1600||$month<1||$month>12||!checkdate($month,$day,$y))return pva_excel_fa($value);
  $gy=$y-1600;$gm=$month-1;$gd=$day-1;
  $days=365*$gy+intdiv($gy+3,4)-intdiv($gy+99,100)+intdiv($gy+399,400);
  $monthDays=[31,28,31,30,31,30,31,31,30,31,30,31];
  for($i=0;$i<$gm;$i++)$days+=$monthDays[$i];
  if($gm>1&&(($gy%4===0&&$gy%100!==0)||$gy%400===0))$days++;
  $days+=$gd-79;
  $cycle=intdiv($days,12053);$days%=12053;
  $jy=979+33*$cycle+4*intdiv($days,1461);$days%=1461;
  if($days>=366){$jy+=intdiv($days-1,365);$days=($days-1)%365;}
  if($days<186){$jm=1+intdiv($days,31);$jd=1+$days%31;}
  else{$jm=7+intdiv($days-186,30);$jd=1+($days-186)%30;}
  return pva_excel_fa(sprintf('%04d/%02d/%02d',$jy,$jm,$jd).($tail?' '.$tail:''));
}
function pva_excel_fa($value): string {
  return strtr((string)($value??''),['0'=>'۰','1'=>'۱','2'=>'۲','3'=>'۳','4'=>'۴','5'=>'۵','6'=>'۶','7'=>'۷','8'=>'۸','9'=>'۹']);
}
function pva_excel_status($value): string {
  $statuses=['pending'=>'در انتظار بررسی','verified'=>'تأییدشده','needs_correction'=>'نیازمند اصلاح'];
  return $statuses[(string)$value]??(string)$value;
}
function pva_image_bytes($data): string { $data=(string)$data; if(strpos($data,'base64,')!==false)$data=substr($data,strpos($data,'base64,')+7);$data=preg_replace('/\s+/','',$data)??$data;$b=base64_decode($data,true);return $b===false?'':$b; }
function pva_check_keys(string $type): array { return $type==='motorcycle'?['identity','plate','license','insurance','photos','numbers']:['identity','plate','license','insurance','technical','photos','equipment','numbers']; }
/* خطیار: منبع اصلی تشخیص «این کاربر خودرو/موتورسیکلت تخصیص‌داده‌شده دارد یا نه» اکنون جدول واقعی تخصیص است
   (که مدیر از پنل وب مشخص می‌کند)، نه حدس‌زدن از روی متن عنوان سمت که با کوچک‌ترین اختلاف نام سمت، اشتباه از آب درمی‌آمد.
   برای سازگاری با نصب‌هایی که هنوز تخصیصی ثبت نکرده‌اند، اگر تخصیصی وجود نداشت، به همان حدسِ قدیمیِ مبتنی بر عنوان سمت برمی‌گردیم. */
function pva_assigned_type(int $user_id): ?string { $r=Db::one('SELECT asset_type FROM personnel_vehicle_assignments WHERE user_id=? LIMIT 1',[$user_id]); return $r?(string)$r['asset_type']:null; }
function pva_effective_type(array $u): ?string { $a=pva_assigned_type((int)$u['id']); if($a!==null)return $a; $k=pva_role_kind((string)($u['role_title']??'')); return $k===false?null:$k; }

try {
  pva_ensure_schema();
  $u=pva_auth(); $op=$_GET['op']??'access';
  if($op==='access'){ $type=pva_effective_type($u); pva_json(['ok'=>true,'allowed'=>$type!==null,'asset_type'=>$type,'checklist_allowed'=>pva_is_check_authorized($u),'role_title'=>$u['role_title']??'','role_level'=>(int)($u['role_level']??0),'years'=>pva_years()]); }
  if($op==='mine'){ $type=pva_effective_type($u); if($type===null)pva_fail('برای شما خودرو یا موتورسیکلتی تخصیص داده نشده است',403); pva_json(['ok'=>true,'asset_type'=>$type,'asset'=>($a=Db::one('SELECT id FROM personnel_vehicle_assets WHERE user_id=? AND asset_type=? LIMIT 1',[$u['id'],$type]))?pva_load((int)$a['id'],true,true):null]); }
  if($op==='assign-list'){
    if(!pva_admin_allowed($u))pva_fail('دسترسی مدیریتی لازم است',403);
    $rows=Db::all("SELECT u.id,u.first_name,u.last_name,u.username,r.title role_title,a.asset_type,a.assigned_at
      FROM users u LEFT JOIN roles r ON r.id=u.role_id LEFT JOIN personnel_vehicle_assignments a ON a.user_id=u.id
      WHERE u.is_active=1 ORDER BY (a.asset_type IS NULL),u.first_name,u.last_name,u.id LIMIT 3000");
    pva_json(['ok'=>true,'users'=>$rows]);
  }
  if($op==='assign-set'){
    if(!pva_admin_allowed($u))pva_fail('دسترسی مدیریتی لازم است',403);
    $b=pva_body();$uid=(int)($b['user_id']??0);$type=(string)($b['asset_type']??'');
    if(!$uid)pva_fail('کاربر نامعتبر است');
    if($type===''||$type==='none'){ Db::run('DELETE FROM personnel_vehicle_assignments WHERE user_id=?',[$uid]); pva_json(['ok'=>true,'asset_type'=>null]); }
    if(!in_array($type,['car','motorcycle'],true))pva_fail('نوع وسیله نامعتبر است');
    Db::run('INSERT INTO personnel_vehicle_assignments(user_id,asset_type,assigned_by,assigned_at) VALUES(?,?,?,NOW()) ON DUPLICATE KEY UPDATE asset_type=VALUES(asset_type),assigned_by=VALUES(assigned_by),assigned_at=NOW()',[$uid,$type,$u['id']]);
    pva_json(['ok'=>true,'asset_type'=>$type]);
  }
  if($op==='list'||$op==='checklist-list'){ if(!pva_admin_allowed($u))pva_fail('دسترسی مدیریتی لازم است',403); pva_json(['ok'=>true,'items'=>pva_list(false)]); }
  if($op==='detail'){ if(!pva_admin_allowed($u))pva_fail('دسترسی مدیریتی لازم است',403); $id=(int)($_GET['id']??0);$a=pva_load($id,true,true);if(!$a)pva_fail('وسیله یافت نشد',404);pva_json(['ok'=>true,'asset'=>$a]); }
  if($op==='save'){
    $type=pva_effective_type($u);$b=pva_body();$reqType=$b['asset_type']??'';
    if($type===null)pva_fail('برای شما خودرو یا موتورسیکلتی تخصیص داده نشده است',403);
    if(!in_array($reqType,['car','motorcycle'],true)||$reqType!==$type)pva_fail('دسترسی ثبت وسیله برای شما مجاز نیست',403);
    $years=pva_years();$year=(int)pva_norm($b['model_year']??0);if($year<1390||!in_array($year,$years,true))pva_fail('سال ساخت/مدل نامعتبر است');
    if($type==='car'){
      $letters=['ب','ج','د','س','ص','ط','ق','ل','م','ن','و','هـ','ی','ت','ع','ک','الف','پ','ث','ش','ز','ف','گ','ژ'];
      if(!preg_match('/^[0-9]{2}$/',pva_norm($b['plate_part_left']??''))||!preg_match('/^[0-9]{3}$/',pva_norm($b['plate_part_right']??''))||!preg_match('/^[0-9]{2}$/',pva_norm($b['plate_iran']??''))||!in_array(trim((string)($b['plate_letter']??'')),$letters,true))pva_fail('شماره، حرف و کد ایران پلاک خودرو را کامل وارد کنید');
    }
    if($type==='motorcycle'&&(!preg_match('/^[0-9]{3}$/',pva_norm($b['motorcycle_plate_top']??''))||!preg_match('/^[0-9]{5}$/',pva_norm($b['motorcycle_plate_bottom']??''))))pva_fail('پلاک موتورسیکلت باید شامل ۳ و ۵ رقم باشد');
    $canonicalPlate=$type==='motorcycle'?trim(pva_norm($b['motorcycle_plate_top']??'').' / '.pva_norm($b['motorcycle_plate_bottom']??'')):trim(pva_norm($b['plate_part_right']??'').' '.pva_norm($b['plate_letter']??'').' '.pva_norm($b['plate_part_left']??'').' ایران '.pva_norm($b['plate_iran']??'')); 
    $cols=['asset_type','plate','plate_part_right','plate_letter','plate_part_left','plate_iran','motorcycle_plate_top','motorcycle_plate_bottom','vehicle_type','fuel_type','color','model_year','chassis_number','engine_number','vin','motorcycle_usage','motorcycle_system','motorcycle_type','cylinders','license_number','license_issue_date','license_expiry_date','insurance_number','insurance_company','insurance_issue_date','insurance_expiry_date','technical_inspection_number','technical_inspection_issue_date','technical_inspection_expiry_date','fixed_beacon','mobile_beacon','heating_ok','cooling_ok','amplifier'];
    // Older installations retain legacy NOT NULL columns. Include them in writes when present,
    // mapping the canonical form values so MySQL cannot fail on omitted legacy equipment fields.
    $legacyAliases=['cylinder_count'=>'cylinders','movable_beacon'=>'mobile_beacon','heating_healthy'=>'heating_ok','cooling_healthy'=>'cooling_ok'];
    foreach($legacyAliases as $legacy=>$canonical){if(pva_column_exists('personnel_vehicle_assets',$legacy)&&!in_array($legacy,$cols,true))$cols[]=$legacy;}
    $vals=[];foreach($cols as $c){$source=$legacyAliases[$c]??$c;$v=$c==='plate'?$canonicalPlate:($b[$source]??null);if(is_string($v))$v=pva_norm($v);if(in_array($source,['model_year','cylinders','cylinder_count'],true))$v=($v===''||$v===null)?($c==='cylinder_count'?0:null):(int)pva_norm($v);elseif(in_array($source,['fixed_beacon','mobile_beacon','movable_beacon','heating_ok','heating_healthy','cooling_ok','cooling_healthy','amplifier'],true))$v=($v===''||$v===null)?0:(int)pva_norm($v);$vals[]=$v;}
    $legacyCreatedFiles=[];
    Db::pdo()->beginTransaction(); try{
      $old=Db::one('SELECT id FROM personnel_vehicle_assets WHERE user_id=? AND asset_type=? LIMIT 1',[$u['id'],$type]);
      if($old){$sets=[];foreach($cols as $c)$sets[]="`$c`=?";$sets[]="status='pending'";$sets[]="verified_by=NULL";$sets[]="verified_at=NULL";Db::query('UPDATE personnel_vehicle_assets SET '.implode(',',$sets).' WHERE id=?',array_merge($vals,[(int)$old['id']]));$id=(int)$old['id'];}
      else{$names=implode(',',array_map(fn($x)=>"`$x`",array_merge(['user_id'],$cols)));$qs=implode(',',array_fill(0,count($vals)+1,'?'));Db::query("INSERT INTO personnel_vehicle_assets ($names,status) VALUES ($qs,'pending')",array_merge([(int)$u['id']],$vals));$id=(int)Db::lastInsertId();}
      $allowedPhotos=array_flip(pva_photo_keys($type));$photos=$b['photos']??[];
      if(is_array($photos))foreach($photos as $ph){
        $key=trim((string)($ph['photo_key']??''));
        $data=(string)($ph['data_uri']??'');
        if($key===''||!isset($allowedPhotos[$key])||$data==='')continue;
        // A server-provided read URL is NOT an upload and must never
        // overwrite the original authenticated storage pointer.
        if(str_starts_with($data,'/api/personnel-vehicle-asset-photo.php?'))continue;
        // Only old data-URI clients enter the isolated compatibility path.
        if(!str_starts_with($data,'data:image/'))
          throw new InvalidArgumentException('تصویر باید از مسیر بارگذاری مستقیم JPG ثبت شود');
        $stored=pva_store_legacy_vehicle_photo($id,(int)$u['id'],$key,$data,$legacyCreatedFiles);
        $crop=json_encode($ph['crop_meta']??null,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
        Db::query("INSERT INTO personnel_vehicle_asset_photos(asset_id,photo_key,data_uri,crop_json) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE data_uri=VALUES(data_uri),crop_json=VALUES(crop_json),updated_at=CURRENT_TIMESTAMP",[$id,$key,$stored,$crop]);
      }
      Db::pdo()->commit();
    }catch(Throwable $e){
      if(Db::pdo()->inTransaction())Db::pdo()->rollBack();
      foreach($legacyCreatedFiles as $createdFile)@unlink($createdFile);
      throw $e;
    }
    pva_json(['ok'=>true,'asset'=>pva_load($id,true,true)]);
  }
  if($op==='checklist-verify'){
    if(!pva_is_check_authorized($u))pva_fail('فقط کاربران سطح ۱ تا ۳، سربازرس ارشد یا مدیر سامانه دسترسی دارند',403);
    $b=pva_body();$id=(int)($b['asset_id']??0);$asset=pva_asset($id);if(!$asset)pva_fail('وسیله یافت نشد',404);
    $keys=pva_check_keys((string)$asset['asset_type']);$incoming=is_array($b['checks']??null)?$b['checks']:[];$checks=[];$missing=[];
    foreach($keys as $k){if(!array_key_exists($k,$incoming)){$missing[]=$k;continue;} $v=$incoming[$k];if(!is_array($v)||!array_key_exists('value',$v)||!in_array($v['value'],[true,false,1,0,'1','0'],true)||(!is_scalar($v['note']??'')&&($v['note']??null)!==null))pva_fail('مقدار چک‌لیست نامعتبر است: '.$k,422);$checks[$k]=['value'=>in_array($v['value'],[true,1,'1'],true),'note'=>pva_norm($v['note']??'')];}
    if($missing)pva_fail('همه موارد چک‌لیست باید تعیین تکلیف شوند: '.implode(', ',$missing));
    $decision=$b['approved']??null;if(!in_array($decision,[true,false,1,0,'1','0'],true))pva_fail('نتیجه چک‌لیست نامعتبر است',422);$approved=in_array($decision,[true,1,'1'],true);if($approved&&in_array(false,array_column($checks,'value'),true))pva_fail('برای تأیید نهایی تمام موارد چک‌لیست باید تأیید شوند',422);
    if($approved){$photoKeys=array_flip(pva_photo_keys((string)$asset['asset_type']));$have=array_flip(array_column(Db::all('SELECT photo_key FROM personnel_vehicle_asset_photos WHERE asset_id=?',[$id]),'photo_key'));$photoMissing=array_keys(array_diff_key($photoKeys,$have));if($photoMissing)pva_fail('برای تأیید نهایی همه تصاویر مدارک باید ثبت شده باشند.');}
    $status=$approved?'verified':'needs_correction';$note=pva_norm($b['note']??'');
    Db::pdo()->beginTransaction();try{
      foreach($checks as $k=>$v)Db::query("INSERT INTO personnel_vehicle_asset_checks(asset_id,checker_id,check_key,check_value,note) VALUES(?,?,?,?,?) ON DUPLICATE KEY UPDATE check_value=VALUES(check_value),note=VALUES(note),updated_at=CURRENT_TIMESTAMP",[$id,$u['id'],$k,$v['value']?1:0,$v['note']]);
      if(pva_column_exists('personnel_vehicle_checklist_history','checks_json')){Db::query("INSERT INTO personnel_vehicle_checklist_history(asset_id,checker_id,result,note,checks_json,checked_at) VALUES(?,?,?,?,?,NOW())",[$id,$u['id'],$status,$note,json_encode($checks,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]);}else{Db::query("INSERT INTO personnel_vehicle_checklist_history(asset_id,checker_id,result,note,checked_at) VALUES(?,?,?,?,NOW())",[$id,$u['id'],$status,$note]);}
      Db::query('UPDATE personnel_vehicle_assets SET status=?,verified_by=?,verified_at=NOW(),checklist_note=? WHERE id=?',[$status,$u['id'],$note,$id]);
      Db::pdo()->commit();
    }catch(Throwable $e){if(Db::pdo()->inTransaction())Db::pdo()->rollBack();throw $e;}
    pva_json(['ok'=>true,'status'=>$status,'checked_at'=>date('Y-m-d H:i:s')]);
  }
  if($op==='export'){
    if(!pva_admin_allowed($u))pva_fail('دسترسی مدیریتی لازم است',403);
    $rows=Db::all("SELECT a.*,u.first_name,u.last_name,u.username,u.phone,u.national_code,r.title role_title FROM personnel_vehicle_assets a JOIN users u ON u.id=a.user_id AND u.is_active=1 LEFT JOIN roles r ON r.id=u.role_id ORDER BY u.last_name,u.first_name,a.asset_type");
    $sheets=[];
    foreach(['car'=>'خودروها','motorcycle'=>'موتورسیکلت‌ها'] as $kind=>$sheetName){
      $assets=array_values(array_filter($rows,static fn($r)=>(string)$r['asset_type']===$kind));
      $photoKeys=pva_photo_keys($kind);
      $head=['ردیف','شناسه پرونده','نام','نام خانوادگی','نام کاربری','سمت','شماره همراه','کد ملی','پلاک','نوع وسیله','نوع خودرو','سوخت','رنگ','سال ساخت','شماره شاسی/تنه','شماره موتور','VIN','سیستم موتور','تیپ موتور','کاربری موتور','سیلندر','شماره گواهینامه','صدور گواهینامه','انقضای گواهینامه','شماره بیمه','شرکت بیمه','صدور بیمه','انقضای بیمه','شماره معاینه فنی','صدور معاینه','انقضای معاینه','چراغگردان ثابت','چراغگردان متحرک','گرمایش','سرمایش','آمپلی‌فایر','وضعیت بررسی','تعداد بررسی‌ها','اولین تاریخ چک‌لیست','آخرین تاریخ چک‌لیست','تاریخچه چک‌لیست','یادداشت بررسی'];
      foreach($photoKeys as $key)$head[]='تصویر '.$key;
      $x=new XlsxWriter($head);
      $x->setProfessionalStyle(true);
      $x->setFontName('Vazirmatn');
      $x->setReportHeading('سامانه خطیار | گزارش چک‌لیست '.$sheetName,
        'اطلاعات پرسنل، مشخصات وسیله، مدارک، تجهیزات و سوابق بررسی | تاریخ تهیه: '.pva_excel_jdate(date('Y-m-d H:i:s')),
        'تعداد پرونده‌های '.$sheetName.': '.pva_excel_fa(count($assets)).' | گزارش مدیریتی سازمانی');
      foreach($head as $idx=>$label){
        $width=preg_match('/تاریخچه|یادداشت|نام خانوادگی|شماره شاسی|بازرس/u',$label)?28:
               (preg_match('/تاریخ|پلاک|سمت|بیمه|گواهینامه|تصویر/u',$label)?21:16);
        $x->setColWidth($idx,$width);
        $x->setTextCol($idx);
      }
      $x->setColWidth(0,9);
      $x->setColWidth(8,24);
      foreach($assets as $index=>$r){
        $history=pva_history((int)$r['id']);
        $dates=array_column($history,'checked_at'); // DESC by checked_at
        $first=$dates?end($dates):'';
        $last=$dates?$dates[0]:'';
        $historyText=[];
        foreach($history as $entry){
          $historyText[]=pva_excel_jdate($entry['checked_at']??'').' - '.pva_excel_status($entry['result']??'').' - '.($entry['checker_name']??'');
        }
        $cells=[
          $index+1,$r['id'],$r['first_name'],$r['last_name'],$r['username'],$r['role_title'],$r['phone'],$r['national_code'],
          pva_plate($r),$kind==='car'?'خودرو':'موتورسیکلت',$r['vehicle_type'],$r['fuel_type'],$r['color'],$r['model_year'],
          $r['chassis_number'],$r['engine_number'],$r['vin'],$r['motorcycle_system'],$r['motorcycle_type'],
          $r['motorcycle_usage'],$r['cylinders'],$r['license_number'],pva_excel_jdate($r['license_issue_date']),
          pva_excel_jdate($r['license_expiry_date']),$r['insurance_number'],$r['insurance_company'],
          pva_excel_jdate($r['insurance_issue_date']),pva_excel_jdate($r['insurance_expiry_date']),
          $r['technical_inspection_number'],pva_excel_jdate($r['technical_inspection_issue_date']),
          pva_excel_jdate($r['technical_inspection_expiry_date']),
          ((int)$r['fixed_beacon']?'بله':'خیر'),((int)$r['mobile_beacon']?'بله':'خیر'),
          ((int)$r['heating_ok']?'بله':'خیر'),((int)$r['cooling_ok']?'بله':'خیر'),
          ((int)$r['amplifier']?'بله':'خیر'),pva_excel_status($r['status']),
          count($history),pva_excel_jdate($first),pva_excel_jdate($last),
          implode(' | ',$historyText),$r['checklist_note']??''
        ];
        $photos=Db::all('SELECT photo_key,data_uri FROM personnel_vehicle_asset_photos WHERE asset_id=? ORDER BY id',[$r['id']]);
        $by=[];foreach($photos as $photo)$by[(string)$photo['photo_key']]=$photo;
        $start=count($cells);foreach($photoKeys as $_)$cells[]='';
        $cells=array_map(static fn($v)=>pva_excel_fa($v),$cells);
        $row=$x->addRow($cells);
        foreach($photoKeys as $i=>$key){
          $bytes=pva_image_bytes(pva_photo_display_value($by[$key]['data_uri']??''));
          if($bytes!=='')$x->setImage($row,$start+$i,$bytes,100);
        }
      }
      $sheets[$kind]=$x;
    }
    XlsxWriter::outputTwoSheets($sheets['car'],$sheets['motorcycle'],'چک_لیست_خودرو_و_موتورسیکلت.xlsx','خودروها','موتورسیکلت‌ها');
  }

  pva_fail('عملیات نامعتبر',404);
}catch(Throwable $e){error_log('personnel-vehicle-assets: '.$e->getMessage().' @ '.$e->getFile().':'.$e->getLine());pva_fail('خطای داخلی: '.get_class($e).': '.$e->getMessage().' (فایل: '.basename($e->getFile()).' خط '.$e->getLine().')',500);}
