<?php
/**
 * مدیریت ذخیرهٔ فیزیکی تصاویر روی هاست (به‌جای base64 در دیتابیس).
 * - دریافت base64 یا فایل آپلودی، فشرده‌سازی، ذخیره در public/uploads/{type}/
 * - بازگرداندن مسیر نسبی برای ذخیره در ستون *_path
 * - سرو امن تصویر از طریق مسیر نسبی
 *
 * اگر افزونهٔ GD نباشد، تصویر بدون فشرده‌سازی ذخیره می‌شود (بدون خطا).
 */
class Media {
  const MAX_IMAGE_BYTES = 12582912; // 12MB ورودی؛ خروجی همیشه JPEG فشرده است

  /** تنظیمات سراسری تصویر از پنل سایت. مقادیر صریح فقط سقف محلی هستند. */
  static function configured($maxW = 1280, $quality = 70) {
    try {
      if (class_exists('Db')) {
        $rq = Db::one("SELECT value FROM app_settings WHERE `key`='image_quality'");
        $rw = Db::one("SELECT value FROM app_settings WHERE `key`='image_max_width'");
        $q = $rq ? json_decode($rq['value'], true) : null;
        $w = $rw ? json_decode($rw['value'], true) : null;
        if (is_numeric($q)) $quality = (int)$q;
        if (is_numeric($w)) $maxW = (int)$w;
      }
    } catch (\Throwable $e) {}
    return [max(240, min(4096, (int)$maxW)), max(10, min(95, (int)$quality))];
  }
  static function configuredHeight($default = 1920) {
    try {
      if (class_exists('Db')) {
        $r=Db::one("SELECT value FROM app_settings WHERE `key`='image_max_height'");
        $v=$r?json_decode($r['value'],true):null;
        if(is_numeric($v))$default=(int)$v;
      }
    } catch (\Throwable $e) {}
    return max(240,min(4096,(int)$default));
  }

  static function assertSafeType($raw) {
    if (!is_string($raw) || strlen($raw) < 32 || strlen($raw) > self::MAX_IMAGE_BYTES) return false;
    $ext = self::extFromBytes($raw);
    if (!in_array($ext, ['jpg','png','webp','gif'], true)) return false;
    if (function_exists('getimagesizefromstring') && @getimagesizefromstring($raw) === false) return false;
    return true;
  }
  // ریشهٔ ذخیرهٔ فایل‌ها: کنار همین پوشه، داخل public/uploads
  static function baseDir() {
    $d = __DIR__ . '/../public/uploads';
    if (!is_dir($d)) @mkdir($d, 0755, true);
    return $d;
  }

  /**
   * ذخیرهٔ یک تصویر base64 (data URI یا رشتهٔ خام base64) به‌صورت فایل فیزیکی.
   * $type: زیرپوشه (مثل reports, notices, checklists, visits, selfies, covert, users)
   * $maxW: حداکثر عرض برای فشرده‌سازی (px). 0 = بدون تغییر اندازه
   * $quality: کیفیت JPEG (0..100)
   * خروجی: مسیر نسبی مثل "uploads/reports/2026/06/abc123.jpg" یا null در صورت خطا
   */
  static function saveBase64($b64, $type, $maxW = 1280, $quality = 70) {
    // The binary envelope has already been validated by Http::body. If the
    // uploaded JPG fits the configured dimensions, retain the mobile-encoded
    // bytes instead of decoding and recompressing on the shared host. Legacy
    // or oversized images still follow the existing defensive GD pipeline.
    if($b64 instanceof KhatyarUploadedJpeg){
      $file=$b64->file();
      [$allowedW,$allowedQuality]=self::configured($maxW,$quality);
      $allowedH=self::configuredHeight(1920);
      $dim=@getimagesize((string)($file['tmp_name']??''));
      if(is_array($dim)&&($dim[2]??0)===IMAGETYPE_JPEG&&$dim[0]>=32&&$dim[1]>=32
          &&$dim[0]<=$allowedW&&$dim[1]<=$allowedH){
        return self::saveValidatedJpegUpload($file,$type);
      }
      return self::saveUploadedFile($file,$type,$maxW,$quality);
    }
    [$maxW, $quality] = self::configured($maxW, $quality);
    if (!$b64 || !is_string($b64)) return null;
    // جدا کردن هدر data URI
    $data = $b64;
    if (strpos($b64, 'base64,') !== false) {
      $data = substr($b64, strpos($b64, 'base64,') + 7);
    }
    $raw = base64_decode($data, true);
    if ($raw === false || !self::assertSafeType($raw)) return null;

    if(!preg_match('/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/D',(string)$type))return null;
    $sub=$type.'/'.date('Y').'/'.date('m');
    $dir=self::baseDir().'/'.$sub;
    $name=bin2hex(random_bytes(12)).'.jpg';
    $file=$dir.'/'.$name;
    // Keep old JSON data-URI callers isolated, but persist the decoded bytes
    // through the same bounded atomic JPEG encoder as binary uploads.
    require_once __DIR__.'/LineImageCompressor.php';
    $saved=LineImageCompressor::fromBinary($raw,$file,[
      'max_width'=>$maxW>0?(int)$maxW:4096,
      'max_height'=>self::configuredHeight(1920),
      'quality'=>$quality
    ]);
    return $saved?'uploads/'.$sub.'/'.$name:null;
  }

  /** ذخیرهٔ سند PDF ارسالی به‌صورت فایل فیزیکی امن. */
  static function saveDocumentBase64($b64, $type='reports', $ext='pdf', $maxBytes=15728640) {
    if (!$b64 || !is_string($b64)) return null;
    $data = $b64;
    if (strpos($b64, 'base64,') !== false) $data = substr($b64, strpos($b64, 'base64,') + 7);
    $raw = base64_decode($data, true);
    if ($raw === false || strlen($raw) < 5 || strlen($raw) > $maxBytes) return null;
    if ($ext === 'pdf' && strpos($raw, '%PDF-') !== 0) return null;
    $sub = $type . '/' . date('Y') . '/' . date('m');
    $dir = self::baseDir() . '/' . $sub;
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    $name = bin2hex(random_bytes(12));
    $rel = 'uploads/' . $sub . '/' . $name . '.' . $ext;
    $full = self::baseDir() . '/' . $sub . '/' . $name . '.' . $ext;
    if (@file_put_contents($full, $raw) === false) return null;
    return $rel;
  }

  // تشخیص پسوند از بایت‌های ابتدایی
  static function extFromBytes($raw) {
    $sig = substr($raw, 0, 4);
    if (strpos($raw, "\xFF\xD8\xFF") === 0) return 'jpg';
    if (substr($raw, 0, 8) === "\x89PNG\r\n\x1a\n") return 'png';
    if (substr($raw, 0, 4) === 'RIFF' && substr($raw, 8, 4) === 'WEBP') return 'webp';
    if (substr($raw, 0, 3) === 'GIF') return 'gif';
    return 'jpg';
  }

  // مسیر کامل فایل از مسیر نسبی
  static function fullPath($rel) {
    if (!is_string($rel) || $rel === '') return null;
    $rel = ltrim($rel, '/');
    if (!str_starts_with($rel, 'uploads/') || str_contains($rel, "\x00") || str_contains($rel, chr(92))) return null;
    $root = realpath(self::baseDir());
    if (!$root || !is_dir($root)) return null;
    $parts = explode('/', substr($rel, strlen('uploads/')));
    if (!$parts) return null;
    $current = $root;
    foreach ($parts as $part) {
      // Reject traversal, ambiguous separators and symlinked parents. Legacy
      // Unicode media filenames remain allowed while confinement is enforced.
      if ($part === '' || $part === '.' || $part === '..' || str_contains($part, '..')) return null;
      $current .= DIRECTORY_SEPARATOR . $part;
      if (is_link($current)) return null;
      if (file_exists($current)) {
        $resolved = realpath($current);
        if (!$resolved || !str_starts_with($resolved, $root . DIRECTORY_SEPARATOR)) return null;
      }
    }
    return $current;
  }

