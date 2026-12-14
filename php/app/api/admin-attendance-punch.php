<?php
/* خطیار — ثبت/اصلاح/حذف تردد دستی از گزارش تردد پرسنل */
ini_set('display_errors','0');
error_reporting(E_ALL);
date_default_timezone_set('Asia/Tehran');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$ROOT=dirname(__DIR__,2);
require_once $ROOT.'/lib/Db.php';
require_once $ROOT.'/lib/Jwt.php';
require_once $ROOT.'/lib/Http.php';
require_once $ROOT.'/lib/IranCalendar.php';
$CONFIG=require_once $ROOT.'/config.php';

function apj($v,$status=200){ Http::directJson($v,(int)$status); }
function ape($m,$s=400){global $pdo;if($pdo instanceof PDO&&$pdo->inTransaction())$pdo->rollBack();apj(['error'=>$m],$s);}
function digitsLatin($v){
  return strtr(trim((string)$v),['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']);
}
function normalizeTime($v){
  $s=digitsLatin($v);
  if(!preg_match('/^(\d{1,2}):(\d{2})$/',$s,$m))return null;
  $h=(int)$m[1];$mi=(int)$m[2];
  if($h<0||$h>23||$mi<0||$mi>59)return null;
  return sprintf('%02d:%02d',$h,$mi);
}
function dateTimeFromJTime($jdate,$time){
  $j=IranCalendar::normalize($jdate); if(!$j)return null;
  [$jy,$jm,$jd]=array_map('intval',explode('-',$j));
  [$gy,$gm,$gd]=IranCalendar::toGregorian($jy,$jm,$jd);
  return sprintf('%04d-%02d-%02d %s:00',$gy,$gm,$gd,$time);
}
function addOneDay($dt){
  $x=new DateTime($dt,new DateTimeZone('Asia/Tehran'));$x->modify('+1 day');return $x->format('Y-m-d H:i:s');
}
function authAdmin(){
  global $CONFIG;
  $u=Http::directAccessUser((string)$CONFIG['jwt_secret'],'ape');
  if(empty($u['is_admin']))ape('دسترسی مدیریتی لازم است',403);
  return $u;
}
function punchAudit($uid,$jdate,$id,$action,$actor,$before,$after){
  Db::run("INSERT INTO attendance_change_audit(user_id,jdate,punch_id,action,actor_id,before_json,after_json) VALUES(?,?,?,?,?,?,?)",[$uid,$jdate,$id,$action,$actor,$before===null?null:json_encode($before,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$after===null?null:json_encode($after,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
}
function ensurePunchAudit(){
  // Never execute DDL on an attendance request or inside a write transaction.
  Db::run("SELECT id,user_id,jdate,punch_id,action,actor_id,before_json,after_json,created_at FROM attendance_change_audit LIMIT 0");
}
function punchJdate(DateTimeInterface $date){
  // Find the Jalali date using the existing calendar conversion, without requiring Intl.
  $year=(int)$date->format('Y')-621;
  foreach([$year-1,$year] as $y)for($m=1;$m<=12;$m++)for($d=1;$d<=IranCalendar::monthLength($y,$m);$d++){
    [$gy,$gm,$gd]=IranCalendar::toGregorian($y,$m,$d);
    if(sprintf('%04d-%02d-%02d',$gy,$gm,$gd)===$date->format('Y-m-d'))return sprintf('%04d-%02d-%02d',$y,$m,$d);
  }
  throw new RuntimeException('Punch date conversion failed');
}
$pdo=null;
try{
  $actor=authAdmin();
  $method=$_SERVER['REQUEST_METHOD']??'';
  if(!in_array($method,['POST','PUT','DELETE'],true)){header('Allow: POST, PUT, DELETE');ape('روش درخواست پشتیبانی نمی‌شود',405);}
  $body=Http::body();
  $path=rtrim(parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH),'/');
  if($method==='POST'&&!preg_match('#/api/admin/attendance-punch/\\d+$#',$path)){
    $uid=(int)($body['user_id']??0);
    $jdate=IranCalendar::normalize($body['jdate']??'');
    $ci=normalizeTime($body['check_in']??'');
    $coRaw=trim((string)($body['check_out']??''));
    $co=$coRaw!==''?normalizeTime($coRaw):null;
    if(!$uid)ape('کاربر مشخص نشده است',422);
    if(!$jdate)ape('تاریخ شمسی نامعتبر است',422);
    if(!$ci)ape('ساعت ورود نامعتبر است',422);
    if($coRaw!==''&&!$co)ape('ساعت خروج نامعتبر است',422);
    $target=Db::one("SELECT id,is_active FROM users WHERE id=? LIMIT 1",[$uid]);
    if(!$target||!(int)$target['is_active'])ape('کاربر انتخاب‌شده معتبر یا فعال نیست',422);
    $checkIn=dateTimeFromJTime($jdate,$ci);
    if(!$checkIn)ape('تبدیل تاریخ تردد ناموفق بود',422);
    $checkOut=null;
    if($co!==null){
      $checkOut=dateTimeFromJTime($jdate,$co);
      $ciMin=((int)substr($ci,0,2))*60+(int)substr($ci,3,2);
      $coMin=((int)substr($co,0,2))*60+(int)substr($co,3,2);
      if($coMin<=$ciMin)$checkOut=addOneDay($checkOut);
      if($checkOut<=$checkIn)ape('ساعت خروج باید بعد از ورود باشد',422);
    }
    ensurePunchAudit();
    $pdo=Db::pdo(false);$pdo->beginTransaction();
    $id=Db::insert("INSERT INTO staff_attendance
      (user_id,check_in,check_out,method,client_check_in,client_check_out,offline_synced,auto_closed)
      VALUES(?,?,?,?,?,?,1,0)",
      [$uid,$checkIn,$checkOut,'manual',$checkIn,$checkOut]);
    punchAudit($uid,$jdate,$id,'punch_add',(int)$actor['id'],null,['check_in'=>$checkIn,'check_out'=>$checkOut,'method'=>'manual']);
    $pdo->commit();
    apj(['ok'=>true,'id'=>(int)$id,'user_id'=>$uid,'jdate'=>$jdate,'check_in'=>$ci,'check_out'=>$co,'method'=>'manual'],201);
  }
  if(preg_match('#/api/admin/attendance-punch/(\d+)$#',$path,$mm)){
    $id=(int)$mm[1];
    ensurePunchAudit();
    $pdo=Db::pdo(false);$pdo->beginTransaction();
    $row=Db::one("SELECT id,user_id,check_in,check_out FROM staff_attendance WHERE id=? LIMIT 1 FOR UPDATE",[$id]);
    if(!$row){$pdo->rollBack();ape('تردد پیدا نشد',404);}
    if($method==='DELETE'){
      $jdate=punchJdate(new DateTime($row['check_in'],new DateTimeZone('Asia/Tehran')));
      Db::run("DELETE FROM staff_attendance WHERE id=?",[$id]);
      punchAudit((int)$row['user_id'],$jdate,$id,'punch_delete',(int)$actor['id'],$row,null);
      $pdo->commit();
      apj(['ok'=>true,'id'=>$id]);
    }
    if($method==='PUT'){
      $ci=normalizeTime($body['check_in']??'');
      $coRaw=trim((string)($body['check_out']??''));
      $co=$coRaw!==''?normalizeTime($coRaw):null;
      if(!$ci)ape('ساعت ورود نامعتبر است',422);
      if($coRaw!==''&&!$co)ape('ساعت خروج نامعتبر است',422);
      $base=new DateTime($row['check_in'],new DateTimeZone('Asia/Tehran'));
      $checkIn=$base->format('Y-m-d').' '.$ci.':00';
      $checkOut=null;
      if($co!==null){
        $checkOut=$base->format('Y-m-d').' '.$co.':00';
        $ciMin=((int)substr($ci,0,2))*60+(int)substr($ci,3,2);
        $coMin=((int)substr($co,0,2))*60+(int)substr($co,3,2);
        if($coMin<=$ciMin)$checkOut=addOneDay($checkOut);
        if($checkOut<=$checkIn)ape('ساعت خروج باید بعد از ورود باشد',422);
      }
      Db::run("UPDATE staff_attendance SET check_in=?,check_out=?,client_check_in=?,client_check_out=?,method='manual',auto_closed=0 WHERE id=?",
        [$checkIn,$checkOut,$checkIn,$checkOut,$id]);
      punchAudit((int)$row['user_id'],punchJdate($base),$id,'punch_edit',(int)$actor['id'],$row,['check_in'=>$checkIn,'check_out'=>$checkOut]);
      $pdo->commit();
      apj(['ok'=>true,'id'=>$id,'check_in'=>$ci,'check_out'=>$co,'method'=>'manual']);
    }
  }
  ape('روش درخواست پشتیبانی نمی‌شود',405);
}catch(Throwable $e){
  try{if($pdo&&$pdo->inTransaction())$pdo->rollBack();}catch(Throwable $ignored){}
  $mysqlCode=$e instanceof PDOException?(int)($e->errorInfo[1]??0):0;
  if($mysqlCode===1203||($e instanceof PDOException&&stripos($e->getMessage(),'max_user_connections')!==false)){
    error_log('admin-attendance-punch: database connection capacity reached');
    header('Retry-After: 3');
    ape('تعداد ارتباط‌های هم‌زمان سرور زیاد است. ابتدا وضعیت تردد را بررسی کنید و سپس دوباره تلاش کنید.',503);
  }
  error_log('admin-attendance-punch: '.get_class($e).' @ '.basename($e->getFile()).':'.$e->getLine());
  ape('خطای داخلی ثبت تردد؛ لطفاً وضعیت تردد را بررسی کنید و سپس دوباره تلاش کنید.',500);
}
