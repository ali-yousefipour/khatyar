<?php
function sc_public_mobile($value): string {
 if(!is_string($value))Http::error('شماره همراه معتبر نیست',422);
 $v=strtr(trim($value),['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']);
 $v=preg_replace('/[\s()\-]+/u','',$v);
 if(str_starts_with($v,'+98'))$v='0'.substr($v,3);
 if(str_starts_with($v,'0098'))$v='0'.substr($v,4);
 if(!preg_match('/^09[0-9]{9}$/D',$v))Http::error('شماره همراه معتبر وارد کنید',422);
 return $v;
}
function sc_public_auth(array $jwt): array {
 if(($jwt['t']??'')!=='scp'||($jwt['scope']??'')!=='school-complaints-public'||($jwt['dt']??'')!=='web')Http::error('نشست معتبر نیست',401);
 $r=Db::one('SELECT id,mobile,full_name,first_name,last_name,address,token_version FROM complainants WHERE id=?',[(int)($jwt['sub']??0)]);
 if(!$r||(int)$r['token_version']!==(int)($jwt['v']??0))Http::error('نشست معتبر نیست',401);
 return ['id'=>(int)$r['id'],'mobile'=>$r['mobile'],'full_name'=>$r['full_name'],'first_name'=>$r['first_name']??null,'last_name'=>$r['last_name']??null,'address'=>$r['address']??null,'sc_complainant'=>true];
}
final class SchoolComplainantAuth {
 public static function requestOtp(string $mobile): array { return sc_public_issue_otp(sc_public_mobile($mobile)); }
 public static function verifyOtp(string $mobile,string $code): array { return sc_public_verify_otp(sc_public_mobile($mobile),$code); }
 public static function checkToken(array $jwt): array { return sc_public_auth($jwt); }
 public static function logout(int $id): void { Db::run('UPDATE complainants SET token_version=token_version+1 WHERE id=?',[$id]); }
}
function sc_public_issue_otp(string $mobile): array {
 $r=Db::one("SELECT COUNT(*) n FROM complainant_otp WHERE mobile=? AND created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE)",[$mobile]);
 if((int)($r['n']??0)>=3)Http::error('تعداد درخواست کد بیش از حد مجاز است',429);
 $code=(string)random_int(100000,999999);$ip=@inet_pton($_SERVER['REMOTE_ADDR']??'');
 Db::run('INSERT INTO complainant_otp(mobile,code_hash,expires_at,ip) VALUES(?,?,DATE_ADD(NOW(),INTERVAL 2 MINUTE),?)',[$mobile,password_hash($code,PASSWORD_DEFAULT),$ip?:null]);
 $sent=Sms::send($mobile,'کد ورود شکایات سرویس مدارس خطیار: '.$code.' (اعتبار ۲ دقیقه)','school_complaint_otp',null);
 if(empty($sent['ok']))Http::error('ارسال پیامک انجام نشد',503);
 return ['ok'=>true,'expires_in'=>120];
}
function sc_public_verify_otp(string $mobile,string $code): array {
 if(!preg_match('/^[0-9]{6}$/D',$code))Http::error('کد یکبارمصرف معتبر نیست',422);
 $db=Db::pdo();$db->beginTransaction();$ip=@inet_pton($_SERVER['REMOTE_ADDR']??'');$ip=$ip?:null;$valid=false;$id=0;
 try{
  $failures=(int)(Db::one('SELECT COALESCE(SUM(attempts_count),0) n FROM complainant_otp WHERE mobile=? AND ip <=> ? AND created_at>=DATE_SUB(NOW(),INTERVAL 10 MINUTE)',[$mobile,$ip])['n']??0);
  if($failures>=10){$db->rollBack();Http::error('تعداد تلاش بیش از حد مجاز است',429);}
  $otp=Db::one('SELECT id,code_hash,expires_at,attempts_count FROM complainant_otp WHERE mobile=? AND used_at IS NULL ORDER BY id DESC LIMIT 1 FOR UPDATE',[$mobile]);
  if($otp){
   $valid=strtotime((string)$otp['expires_at'])>time()&&password_verify($code,$otp['code_hash']);
   if(!$valid){$next=(int)$otp['attempts_count']+1;Db::run('UPDATE complainant_otp SET attempts_count=?,ip=?,used_at=IF(? >= 5,NOW(),used_at) WHERE id=?',[$next,$ip,$next,$otp['id']]);}
   else{
    Db::run('UPDATE complainant_otp SET used_at=NOW() WHERE id=?',[$otp['id']]);
    Db::run('INSERT INTO complainants(mobile) VALUES(?) ON DUPLICATE KEY UPDATE id=LAST_INSERT_ID(id)',[$mobile]);
    $id=(int)$db->lastInsertId();if(!$id)$id=(int)Db::one('SELECT id FROM complainants WHERE mobile=?',[$mobile])['id'];
   }
  }
  $db->commit();
 }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
 if(!$valid)Http::error('کد نادرست یا منقضی شده است',401);
 $version=(int)(Db::one('SELECT token_version FROM complainants WHERE id=?',[$id])['token_version']??1);
 return ['access'=>Jwt::sign(['t'=>'scp','scope'=>'school-complaints-public','sub'=>$id,'v'=>$version,'dt'=>'web'],$GLOBALS['CONFIG']['jwt_secret'],28800),'mobile'=>$mobile];
}
route('POST','/api/school-complaints/otp/request',function($p,$b,$u){
 return SchoolComplainantAuth::requestOtp($b['mobile']??'');
},true);
route('POST','/api/school-complaints/otp/verify',function($p,$b,$u){
 return SchoolComplainantAuth::verifyOtp((string)($b['mobile']??''),(string)($b['code']??''));
},true);
route('GET','/api/school-complaints/public/me',function($p,$b,$u){return ['id'=>$u['id'],'mobile'=>$u['mobile'],'full_name'=>$u['full_name'],'first_name'=>$u['first_name'],'last_name'=>$u['last_name'],'address'=>$u['address'],'profile_complete'=>!empty($u['first_name'])&&!empty($u['last_name'])&&!empty($u['address'])];});
route('POST','/api/school-complaints/public/logout',function($p,$b,$u){SchoolComplainantAuth::logout((int)$u['id']);return ['ok'=>true];});