  // حذف فایل فیزیکی
  static function delete($rel) {
    $f = self::fullPath($rel);
    if ($f && is_file($f)) @unlink($f);
  }

  /**
   * Persist a JPEG already resized/compressed on the mobile device. Do not
   * decode and recompress it on the shared PHP host. The caller must pass an
   * authenticated, validated multipart upload.
   */
  // Remove EXIF/XMP/IPTC/comments without altering entropy-coded pixels.
  // Parse markers between progressive scans as well as the initial header.
  static function stripJpegMetadata(string $raw): ?string {
    $length=strlen($raw);
    if($length<4||substr($raw,0,2)!=="\xFF\xD8")return null;
    $out=substr($raw,0,2);$i=2;$scan=false;
    while($i<$length){
      if($scan){
        $start=$i;
        while(($pos=strpos($raw,"\xFF",$i))!==false){
          $j=$pos+1;
          while($j<$length&&ord($raw[$j])===255)$j++;
          if($j>=$length)return null;
          $marker=ord($raw[$j]);
          if($marker===0||($marker>=208&&$marker<=215)){$i=$j+1;continue;}
          $out.=substr($raw,$start,$pos-$start);$i=$pos;$scan=false;break;
        }
        if($scan)return null;
      }
      $start=$i;
      if(ord($raw[$i])!==255)return null;
      while($i<$length&&ord($raw[$i])===255)$i++;
      if($i>=$length)return null;
      $marker=ord($raw[$i++]);
      if($marker===217)return $i===$length?$out.substr($raw,$start,$i-$start):null;
      if($marker===0||$marker===216||$marker===1||($marker>=208&&$marker<=215))return null;
      if($i+2>$length)return null;
      $size=unpack('n',substr($raw,$i,2))[1];
      if($size<2||$i+$size>$length)return null;
      $end=$i+$size;
      if(!in_array($marker,[225,237,254],true))$out.=substr($raw,$start,$end-$start);
      $i=$end;
      if($marker===218)$scan=true;
    }
    return null;
  }
  static function saveValidatedJpegUpload($file, $type='presence') {
    if (!is_array($file) || (int)($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) return null;
    $tmp=(string)($file['tmp_name'] ?? '');
    $size=(int)($file['size'] ?? 0);
    if (!$tmp || !is_uploaded_file($tmp) || $size<1 || $size>120*1024) return null;
    if ((new finfo(FILEINFO_MIME_TYPE))->file($tmp) !== 'image/jpeg') return null;
    $dim=@getimagesize($tmp);
    if (!is_array($dim) || ($dim[2]??0)!==IMAGETYPE_JPEG
        || $dim[0]<32 || $dim[1]<32 || $dim[0]>4096 || $dim[1]>4096) return null;
    if (!preg_match('/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/D',$type))return null;
    $sub=$type.'/'.date('Y').'/'.date('m');
    $dir=self::baseDir().'/'.$sub;
    if(!is_dir($dir) && !@mkdir($dir,0755,true) && !is_dir($dir))return null;
    $name=bin2hex(random_bytes(12)).'.jpg';
    $full=$dir.'/'.$name;
    $raw=@file_get_contents($tmp);
    if($raw===false||strlen($raw)!==$size)return null;
    // Mobile captures are expected to be orientation-normalized. Do not
    // silently rotate visual evidence by dropping a non-normal orientation.
    if(str_contains($raw,"Exif\x00\x00")){
      if(!function_exists('exif_read_data'))return null;
      $exif=@exif_read_data($tmp);
      if(!is_array($exif)||(int)($exif['Orientation']??1)!==1)return null;
    }
    $normalized=self::stripJpegMetadata($raw);
    if($normalized===null)return null;
    $expected=hash('sha256',$normalized);
    $partial=$full.'.partial';
    if(@file_put_contents($partial,$normalized,LOCK_EX)!==strlen($normalized)||
      !hash_equals($expected,(string)@hash_file('sha256',$partial))||
      !@rename($partial,$full)){@unlink($partial);return null;}
    if(!hash_equals($expected,(string)@hash_file('sha256',$full))){@unlink($full);return null;}
    @chmod($full,0644);
    return 'uploads/'.$sub.'/'.$name;
  }

  /**
   * ذخیرهٔ فایل آپلودشده (از $_FILES) — بدون تبدیل base64.
   * برای آپلود مستقیم از موبایل (multipart/form-data).
   * @param array $file  یک عنصر از $_FILES
   * @param string $type  نوع (notices, reports, ...)
   * @param int $maxW     حداکثر عرض (برای فشرده‌سازی با GD)
   * @param int $quality  کیفیت JPEG
   */
  static function saveUploadedFile($file, $type, $maxW = 1280, $quality = 80) {
    [$maxW, $quality] = self::configured($maxW, $quality);
    if (!$file || ($file['error'] ?? 1) !== 0 || empty($file['tmp_name'])) return null;
    $raw = @file_get_contents($file['tmp_name']);
    if ($raw === false || !self::assertSafeType($raw)) return null;

    if(!preg_match('/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/D',(string)$type))return null;
    $sub=$type.'/'.date('Y').'/'.date('m');
    $dir=self::baseDir().'/'.$sub;
    $name=bin2hex(random_bytes(12)).'.jpg';
    $file=$dir.'/'.$name;
    require_once __DIR__.'/LineImageCompressor.php';
    $saved=LineImageCompressor::fromBinary($raw,$file,[
      'max_width'=>$maxW>0?(int)$maxW:4096,
      'max_height'=>self::configuredHeight(1920),
      'quality'=>$quality
    ]);
    return $saved?'uploads/'.$sub.'/'.$name:null;
  }

  /** Atomic, size-bounded JPEG thumbnail for authenticated media. */
  static function makeThumbnail($rel, $type = 'thumbs') {
    if(!preg_match('/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/D',(string)$type))return null;
    $src=self::fullPath($rel);
    if(!$src||!is_file($src))return null;
    try{
      $raw=@file_get_contents($src);
      if(!is_string($raw)||$raw==='')return null;
      $size=320;$quality=70;
      try{
        if(class_exists('Db')){
          $rs=Db::one("SELECT value FROM app_settings WHERE `key`='thumbnail_size'");
          $rq=Db::one("SELECT value FROM app_settings WHERE `key`='thumbnail_quality'");
          $s=$rs?json_decode($rs['value'],true):null;
          $q=$rq?json_decode($rq['value'],true):null;
          if(is_numeric($s))$size=max(120,min(800,(int)$s));
          if(is_numeric($q))$quality=max(30,min(90,(int)$q));
        }
      }catch(\Throwable $e){}
      $sub=$type.'/'.date('Y').'/'.date('m');
      $name=bin2hex(random_bytes(12)).'_thumb.jpg';
      $full=self::baseDir().'/'.$sub.'/'.$name;
      require_once __DIR__.'/LineImageCompressor.php';
      if(!LineImageCompressor::fromBinary($raw,$full,['max_width'=>$size,'max_height'=>$size,'quality'=>$quality]))return null;
      return 'uploads/'.$sub.'/'.$name;
    }catch(\Throwable $e){return null;}
  }

  /**
   * سرو امن تصویر: مسیر نسبی را گرفته، فایل را با هدر مناسب برمی‌گرداند.
   * برای استفاده در endpoint سرو تصویر.
   */
  static function serve($rel) {
    $f = self::fullPath($rel);
    if (!$f || !is_file($f)) { http_response_code(404); echo 'not found'; exit; }
    $ext = strtolower(pathinfo($f, PATHINFO_EXTENSION));
    $mime = ['jpg'=>'image/jpeg','jpeg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp','gif'=>'image/gif','pdf'=>'application/pdf'][$ext] ?? 'application/octet-stream';
    header('X-Content-Type-Options: nosniff');
    header('Content-Disposition: inline; filename="file.' . $ext . '"');
    header('Content-Type: ' . $mime);
    // Authorization is resolved by the calling route before serving or revalidating.
    // Private media must revalidate after access changes, never use a shared cache.
    header('Cache-Control: private, no-cache, must-revalidate');
    header('Vary: Authorization, X-Access-Token, Cookie');
    $modified=@filemtime($f);
    $digest=@hash_file('sha256',$f);
    if(is_string($digest)){
      $etag='"'.$digest.'"';
      header('ETag: '.$etag);
      $match=(string)($_SERVER['HTTP_IF_NONE_MATCH']??'');
      if(strlen($match)<=4096&&(in_array($etag,array_map('trim',explode(',',$match)),true)||$match==='*')){
        http_response_code(304);exit;
      }
    }
    if($modified!==false)header('Last-Modified: '.gmdate('D, d M Y H:i:s',$modified).' GMT');
    if(!isset($_SERVER['HTTP_IF_NONE_MATCH'])&&$modified!==false&&
       isset($_SERVER['HTTP_IF_MODIFIED_SINCE'])&&
       strlen((string)$_SERVER['HTTP_IF_MODIFIED_SINCE'])<=128){
      $since=strtotime((string)$_SERVER['HTTP_IF_MODIFIED_SINCE']);
      if($since!==false&&$since>=$modified){http_response_code(304);exit;}
    }
    header('Content-Length: ' . filesize($f));
    if(strtoupper((string)($_SERVER['REQUEST_METHOD']??'GET'))!=='HEAD')readfile($f);
    exit;
  }
}


// Retention v2: bounded selection, durable delete queue, and conservative path validation.
// No retention DDL is executed during ordinary API requests.
final class MediaRetention {
  private const QUEUE='media_retention_delete_queue';
  public static function inspect(string $root, string $path, ?int $cut=null): array {
    // Only generated names in managed folders, not arbitrary uploads, avatars or application files.
    if (!preg_match('~^uploads/(reports|report_thumbs|thumbs|notices|messages|checklists|forms|form_attachments|visits|presence|covert|selfies|salary_slips|company_requests)/[0-9]{4}/(?:0[1-9]|1[0-2])/(?:[a-f0-9]{24}(?:_thumb)?|req_[0-9]+_[a-zA-Z0-9_-]+_[a-f0-9]{12}_(?:original|processed|thumb))\.(?:jpg|jpeg|png|webp|gif|pdf|bin)$~D',$path)) return ['state'=>'unsafe'];
    $base=realpath($root);
    if ($base===false||!is_dir($base)) return ['state'=>'unsafe'];
    $f=$base;
    foreach(explode('/',substr($path,8)) as $part){
      $f.='/'.$part;
      if(is_link($f))return ['state'=>'unsafe'];
    }
    clearstatcache(true,$f);
    if(!file_exists($f))return ['state'=>'missing','full'=>$f];
    $real=realpath($f);
    $baseNorm=rtrim(str_replace('\\','/',$base),'/');
    $realNorm=is_string($real)?str_replace('\\','/',$real):'';
    if($real===false||!str_starts_with($realNorm,$baseNorm.'/')||!is_file($real))return ['state'=>'unsafe'];
    $mtime=@filemtime($real);$bytes=@filesize($real);
    if($mtime===false||$bytes===false)return ['state'=>'unsafe'];
    if($cut!==null&&$mtime>=$cut)return ['state'=>'recent'];
    return ['state'=>'file','full'=>$real,'mtime'=>$mtime,'bytes'=>$bytes];
  }

