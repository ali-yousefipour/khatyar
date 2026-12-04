<?php
/** Private, owner-scoped streaming endpoint for personnel vehicle images. */
declare(strict_types=1);
ini_set('display_errors','0');
error_reporting(E_ALL);
$ROOT=__DIR__.'/../../';
require_once $ROOT.'lib/Db.php';
require_once $ROOT.'lib/Jwt.php';
require_once $ROOT.'lib/Http.php';
$CONFIG=require $ROOT.'config.php';
function pvp_error(int $status,string $message): never {
 http_response_code($status);
 header('Content-Type: application/json; charset=utf-8');
 header('Cache-Control: no-store');
 echo json_encode(['ok'=>false,'error'=>$message],JSON_UNESCAPED_UNICODE);
 exit;
}
try {
 if(($_SERVER['REQUEST_METHOD']??'GET')!=='GET')pvp_error(405,'روش درخواست پشتیبانی نمی‌شود');
 $token=Http::bearer();
 $auth=$token?Jwt::verify($token,$CONFIG['jwt_secret']):null;
 if(!is_array($auth)||!(int)($auth['sub']??0))pvp_error(401,'نشست معتبر نیست');
 $user=Db::one('SELECT u.id,u.is_active,u.is_admin,r.level role_level,r.title role_title FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.id=? LIMIT 1',[(int)$auth['sub']]);
 if(!$user||(int)$user['is_active']!==1)pvp_error(401,'کاربر معتبر نیست');
 $id=filter_var($_GET['asset_id']??null,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
 $key=(string)($_GET['photo_key']??'');
 if(!$id||!preg_match('/^[a-z_]{3,48}$/D',$key))pvp_error(422,'شناسه تصویر معتبر نیست');
 $photo=Db::one('SELECT a.user_id,p.data_uri FROM personnel_vehicle_assets a INNER JOIN personnel_vehicle_asset_photos p ON p.asset_id=a.id INNER JOIN users owner ON owner.id=a.user_id AND owner.is_active=1 WHERE a.id=? AND p.photo_key=? LIMIT 1',[(int)$id,$key]);
 if(!$photo)pvp_error(404,'تصویر یافت نشد');
 // Management checklist inspectors can view their assigned vehicle evidence,
 // but ordinary accounts can only read their own records.
 $roleTitle=(string)($user['role_title']??'');
 $senior=(mb_strpos($roleTitle,'ارشد')!==false&&(mb_strpos($roleTitle,'بازرس')!==false||mb_strpos($roleTitle,'سربازرس')!==false));
 $level=(int)($user['role_level']??0);
 $canReview=(int)$user['is_admin']===1||($level>=1&&$level<=3)||$senior;
 if((int)$photo['user_id']!==(int)$user['id']&&!$canReview)pvp_error(403,'دسترسی به این تصویر مجاز نیست');
 $uri=trim((string)$photo['data_uri']);
 $base='/uploads/personnel-vehicle-assets/'.(int)$photo['user_id'].'/';
 $expected=$base.(int)$id.'_'.$key.'.jpg';
 $path=parse_url($uri,PHP_URL_PATH);
 $legacy=null;$responseMime='image/jpeg';
 if(preg_match('~^private-personnel-vehicle:([0-9]+)/([0-9]+)_([a-z_]{3,48})_([a-f0-9]{16})[.]jpg$~D',$uri,$privateMatch)) {
   if((int)$privateMatch[1]!==(int)$photo['user_id']||(int)$privateMatch[2]!==$id||$privateMatch[3]!==$key)
     pvp_error(404,'مسیر تصویر خصوصی نامعتبر است');
   $root=realpath(dirname(__DIR__,2).'/private/personnel-vehicle-assets');
   $file=$root?realpath($root.'/'.(int)$privateMatch[1].'/'.$privateMatch[2].'_'.$privateMatch[3].'_'.$privateMatch[4].'.jpg'):false;
   if(!$root||!$file||!str_starts_with($file,$root.DIRECTORY_SEPARATOR)||!is_file($file))
     pvp_error(404,'فایل تصویر خصوصی یافت نشد');
   $size=filesize($file);
   if(!$size||$size>120*1024)pvp_error(415,'حجم تصویر خصوصی نامعتبر است');
   $mime=(new finfo(FILEINFO_MIME_TYPE))->file($file);
   $dim=@getimagesize($file);
   if($mime!=='image/jpeg'||!is_array($dim)||($dim[2]??null)!==IMAGETYPE_JPEG)
     pvp_error(415,'نوع واقعی تصویر خصوصی معتبر نیست');
   $etag='"'.hash_file('sha256',$file).'"';
   $modified=@filemtime($file);
 } elseif(is_string($path)&&$path===$expected) {
   $root=realpath(dirname(__DIR__).'/uploads/personnel-vehicle-assets');
   $file=realpath(dirname(__DIR__).$expected);
   if(!$root||!$file||!str_starts_with($file,$root.DIRECTORY_SEPARATOR)||!is_file($file))pvp_error(404,'فایل تصویر یافت نشد');
   $size=filesize($file);
   if(!$size||$size>10*1024*1024)pvp_error(415,'فایل تصویر نامعتبر است');
   $mime=(new finfo(FILEINFO_MIME_TYPE))->file($file);
   if(!in_array($mime,['image/jpeg','image/png','image/webp'],true)||
      @getimagesize($file)===false)pvp_error(415,'فرمت تصویر قدیمی معتبر نیست');
   $responseMime=$mime;
   $etag='"'.hash_file('sha256',$file).'"';
   $modified=@filemtime($file);
 } elseif(preg_match('~^data:image/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$~D',$uri,$matches)) {
   // Read-only compatibility with database images saved by older builds.
   $legacy=base64_decode($matches[2],true);
   $expected=($matches[1]==='jpg'?'image/jpeg':'image/'.$matches[1]);
   $legacyInfo=is_string($legacy)?@getimagesizefromstring($legacy):false;
   if(!is_string($legacy)||strlen($legacy)<32||strlen($legacy)>10*1024*1024||
      !is_array($legacyInfo)||($legacyInfo['mime']??'')!==$expected||
      (new finfo(FILEINFO_MIME_TYPE))->buffer($legacy)!==$expected)
     pvp_error(415,'تصویر قدیمی معتبر نیست');
   $responseMime=$expected;
   $etag='"'.hash('sha256',$legacy).'"';
   $modified=false;$size=strlen($legacy);
 } else pvp_error(404,'مسیر تصویر نامعتبر است');
 header('X-Content-Type-Options: nosniff');
 header('Content-Type: '.$responseMime);
 header('Cache-Control: private, no-cache, must-revalidate');
 header('Vary: Authorization, X-Access-Token, Cookie');
 header('ETag: '.$etag);
 if($modified!==false)header('Last-Modified: '.gmdate('D, d M Y H:i:s',$modified).' GMT');
 if(in_array($etag,array_map('trim',explode(',',(string)($_SERVER['HTTP_IF_NONE_MATCH']??''))),true)){http_response_code(304);exit;}
 header('Content-Length: '.(int)$size);
 if($legacy!==null)echo $legacy;
 else readfile($file);
} catch(Throwable $e) {
 error_log('pvp_photo_failed '.get_class($e));
 pvp_error(503,'دریافت تصویر موقتاً ممکن نیست');
}