  private static function rows(PDO $db,string $sql,array $args=[]): array {
    $s=$db->prepare($sql);$s->execute($args);return $s->fetchAll(PDO::FETCH_ASSOC);
  }
  private static function exec(PDO $db,string $sql,array $args=[]): int {
    $s=$db->prepare($sql);$s->execute($args);return $s->rowCount();
  }
  private static function qi(string $s): string {
    if(!preg_match('/^[a-zA-Z0-9_]+$/D',$s))throw new RuntimeException('invalid_identifier');
    return chr(96).$s.chr(96);
  }
  // Never expose exception messages, SQL or private values in maintenance logs.
  private static function errorDetail(Throwable $e,string $stage): array {
    $detail=['stage'=>$stage,'type'=>get_class($e)];
    if($e instanceof PDOException){
      $code=(string)($e->errorInfo[0]??$e->getCode());
      if(preg_match('/^[A-Z0-9]{5}$/D',$code))$detail['sqlstate']=$code;
      if(isset($e->errorInfo[1])&&is_numeric($e->errorInfo[1]))$detail['driver_code']=(int)$e->errorInfo[1];
    }
    return $detail;
  }
  private static function schema(PDO $db): array {
    $out=[];
    foreach(self::rows($db,"SELECT c.TABLE_NAME,c.COLUMN_NAME,c.DATA_TYPE FROM information_schema.COLUMNS c JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME WHERE c.TABLE_SCHEMA=DATABASE() AND t.TABLE_TYPE='BASE TABLE'") as $r){
      if(preg_match('/^[a-zA-Z0-9_]+$/D',$r['TABLE_NAME'])&&preg_match('/^[a-zA-Z0-9_]+$/D',$r['COLUMN_NAME']))$out[$r['TABLE_NAME']][$r['COLUMN_NAME']]=$r['DATA_TYPE'];
    }
    return $out;
  }

  // Explicit maintenance-only, online additive indexes for the known slow
  // receipt and school inspection ownership checks. Never create indexes from an ordinary API or
  // inside a retention transaction. Fail closed if the host cannot add them
  // online; existing receipt rows and their file references are untouched.
  public static function ensureReferenceIndexes(PDO $db): array {
    $out=['ok'=>true,'indexes'=>[],'error_details'=>[]];
    $stage='reference_index_lock';$locked=false;
    try{
      if($db->inTransaction())throw new RuntimeException('maintenance_transaction_active');
      $locked=(int)(self::rows($db,"SELECT GET_LOCK('khatyar.retention.v2',0) AS acquired")[0]['acquired']??0)===1;
      if(!$locked)throw new RuntimeException('maintenance_busy');
      foreach(['company_card_payments'=>'receipt_file_path','company_request_payments'=>'receipt_file_path','school_service_inspection_photos'=>'file_path'] as $table=>$field){
        $stage='reference_index:'.$table.'.'.$field;
        $meta=self::rows($db,"SELECT c.DATA_TYPE,c.CHARACTER_MAXIMUM_LENGTH,t.ENGINE FROM information_schema.COLUMNS c JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME WHERE c.TABLE_SCHEMA=DATABASE() AND c.TABLE_NAME=? AND c.COLUMN_NAME=? AND t.TABLE_TYPE='BASE TABLE'",[$table,$field]);
        if(!$meta){$out['indexes'][$table]='absent';continue;}
        $col=$meta[0];
        if(strtolower((string)$col['ENGINE'])!=='innodb'||!in_array($col['DATA_TYPE'],['varchar','char','text','tinytext','mediumtext','longtext'],true))throw new RuntimeException('unsupported_reference_index_schema');
        $prefix=min(191,(int)$col['CHARACTER_MAXIMUM_LENGTH']);
        if($prefix<1)throw new RuntimeException('invalid_reference_index_length');
        $hasIndex=static function() use($db,$table,$field,$prefix){
          return (bool)self::rows($db,"SELECT INDEX_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=? AND SEQ_IN_INDEX=1 AND INDEX_TYPE='BTREE' AND (SUB_PART IS NULL OR SUB_PART>=?) LIMIT 1",[$table,$field,$prefix]);
        };
        if($hasIndex()){$out['indexes'][$table]='existing';continue;}
        $index=$field==='receipt_file_path'?'idx_kh_retention_receipt_path':'idx_kh_retention_file_path';
        $db->exec('ALTER TABLE '.self::qi($table).' ADD INDEX '.self::qi($index).' ('.self::qi($field).'('.$prefix.')), ALGORITHM=INPLACE, LOCK=NONE');
        if(!$hasIndex())throw new RuntimeException('reference_index_not_verified');
        $out['indexes'][$table]='created';
      }
    }catch(Throwable $e){$out['ok']=false;$out['error_details'][]=self::errorDetail($e,$stage);}
    finally{if($locked){try{self::rows($db,"SELECT RELEASE_LOCK('khatyar.retention.v2')");}catch(Throwable $ignored){}}}
    return $out;
  }

  // Batch independent ownership probes into UNION ALL statements. Every
  // conventional path/URL column still participates, including tables not
  // covered by the explicit retention policy. Binary output avoids mixing
  // collations across tables. The predicates remain indexable; no function
  // is applied to a WHERE column. Never authorize unlink from a partial scan.
  private static function referenced(PDO $db,array $schema,array $paths,float $deadline,string &$stage,array &$metrics,array $excludeRows=[]): array {
    $refs=[];$lookup=[];$fields=[];
    foreach($paths as $p){$lookup[$p]=true;$lookup['/'.$p]=true;}
    if(!$lookup)return [];
    foreach($schema as $table=>$cols){
      if(in_array($table,[self::QUEUE,'media_retention_cursor'],true))continue;
      foreach($cols as $field=>$type){
        if(!in_array($type,['varchar','char','text','mediumtext','longtext','tinytext'],true)||!preg_match('/(?:^path$|_path$|^file_url$|^image_url$|^photo_url$|^attachment_url$)/iD',$field))continue;
        // Only this specifically audited column is an HTTP URI ledger.
        if($table==='api_client_requests_v2'&&$field==='path')continue;
        $fields[]=[$table,$field];
      }
    }
    $metrics['fields_total']=count($fields);
    $keys=array_keys($lookup);
    $scan=function(array $group,array $chunk)use(&$scan,$db,$deadline,&$stage,&$metrics,&$refs,$lookup,$schema,$excludeRows):void{
      $stage='reference_batch:'.implode(',',array_map(fn($f)=>implode('.',$f),$group));
      if(microtime(true)>$deadline)throw new RuntimeException('reference_scan_budget');
      $in=implode(',',array_fill(0,count($chunk),'?'));
      $queries=[];$args=[];
      foreach($group as [$table,$field]){
        $col=self::qi($field);
        $exclude=array_values(array_unique(array_filter(array_map('intval',$excludeRows[$table]??[]),static fn($id)=>$id>0)));
        $where=$col." IN ($in)";
        if($exclude&&isset($schema[$table]['id'])){
          $excludeIn=implode(',',array_fill(0,count($exclude),'?'));
          $where.=' AND '.self::qi('id')." NOT IN ($excludeIn)";
        }
        $queries[]='SELECT DISTINCT CAST('.$col.' AS BINARY) AS media_ref FROM '.self::qi($table).' WHERE '.$where;
        array_push($args,...$chunk,...($exclude&&isset($schema[$table]['id'])?$exclude:[]));
      }
      try{
        $metrics['queries']++;
        $found=self::rows($db,implode(' UNION ALL ',$queries),$args);
      }catch(PDOException $e){
        // Split a timed-out read once per subdivision only while there is
        // time. Never ignore a single-column failure or proceed to unlink.
        if(count($group)>1&&in_array((int)($e->errorInfo[1]??0),[3024,1969,1205],true)&&microtime(true)<$deadline-2){
          $half=intdiv(count($group),2);
          $scan(array_slice($group,0,$half),$chunk);
          $scan(array_slice($group,$half),$chunk);
          return;
        }
        throw $e;
      }
      foreach($found as $r){
        $v=$r['media_ref']??null;
        if(is_string($v)&&isset($lookup[$v]))$refs[ltrim($v,'/')]=true;
      }
      $metrics['field_probes_completed']+=count($group);
    };
    foreach(array_chunk($keys,250) as $chunk){
      foreach(array_chunk($fields,8) as $group)$scan($group,$chunk);
    }
    $metrics['complete']=true;
    return $refs;
  }

  public static function run(PDO $db,string $root,bool $dryRun=false,int $limit=100,?string $only=null,bool $stageOnly=false,bool $databaseAgeAuthoritative=true): array {
    $limit=max(1,min(250,$limit));$deadline=microtime(true)+16;
    $out=['ok'=>false,'dry_run'=>$dryRun,'age_basis'=>$databaseAgeAuthoritative?'database':'database_and_file','deleted_files'=>0,'deleted_bytes'=>0,'cleared_rows'=>0,'cleared_legacy_payload_bytes'=>0,'errors'=>[],'error_details'=>[],'sections'=>[],'pending_queue'=>null,'due_queue'=>null,'deferred_shared'=>0,'deferred_files'=>0,'reference_scan'=>['fields_total'=>0,'field_probes_completed'=>0,'queries'=>0,'complete'=>false],'bounded'=>true];
    $lock=false;$stage='root';
    try{
      if(realpath($root)===false||!is_dir($root))throw new RuntimeException('media_root_missing');
      $stage='lock';
      $lock=(int)(self::rows($db,"SELECT GET_LOCK('khatyar.retention.v2',0) AS acquired")[0]['acquired']??0)===1;
      if(!$lock){$out['errors'][]='cleanup_already_running';return $out;}
      $stage='schema';
      $schema=self::schema($db);
      $stage='settings';
      $settings=[];
      foreach(self::rows($db,"SELECT `key`,value FROM app_settings WHERE `key` IN ('attachment_retention_days','form_attachment_retention_days','official_visit_retention_days','presence_retention_days','covert_selfie_retention_days','salary_slip_retention_days','company_request_retention_days')") as $r){
        $v=json_decode($r['value'],true);if(is_numeric($v))$settings[$r['key']]=max(0,(int)$v);
      }
      $att=$settings['attachment_retention_days']??0;$form=$settings['form_attachment_retention_days']??0;$pres=$settings['presence_retention_days']??0;
      $cfg=[
        'reports'=>[$att,'created_at',['attachment_path'],['attachment_data'],'clear'],
        'report_attachments'=>[$att,'created_at',['file_path','thumbnail_path'],[],'delete'],
        'notices'=>[$att,'created_at',['attachment_path'],['attachment_data'],'clear'],
        'messages'=>[$att,'created_at',['attachment_path'],['attachment_data'],'clear'],
        'checklist_submissions'=>[$form,'created_at',['photo_path'],['photo_data'],'clear'],
        'official_visits'=>[$settings['official_visit_retention_days']??$form,'created_at',['photo_path'],['photo_data'],'tombstone'],
        'form_submissions'=>[$form,'created_at',['attachment_path'],['attachment_data'],'clear'],
        'presence_checks'=>[$pres,'captured_at',['selfie_path','vehicles_photo_path'],['selfie','vehicles_photo'],'clear'],
        'covert_selfies'=>[($settings['covert_selfie_retention_days']??0)>0?$settings['covert_selfie_retention_days']:$pres,'created_at',['photo_path'],['photo_data'],'delete'],
        'user_salary_slips'=>[$settings['salary_slip_retention_days']??0,'created_at',['file_path'],[],'delete'],
        'company_request_files'=>[$settings['company_request_retention_days']??0,'created_at',['file_path','original_path','processed_path','thumbnail_path'],[],'delete'],
      ];
      if(!$dryRun){
        // Avoid DDL and metadata lock acquisition on every batch.
        $stage='queue_schema';
        if(!isset($schema[self::QUEUE]))$db->exec("CREATE TABLE IF NOT EXISTS media_retention_delete_queue (path_hash CHAR(64) NOT NULL PRIMARY KEY, relative_path VARCHAR(512) NOT NULL, expected_mtime BIGINT NULL, expected_bytes BIGINT NULL, next_attempt_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX idx_retention_due(next_attempt_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
        $stage='cursor_schema';
        if(!isset($schema['media_retention_cursor']))$db->exec("CREATE TABLE IF NOT EXISTS media_retention_cursor (section_name VARCHAR(64) NOT NULL PRIMARY KEY, last_id BIGINT NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
      }
      foreach($cfg as $table=>[$days,$date,$paths,$data,$mode]){
        if($only!==null&&$only!==$table)continue;
        $stage='select:'.$table;
        $section=['days'=>$days,'candidates'=>0,'rows'=>0,'files'=>0,'candidate_bytes'=>0,'candidate_legacy_payload_bytes'=>0,'cleared_legacy_payload_bytes'=>0,'deferred'=>0,'scanned_ids'=>0];
        $out['sections'][$table]=$section;
        if($days<=0){$out['sections'][$table]['disabled']=true;continue;}
        if(microtime(true)>$deadline-4){$out['sections'][$table]['time_budget']=true;continue;}
        $company=$table==='company_request_files';
        if(!isset($schema[$table]['id'])||(!$company&&!isset($schema[$table][$date]))||($company&&(!isset($schema['company_requests']['created_at'])||!isset($schema[$table]['request_id'])))){
          $out['sections'][$table]['schema_unavailable']=true;continue;
        }
        $paths=array_values(array_filter($paths,fn($c)=>isset($schema[$table][$c])));
        $data=array_values(array_filter($data,fn($c)=>isset($schema[$table][$c])));
        if(!$paths&&!$data){$out['sections'][$table]['no_media_columns']=true;continue;}
        $terms=[];foreach(array_merge($paths,$data) as $c){$q=self::qi($c);$terms[]="(f.$q IS NOT NULL AND f.$q<>''".($mode==='tombstone'&&$c==='photo_path'?" AND f.$q<>'expired:retention'":'').")";}
        $fields=['f.id'];foreach($paths as $p)$fields[]='f.'.self::qi($p);
        // Measure bytes of legacy payloads cleared by retention without
        // selecting the base64 or other private content into PHP memory.
        $lengths=array_map(fn($c)=>'COALESCE(OCTET_LENGTH(f.'.self::qi($c).'),0)',$data);
        $fields[]=($lengths?implode('+',$lengths):'0').' AS legacy_payload_bytes';
        $from=self::qi($table).' f'.($company?' JOIN company_requests r ON r.id=f.request_id':'');
        $dateExpr=$company?'r.created_at':'f.'.self::qi($date);
        $cursor=($dryRun&&!isset($schema['media_retention_cursor']))?0:(int)(self::rows($db,"SELECT last_id FROM media_retention_cursor WHERE section_name=?",[$table])[0]['last_id']??0);
        $section['start_cursor']=$cursor;
        // LIMIT on a filtered query does not bound the number of rows examined.
        // First obtain a small primary-key window, then evaluate eligibility
        // only inside that window. The cursor advances even on empty matches.
        $windowSize=max(100,min(1000,$limit*10));
        if(!$dryRun)$db->beginTransaction();
        try{
          $ids=self::rows($db,'SELECT id FROM '.self::qi($table).' WHERE id>? ORDER BY id LIMIT '.$windowSize,[$cursor]);
          $section['scanned_ids']=count($ids);
          $upper=$ids?(int)$ids[count($ids)-1]['id']:$cursor;
          $sql='SELECT '.implode(',',$fields)." FROM $from WHERE f.id>? AND f.id<=? AND $dateExpr < DATE_SUB(NOW(),INTERVAL ".(int)$days." DAY) AND (".implode(' OR ',$terms).') ORDER BY f.id LIMIT '.$limit;
          $rows=$ids?self::rows($db,$sql.($dryRun?'':' FOR UPDATE'),[$cursor,$upper]):[];
          $stage='stage:'.$table;
          $section['candidates']=count($rows);$cut=time()-$days*86400;$last=$cursor;
          $dryRefs=[];
          if($dryRun&&$rows){
            $dryPaths=[];$dryExcludeIds=[];
            foreach($rows as $candidate){
              $candidateValid=true;
              foreach($paths as $col){
                $candidatePath=ltrim((string)($candidate[$col]??''),'/');
                if($candidatePath===''||$candidatePath==='expired:retention')continue;
                $candidateInfo=self::inspect($root,$candidatePath,$databaseAgeAuthoritative?null:$cut);
                if(!in_array($candidateInfo['state'],['file','missing'],true)){$candidateValid=false;continue;}
                $dryPaths[$candidatePath]=true;
              }
              if($candidateValid)$dryExcludeIds[]=(int)$candidate['id'];
            }
            if($dryPaths)$dryRefs=self::referenced($db,$schema,array_keys($dryPaths),$deadline-1,$stage,$out['reference_scan'],[$table=>$dryExcludeIds]);
          }
          foreach($rows as $r){
            if(microtime(true)>$deadline-3){$section['time_budget']=true;break;}
            $last=(int)$r['id'];$found=[];$valid=true;
            foreach($paths as $col){
              $v=(string)($r[$col]??'');if($v===''||$v==='expired:retention')continue;
              $path=ltrim($v,'/');$info=self::inspect($root,$path,$databaseAgeAuthoritative?null:$cut);
              if(!in_array($info['state'],['file','missing'],true)){$valid=false;break;}
              $found[$path]=$info;
            }
            if(!$valid){$section['deferred']++;continue;}
            if($dryRun&&array_intersect_key($found,$dryRefs)){$section['deferred']++;continue;}
            $legacyBytes=(int)($r['legacy_payload_bytes']??0);
            $section['candidate_legacy_payload_bytes']+=$legacyBytes;
            foreach($found as $path=>$info){
              if($info['state']==='file'){$section['files']++;$section['candidate_bytes']+=$info['bytes'];}
              if(!$dryRun)self::exec($db,"INSERT IGNORE INTO media_retention_delete_queue(path_hash,relative_path,expected_mtime,expected_bytes) VALUES(?,?,?,?)",[hash('sha256',$path),$path,$info['mtime']??null,$info['bytes']??null]);
            }
            if($dryRun){$section['rows']++;continue;}
            if($mode==='delete')$changed=self::exec($db,'DELETE FROM '.self::qi($table).' WHERE id=?',[$r['id']]);
            else{
              $sets=[];foreach(array_merge($paths,$data) as $c)$sets[]=self::qi($c).($mode==='tombstone'&&$c==='photo_path'?"='expired:retention'":'=NULL');
              $changed=self::exec($db,'UPDATE '.self::qi($table).' SET '.implode(',',$sets).' WHERE id=?',[$r['id']]);
            }
            $section['rows']+=$changed;
            if($changed===1)$section['cleared_legacy_payload_bytes']+=$legacyBytes;
          }
          if(!$dryRun){
            $stage='commit:'.$table;
            // On a full candidate batch or deadline, revisit the remainder.
            // Otherwise the complete ID window has been considered. Reset
            // only at the end of the table, not on a sparse/empty window.
            $next=!$ids?0:(!empty($section['time_budget'])||count($rows)>=$limit?$last:$upper);
            self::exec($db,"INSERT INTO media_retention_cursor(section_name,last_id) VALUES(?,?) ON DUPLICATE KEY UPDATE last_id=VALUES(last_id)",[$table,$next]);
            $section['next_cursor']=$next;
            $db->commit();$out['cleared_rows']+=$section['rows'];$out['cleared_legacy_payload_bytes']+=$section['cleared_legacy_payload_bytes'];
          }
        }catch(Throwable $e){if(!$dryRun&&$db->inTransaction())$db->rollBack();$section['rows']=0;$section['cleared_legacy_payload_bytes']=0;$out['errors'][]=$table.':'.get_class($e);$out['error_details'][]=self::errorDetail($e,$stage);}
        $out['sections'][$table]=$section;
      }
      if(!$dryRun&&!$stageOnly&&microtime(true)<$deadline-2){
        $stage='queue_read';
        $queue=self::rows($db,"SELECT path_hash,relative_path,expected_mtime,expected_bytes FROM media_retention_delete_queue WHERE next_attempt_at<=NOW() ORDER BY next_attempt_at,path_hash LIMIT ".min(250,$limit*2));
        // A timed-out ownership check must never authorize deletion.
        // Report the exact stage/driver code and leave the committed queue intact.
        $refs=self::referenced($db,$schema,array_column($queue,'relative_path'),$deadline-1,$stage,$out['reference_scan']);
        $stage='queue_unlink';
        foreach($queue as $row){
          if(microtime(true)>$deadline)break;
          $p=$row['relative_path'];$h=$row['path_hash'];
          if(isset($refs[$p])){$out['deferred_shared']++;self::exec($db,"UPDATE media_retention_delete_queue SET next_attempt_at=DATE_ADD(NOW(),INTERVAL 1 DAY) WHERE path_hash=?",[$h]);continue;}
          $info=self::inspect($root,$p);
          if($info['state']==='missing'){self::exec($db,"DELETE FROM media_retention_delete_queue WHERE path_hash=?",[$h]);continue;}
          if($info['state']!=='file'||$row['expected_mtime']===null||(int)$row['expected_mtime']!==$info['mtime']||(int)$row['expected_bytes']!==$info['bytes']||!@unlink($info['full'])){
            $out['deferred_files']++;self::exec($db,"UPDATE media_retention_delete_queue SET next_attempt_at=DATE_ADD(NOW(),INTERVAL 1 DAY) WHERE path_hash=?",[$h]);continue;
          }
          clearstatcache(true,$info['full']);
          if(file_exists($info['full'])){$out['deferred_files']++;continue;}
          $out['deleted_files']++;$out['deleted_bytes']+=$info['bytes'];
          self::exec($db,"DELETE FROM media_retention_delete_queue WHERE path_hash=?",[$h]);
        }
      }
      $stage='queue_count';
      if(!$dryRun){
        $counts=self::rows($db,"SELECT COUNT(*) n,COALESCE(SUM(next_attempt_at<=NOW()),0) due FROM media_retention_delete_queue")[0];
        $out['pending_queue']=(int)$counts['n'];$out['due_queue']=(int)$counts['due'];
      }
      $out['ok']=!$out['errors'];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();$out['errors'][]=in_array($e->getMessage(),['media_root_missing','reference_scan_budget','invalid_identifier'],true)?$e->getMessage():get_class($e);$out['error_details'][]=self::errorDetail($e,$stage);}
    finally{if($lock){try{self::rows($db,"SELECT RELEASE_LOCK('khatyar.retention.v2')");}catch(Throwable $ignored){}}}
    return $out;
  }
}


/** Bounded migration of historical image columns. No schema changes or data deletion
 * until a complete, verified JPEG exists and a compare-and-swap UPDATE succeeds. */
final class LegacyImageMigration {
  private const MAP=[
    'reports'=>['reports','attachment_data','attachment_path','reports','created_at','attachment_retention_days'],
    'notices'=>['notices','attachment_data','attachment_path','notices','created_at','attachment_retention_days'],
    'messages'=>['messages','attachment_data','attachment_path','messages','created_at','attachment_retention_days'],
    'checklists'=>['checklist_submissions','photo_data','photo_path','checklists','created_at','form_attachment_retention_days'],
    'visits'=>['official_visits','photo_data','photo_path','visits','created_at','official_visit_retention_days'],
    'covert'=>['covert_selfies','photo_data','photo_path','covert','created_at','covert_selfie_retention_days'],
    'users'=>['users','photo','photo_path','users','created_at',null],
    'presence_selfie'=>['presence_checks','selfie','selfie_path','presence','captured_at','presence_retention_days'],
    'presence_vehicle'=>['presence_checks','vehicles_photo','vehicles_photo_path','presence','captured_at','presence_retention_days'],
  ];
  private static function query(PDO $db,string $sql,array $args=[]): PDOStatement {
    $st=$db->prepare($sql);$st->execute($args);return $st;
  }
  private static function q(string $name): string { return chr(96).$name.chr(96); }
  public static function jpeg(string $value,int $maxW,int $maxH,int $quality,int $maxBytes): ?string {
    if(strlen($value)>18*1024*1024||!function_exists('imagecreatefromstring'))return null;
    $body=$value;
    if(str_starts_with(strtolower($value),'data:')){
      if(!preg_match('~^data:image/(?:jpeg|jpg|png|webp|gif);base64,~i',$value,$match))return null;
      $body=substr($value,strlen($match[0]));
    }
    $raw=base64_decode($body,true);
    if(!is_string($raw)||strlen($raw)>Media::MAX_IMAGE_BYTES)return null;
    $dim=@getimagesizefromstring($raw);
    if(!$dim||!in_array($dim[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG,IMAGETYPE_WEBP,IMAGETYPE_GIF],true)||$dim[0]<1||$dim[1]<1||$dim[0]*$dim[1]>16000000)return null;
    // Preserve animated or transparency-bearing formats for explicit policy review.
    if($dim[2]===IMAGETYPE_GIF)return null;
    if($dim[2]===IMAGETYPE_WEBP&&substr($raw,12,4)==='VP8X'&&isset($raw[20])&&(ord($raw[20])&0x12))return null;
    if($dim[2]===IMAGETYPE_PNG){
      $color=isset($raw[25])?ord($raw[25]):-1;
      if(in_array($color,[4,6],true))return null;
      // Inspect PNG chunks, not arbitrary compressed bytes.
      for($pos=8,$len=strlen($raw);$pos+12<=$len;){
        $n=unpack('N',substr($raw,$pos,4))[1];
        if($n>$len-$pos-12)return null;
        $kind=substr($raw,$pos+4,4);
        if($kind==='tRNS'||$kind==='acTL')return null;
        if($kind==='IEND')break;
        $pos+=12+$n;
      }
    }
    $src=@imagecreatefromstring($raw);
    if(!$src)return null;
    try{
      $scale=min(1,$maxW/$dim[0],$maxH/$dim[1]);
      if($dim[2]===IMAGETYPE_JPEG&&$scale===1&&strlen($raw)<=$maxBytes)return $raw;
      for($i=0;$i<6;$i++){
        $w=max(1,(int)floor($dim[0]*$scale));$h=max(1,(int)floor($dim[1]*$scale));
        $canvas=imagecreatetruecolor($w,$h);
        if(!$canvas)return null;
        $white=imagecolorallocate($canvas,255,255,255);imagefilledrectangle($canvas,0,0,$w,$h,$white);
        imagecopyresampled($canvas,$src,0,0,0,0,$w,$h,$dim[0],$dim[1]);
        ob_start();$ok=imagejpeg($canvas,null,$quality);$encoded=ob_get_clean();imagedestroy($canvas);
        if($ok&&is_string($encoded)&&strlen($encoded)>0&&strlen($encoded)<=$maxBytes)return $encoded;
        $quality=max(15,(int)floor($quality*.8));$scale*=.85;
      }
      return null;
    }finally{imagedestroy($src);}
  }
  private static function persist(string $root,string $folder,string $jpeg,string $identity): ?string {
    $root=realpath($root);if(!$root||!is_dir($root))return null;
    $parts=[$folder,date('Y'),date('m')];$dir=$root;
    foreach($parts as $part){
      $dir.='/'.$part;
      if(is_link($dir)||(!is_dir($dir)&&!@mkdir($dir,0755)&&!is_dir($dir))||realpath($dir)!==$dir)return null;
    }
    $name=substr(hash('sha256',$identity),0,24).'.jpg';
    $full=$dir.'/'.$name;$hash=hash('sha256',$jpeg);
    $verify=static function(string $p)use($hash,$jpeg):bool{
      if(is_link($p)||!is_file($p)||filesize($p)!==strlen($jpeg)||!hash_equals($hash,(string)hash_file('sha256',$p)))return false;
      $d=@getimagesize($p);if(!$d||$d[2]!==IMAGETYPE_JPEG)return false;
      $im=@imagecreatefromjpeg($p);if(!$im)return false;imagedestroy($im);return true;
    };
    // Reuse only byte-identical output after interrupted migration.
    if(file_exists($full)||is_link($full))return $verify($full)?'uploads/'.implode('/',$parts).'/'.$name:null;
    $tmp=$dir.'/.migration-'.bin2hex(random_bytes(12)).'.tmp';
    $fp=@fopen($tmp,'xb');if(!$fp)return null;
    $complete=false;
    try{
      $written=fwrite($fp,$jpeg);
      $complete=$written===strlen($jpeg)&&fflush($fp)&&(!function_exists('fsync')||fsync($fp));
    }finally{fclose($fp);if(!$complete)@unlink($tmp);}
    if(!$complete)return null;
    try{
      if(!$verify($tmp)||file_exists($full)||is_link($full)||!@rename($tmp,$full))return null;
      @chmod($full,0644);
      return $verify($full)?'uploads/'.implode('/',$parts).'/'.$name:null;
    }finally{if(is_file($tmp))@unlink($tmp);}
  }
  // Reject symlinks (including parent directories), traversal and non-managed extensions.
  public static function existingFile(string $root,string $relative): ?string {
    if(!preg_match('~^uploads/(?:reports|notices|messages|checklists|visits|covert|users|presence)/[a-zA-Z0-9_/-]+\\.(?:jpg|jpeg)$~D',$relative))return null;
    $base=realpath($root);
    if(!$base||!is_dir($base)||is_link($root))return null;
    $file=$base;
    foreach(explode('/',substr($relative,8)) as $part){
      if($part===''||$part==='.'||$part==='..')return null;
      $file.='/'.$part;
      if(is_link($file))return null;
    }
    clearstatcache(true,$file);
    return is_file($file)&&realpath($file)===$file?$file:null;
  }
  /** Read-only image detection: validate content rather than inferring from a string pattern.
   * Bytes refer to the original scalar payload, not the entire JSON document. */
  public static function auditValue(string $value): array {
    $stats=['images'=>0,'base64_images'=>0,'base64_bytes'=>0,'image_source_bytes'=>0,'binary_images'=>0,'json_images'=>0,'unverified'=>0];
    $visit=static function($node,bool $nested=false)use(&$visit,&$stats):void{
      if(is_array($node)||is_object($node)){foreach($node as $child)$visit($child,true);return;}
      if(!is_string($node)||strlen($node)<32)return;
      $raw=$node;$body=null;$uri=false;
      if(strncasecmp($node,'data:',5)===0){
        if(!preg_match('~^data:image/[a-z0-9.+-]+;base64,~i',$node,$m))return;
        $uri=true;$body=substr($node,strlen($m[0]));
      }elseif(preg_match('~^[A-Za-z0-9+/=\\r\\n]+$~D',$node)){
        $body=$node;
      }
      if($body!==null){$raw=base64_decode($body,true);if($raw===false){if($uri)$stats['unverified']++;return;}}
      if(strlen($raw)>Media::MAX_IMAGE_BYTES){if($uri)$stats['unverified']++;return;}
      $d=@getimagesizefromstring($raw);
      if(!$d||!in_array($d[2],[IMAGETYPE_JPEG,IMAGETYPE_PNG,IMAGETYPE_WEBP,IMAGETYPE_GIF],true)){if($uri)$stats['unverified']++;return;}
      if($d[0]<1||$d[1]<1||$d[0]*$d[1]>16000000||!function_exists('imagecreatefromstring')){$stats['unverified']++;return;}
      $im=@imagecreatefromstring($raw);
      if(!$im){$stats['unverified']++;return;}
      imagedestroy($im);
      $stats['images']++;$stats['image_source_bytes']+=strlen($node);
      if($body!==null){$stats['base64_images']++;$stats['base64_bytes']+=strlen($body);}
      else $stats['binary_images']++;
      if($nested)$stats['json_images']++;
    };
    $trim=ltrim($value);
    if($trim!==''&&in_array($trim[0],['{','[','"'],true)){
      try{$decoded=json_decode($value,false,64,JSON_THROW_ON_ERROR|JSON_BIGINT_AS_STRING);$visit($decoded,true);return $stats;}
      catch(JsonException $e){$stats['unverified']++;return $stats;}
    }
    $visit($value);
    return $stats;
  }
  /** Scan one bounded primary-key page. Unsupported schemas are explicit, never silently complete. */
  public static function auditColumnPage(PDO $db,string $table,string $column,?string $after=null,int $limit=10): array {
    $types=['json','text','tinytext','mediumtext','longtext','varchar','blob','tinyblob','mediumblob','longblob','binary','varbinary'];
    foreach([$table,$column] as $name)if(!preg_match('/^[a-zA-Z0-9_]+$/D',$name))throw new InvalidArgumentException('invalid_identifier');
    if($after!==null&&!preg_match('/^-?[0-9]{1,20}$/D',$after))throw new InvalidArgumentException('invalid_cursor');
    $limit=max(1,min(20,$limit));$deadline=microtime(true)+8;
    $meta=self::query($db,"SELECT COLUMN_NAME,DATA_TYPE,COLUMN_KEY FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table])->fetchAll(PDO::FETCH_ASSOC);
    $pk=[];$type=null;
    foreach($meta as $m){if($m['COLUMN_NAME']===$column)$type=$m['DATA_TYPE'];if($m['COLUMN_KEY']==='PRI')$pk[]=$m;}
    $out=['ok'=>true,'table'=>$table,'column'=>$column,'cursor'=>$after,'complete'=>false,'rows_scanned'=>0,'matching_rows'=>0,'oversize_rows'=>0,'changed_rows'=>0,'images'=>0,'base64_images'=>0,'base64_bytes'=>0,'image_source_bytes'=>0,'binary_images'=>0,'json_images'=>0,'unverified'=>0];
    if(!in_array($type,$types,true)||count($pk)!==1||!in_array($pk[0]['DATA_TYPE'],['tinyint','smallint','mediumint','int','bigint'],true)||!preg_match('/^[a-zA-Z0-9_]+$/D',$pk[0]['COLUMN_NAME'])){
      $out['ok']=false;$out['error']='unsupported_schema';return $out;
    }
    $t=self::q($table);$d=self::q($column);$id=self::q($pk[0]['COLUMN_NAME']);
    $filter=$after===null?'':' WHERE '.$id.'>?';
    $rows=self::query($db,"SELECT $id AS row_id,OCTET_LENGTH($d) AS n FROM $t".$filter." ORDER BY $id LIMIT ".($limit+1),$after===null?[]:[$after])->fetchAll(PDO::FETCH_ASSOC);
    $processed=0;
    foreach(array_slice($rows,0,$limit) as $row){
      if(microtime(true)>$deadline)break;
      $out['cursor']=(string)$row['row_id'];$out['rows_scanned']++;$processed++;
      if((int)$row['n']>18874368){$out['oversize_rows']++;continue;}
      if((int)$row['n']===0)continue;
      $cell=self::query($db,"SELECT $d FROM $t WHERE $id=? AND OCTET_LENGTH($d)<=18874368",[$out['cursor']])->fetchColumn();
      if(!is_string($cell)||strlen($cell)!==(int)$row['n']){$out['changed_rows']++;continue;}
      $stats=self::auditValue($cell);
      if($stats['images'])$out['matching_rows']++;
      foreach($stats as $k=>$v)$out[$k]+=$v;
    }
    $out['complete']=$processed===count($rows);
    return $out;
  }
  /** Read-only bounded inventory; never returns image payloads. */
  public static function inventory(PDO $db,int $offset=0,int $limit=5): array {
    $limit=max(1,min(10,$limit));$offset=max(0,$offset);
    $size=self::query($db,"SELECT COALESCE(SUM(DATA_LENGTH+INDEX_LENGTH),0) allocated_bytes, COALESCE(SUM(DATA_FREE),0) reported_free_bytes FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE'")->fetch(PDO::FETCH_ASSOC);
    $cols=self::query($db,"SELECT c.TABLE_NAME,c.COLUMN_NAME,c.DATA_TYPE FROM information_schema.COLUMNS c JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME WHERE c.TABLE_SCHEMA=DATABASE() AND t.TABLE_TYPE='BASE TABLE' AND c.DATA_TYPE IN ('json','text','mediumtext','longtext','tinytext','varchar','blob','mediumblob','longblob') ORDER BY c.TABLE_NAME,c.ORDINAL_POSITION LIMIT ".($limit+1)." OFFSET ".$offset)->fetchAll(PDO::FETCH_ASSOC);
    $out=['ok'=>true,'allocated_bytes'=>(int)$size['allocated_bytes'],'reported_free_bytes'=>(int)$size['reported_free_bytes'],'columns'=>[],'next_offset'=>null];
    foreach(array_slice($cols,0,$limit) as $col){
      $table=$col['TABLE_NAME'];$name=$col['COLUMN_NAME'];
      if(!preg_match('/^[a-zA-Z0-9_]+$/D',$table)||!preg_match('/^[a-zA-Z0-9_]+$/D',$name)){$out['ok']=false;continue;}
      $d=self::q($name);$t=self::q($table);
      // Counts entire matching cells, not just image bytes; includes nested data URI strings.
      try{
        $r=self::query($db,"SELECT COUNT(*) matching_rows,COALESCE(SUM(OCTET_LENGTH($d)),0) matching_cell_bytes FROM $t WHERE $d LIKE ?",['%data:image/%;base64,%'])->fetch(PDO::FETCH_ASSOC);
        $out['columns'][]=['table'=>$table,'column'=>$name,'type'=>$col['DATA_TYPE'],'matching_rows'=>(int)$r['matching_rows'],'matching_cell_bytes'=>(int)$r['matching_cell_bytes']];
      }catch(Throwable $e){$out['ok']=false;$out['columns'][]=['table'=>$table,'column'=>$name,'error'=>'scan_failed'];}
    }
    if(count($cols)>$limit)$out['next_offset']=$offset+$limit;
    return $out;
  }
  public static function run(PDO $db,string $root,bool $apply=false,array $cursors=[],int $limit=10,?string $only=null): array {
    $limit=max(1,min(20,$limit));$deadline=microtime(true)+12;
    $out=['ok'=>true,'dry_run'=>!$apply,'report'=>[],'cursors'=>$cursors,'more'=>false,'migrated'=>0,'source_bytes_cleared'=>0,'jpeg_bytes_written'=>0,'errors'=>[]];
    $lock=false;
    try{
      if($only!==null&&!isset(self::MAP[$only]))throw new RuntimeException('invalid_section');
      $lock=(int)self::query($db,"SELECT GET_LOCK('khatyar.retention.v2',0)")->fetchColumn()===1;
      if(!$lock)throw new RuntimeException('maintenance_busy');
      $schema=[];
      foreach(self::query($db,"SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()")->fetchAll(PDO::FETCH_ASSOC) as $row)$schema[$row['TABLE_NAME']][$row['COLUMN_NAME']]=true;
      $settings=[];
      foreach(self::query($db,"SELECT ".self::q('key').",value FROM app_settings WHERE ".self::q('key')." IN ('image_quality','image_max_width','image_max_height','image_max_bytes','attachment_retention_days','form_attachment_retention_days','official_visit_retention_days','presence_retention_days','covert_selfie_retention_days')")->fetchAll(PDO::FETCH_ASSOC) as $r){
        $v=json_decode($r['value'],true);if(is_numeric($v))$settings[$r['key']]=(int)$v;
      }
      $w=max(240,min(4096,$settings['image_max_width']??1024));$h=max(240,min(4096,$settings['image_max_height']??1920));$q=max(10,min(95,$settings['image_quality']??45));$bytes=max(1,min(3145728,($settings['image_max_bytes']??0)>0?$settings['image_max_bytes']:3145728));
      foreach(self::MAP as $section=>[$table,$data,$path,$folder,$date,$policy]){
        if($only!==null&&$only!==$section)continue;
        if(($cursors[$section]??null)==='done')continue;
        if(microtime(true)>$deadline||$limit<=0){$out['more']=true;break;}
        $stat=['migrated'=>0,'eligible'=>0,'failed'=>0,'skipped'=>0,'more'=>false,'source_bytes'=>0,'jpeg_bytes'=>0];
        if(!isset($schema[$table]['id'],$schema[$table][$data],$schema[$table][$path],$schema[$table][$date])){
          $stat['schema_unavailable']=true;$out['report'][$section]=$stat;$out['cursors'][$section]='done';continue;
        }
        $d=self::q($data);$p=self::q($path);$dt=self::q($date);$tb=self::q($table);
        $days=$policy===null?0:($settings[$policy]??($policy==='official_visit_retention_days'?($settings['form_attachment_retention_days']??0):0));
        $after=max(0,(int)($cursors[$section]??0));$batch=min(5,$limit);
        // Read only metadata first, never fetch a batch of large base64 blobs.
        $where="$d IS NOT NULL AND $d<>'' ";
        if($days>0)$where.=" AND $dt>=DATE_SUB(NOW(), INTERVAL ".(int)$days." DAY)";
        // Bound the examined primary keys, not just matching legacy blobs.
        // Without this guard a sparse Base64 column can exhaust the host's
        // statement timeout even when LIMIT is only five.
        $windowSize=max(100,min(500,$batch*40));
        $ids=self::query($db,"SELECT id FROM $tb WHERE id>? ORDER BY id LIMIT ".($windowSize+1),[$after])->fetchAll(PDO::FETCH_COLUMN);
        $window=array_slice($ids,0,$windowSize);
        $upper=$window?(int)end($window):$after;
        $stat['scanned_ids']=count($window);
        $rows=$window?self::query($db,"SELECT id,OCTET_LENGTH($d) n FROM $tb WHERE id>? AND id<=? AND $where ORDER BY id LIMIT ".($batch+1),[$after,$upper])->fetchAll(PDO::FETCH_ASSOC):[];
        $stat['more']=count($rows)>$batch;
        $processed=0;
        foreach(array_slice($rows,0,$batch) as $row){
          if(microtime(true)>$deadline||$limit<=0){$stat['more']=true;break;}
          $id=(int)$row['id'];$out['cursors'][$section]=$id;$limit--;$processed++;
          if((int)$row['n']>18*1024*1024){$stat['skipped']++;continue;}
          // Recheck the size in SQL: a concurrent writer may have enlarged this row.
          $value=self::query($db,"SELECT $d AS source_data,$p AS source_path FROM $tb WHERE id=? AND $where AND OCTET_LENGTH($d)<=18874368",[$id])->fetch(PDO::FETCH_ASSOC);
          $oldPath=$value['source_path']??null;$value=$value['source_data']??null;
          if(!is_string($value)||$value===''){$stat['skipped']++;continue;}
          $jpg=self::jpeg($value,$w,$h,$q,$bytes);
          if($jpg===null){$stat['failed']++;continue;}
          if($oldPath!==null&&$oldPath!==''){
            $existing=self::existingFile($root,(string)$oldPath);
            if(!$existing||filesize($existing)!==strlen($jpg)||!hash_equals(hash('sha256',$jpg),(string)hash_file('sha256',$existing))){$stat['skipped']++;continue;}
          }
          $stat['eligible']++;$stat['source_bytes']+=strlen($value);$stat['jpeg_bytes']+=strlen($jpg);
          if(!$apply)continue;
          $hash=hash('sha256',$value);
          $rel=$oldPath!==null&&$oldPath!==''?$oldPath:self::persist($root,$folder,$jpg,$table.':'.$id.':'.$data.':'.$hash);
          if(!$rel){$stat['failed']++;continue;}
          // Exact source identity, current retention condition and empty path must still match.
          $changed=self::query($db,"UPDATE $tb SET $p=?, $d=NULL WHERE id=? AND $where AND SHA2(BINARY $d,256)=? AND $p <=> ?",[$rel,$id,$hash,$oldPath])->rowCount();
          if($changed!==1){$stat['skipped']++;continue;} // preserve file on ambiguous DB outcomes
          $stat['migrated']++;$out['migrated']++;$out['source_bytes_cleared']+=strlen($value);$out['jpeg_bytes_written']+=($oldPath===null||$oldPath==='')?strlen($jpg):0;
        }
        // Advance over an empty or fully considered window; retain the
        // last processed candidate when a batch or deadline interrupts it.
        if($processed===count($rows)){
          $out['cursors'][$section]=$upper;
          $stat['more']=count($ids)>$windowSize;
        }
        if(!$stat['more'])$out['cursors'][$section]='done';
        else $out['more']=true;
        $out['report'][$section]=$stat;
      }
    }catch(Throwable $e){
      $out['ok']=false;$out['errors'][]=['type'=>get_class($e),'code'=>$e instanceof PDOException?(string)$e->getCode():($e instanceof RuntimeException&&in_array($e->getMessage(),['invalid_section','maintenance_busy'],true)?$e->getMessage():'migration_failed')];
    }finally{if($lock){try{self::query($db,"SELECT RELEASE_LOCK('khatyar.retention.v2')");}catch(Throwable $ignored){}}}
    return $out;
  }
}
