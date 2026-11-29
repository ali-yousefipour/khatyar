<?php
ini_set('display_errors','0');$ROOT=__DIR__.'/..';require "$ROOT/lib/Db.php";require "$ROOT/lib/Jwt.php";require "$ROOT/lib/Http.php";$CONFIG=require "$ROOT/config.php";
if (method_exists('Db', 'installApiExceptionHandler')) Db::installApiExceptionHandler(($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET');
header('Content-Type: application/json; charset=utf-8');header('Cache-Control:no-store,max-age=0');
function j($v,$s=200){http_response_code($s);echo json_encode($v,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);exit;}function e($m,$s=400){j(['ok'=>false,'error'=>$m],$s);}function b(){ $x=json_decode(file_get_contents('php://input'),true);return is_array($x)?$x:$_POST;}
function te($t){$r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$t]);return(int)($r['c']??0)>0;}function ce($t,$c){$r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?",[$t,$c]);return(int)($r['c']??0)>0;}
function load_user(){
 global $CONFIG;
 $p=($t=Http::bearer())?Jwt::verify($t,$CONFIG['jwt_secret']):null;
 if(!Jwt::isAccessPayload($p)||empty($p['sub']))e('توکن منقضی یا نامعتبر است',401);
 $dt=$p['dt']??'web';$device=(string)($p['device_id']??'');
 if(!in_array($dt,['web','android'],true)||$device==='')e('نشست نامعتبر است',401);
 $u=Db::one("SELECT u.*,r.title role_title,r.level,r.is_admin FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.id=? LIMIT 1",[$p['sub']]);
 if(!$u||!(int)$u['is_active'])e('کاربر نامعتبر است',401);
 if(empty($u['allow_'.$dt])||!empty($u['must_change_pw']))e('دسترسی این دستگاه مجاز نیست',403);
 $session=Db::one("SELECT device_id,revoked_at FROM user_sessions WHERE user_id=? AND device_type=? AND device_id=? LIMIT 1",[$u['id'],$dt,$device]);
 if(!$session||$session['revoked_at'])e('نشست منقضی یا باطل شده است',401);
 return $u;
}
function is_super_admin($u){return!empty($u['is_admin'])||in_array((string)$u['role_title'],['مدیر کل','رییس اداره بازرسی','نیروی اداری ارشد','admin','superadmin'],true);}
function has_radio_permission($u){if(is_super_admin($u))return true;try{$r=Db::one("SELECT value FROM app_settings WHERE `key`='role_perms' LIMIT 1");$cfg=$r?json_decode((string)$r['value'],true):[];$rid=(string)($u['role_id']??'');if(!is_array($cfg)||!array_key_exists($rid,$cfg))return false;$items=is_array($cfg[$rid])?$cfg[$rid]:[];return in_array('radiocenter',$items,true)||in_array('radio',$items,true);}catch(Throwable$e){if(method_exists('Db','isCapacityError')&&Db::isCapacityError($e))throw $e;return false;}}
function has_radio_listen_permission($u){return has_radio_permission($u);}
function auth(){ $u=load_user();if(!has_radio_listen_permission($u))e('این سمت مجوز دسترسی به بی‌سیم را ندارد',403);return$u;}
function require_admin_op($u){if(!has_radio_permission($u))e('این سمت مجوز مدیریت بی‌سیم را ندارد',403);}
// Request-local only: authorization and retention are never cached across HTTP requests.
function radio_admin_channel_stats(array $channels): array {
  $ids=array_values(array_unique(array_map('intval',array_column($channels,'id'))));
  $rules=[];$online=[];
  foreach($ids as $id){$rules[$id]=['regions'=>[],'users'=>[],'roles'=>[]];$online[$id]=0;}
  foreach(array_chunk($ids,500) as $chunk){
    $marks=implode(',',array_fill(0,count($chunk),'?'));
    foreach(['regions'=>['radio_channel_regions','region_id'],'users'=>['radio_channel_users','user_id'],'roles'=>['radio_channel_roles','role_id']] as $kind=>$spec){
      [$table,$column]=$spec;
      foreach(Db::all("SELECT channel_id,$column AS member_id FROM $table WHERE channel_id IN ($marks)",$chunk) as $row)
        $rules[(int)$row['channel_id']][$kind][]=(int)$row['member_id'];
    }
    foreach(Db::all("SELECT channel_id,COUNT(*) AS n FROM radio_presence WHERE channel_id IN ($marks) AND last_seen_at>=DATE_SUB(NOW(),INTERVAL 90 SECOND) GROUP BY channel_id",$chunk) as $row)
      $online[(int)$row['channel_id']]=(int)$row['n'];
  }
  return [$rules,$online];
}
function retention_hours(){static $cached=null;if($cached!==null)return $cached;try{$r=Db::one("SELECT value FROM app_settings WHERE `key`='radio_archive_retention_hours' LIMIT 1");$v=(int)($r['value']??0);if($v>0)return $cached=max(1,min(87600,$v));$r=Db::one("SELECT value FROM app_settings WHERE `key`='radio_archive_retention_days' LIMIT 1");$d=(int)($r['value']??0);if($d>0)return $cached=max(1,min(87600,$d*24));}catch(Throwable$e){}return $cached=24;}
function retention_days(){return max(1,(int)ceil(retention_hours()/24));}
function audio_sig($id,$exp,$dl=0){global$CONFIG;return hash_hmac('sha256',((int)$id).'|'.((int)$exp).'|'.((int)$dl),(string)$CONFIG['jwt_secret']);}
function audio_url($id,$dl=0){$exp=time()+900;$u='/api/radio-admin-api.php?op=monitor-audio&id='.(int)$id.'&exp='.$exp.'&sig='.audio_sig($id,$exp,$dl);if($dl)$u.='&dl=1';return $u;}
function verify_audio(){ $id=(int)($_GET['id']??0);$exp=(int)($_GET['exp']??0);$sig=(string)($_GET['sig']??'');$dl=(int)($_GET['dl']??0);if(!$id||$exp<time()||!$sig||!hash_equals(audio_sig($id,$exp,$dl),$sig))e('لینک صوتی نامعتبر یا منقضی است',401);return$id;}
// Radio tables and settings are managed by deployment migrations.
function region_source(){foreach(['zones','regions','areas','geographic_regions','districts']as$t)if(te($t))foreach(['name','title','region_name','area_name']as$n)if(ce($t,$n))return[$t,$n];return null;}function regions(){ $s=region_source();if(!$s)return[];[$t,$n]=$s;$rows=Db::all("SELECT id,$n name FROM $t ORDER BY $n");return array_map(fn($r)=>['id'=>(int)$r['id'],'name'=>(string)$r['name']],$rows);}function uregion($u){foreach(['zone_id','region_id','area_id','district_id']as$c)if(ce('users',$c)&&!empty($u[$c]))return(int)$u[$c];return 0;}
function allowed($c,$u){$rid=uregion($u);$rg=Db::all('SELECT region_id FROM radio_channel_regions WHERE channel_id=?',[$c['id']]);$us=Db::all('SELECT user_id FROM radio_channel_users WHERE channel_id=?',[$c['id']]);$ro=Db::all('SELECT role_id FROM radio_channel_roles WHERE channel_id=?',[$c['id']]);$groups=[];if($rg)$groups[]=in_array($rid,array_map(fn($x)=>(int)$x['region_id'],$rg),true);if($ro)$groups[]=in_array((int)$u['role_id'],array_map(fn($x)=>(int)$x['role_id'],$ro),true);if($us)$groups[]=in_array((int)$u['id'],array_map(fn($x)=>(int)$x['user_id'],$us),true);if(!$groups)return true;return(($c['match_mode']??'OR')==='AND')?!in_array(false,$groups,true):in_array(true,$groups,true);}
$op=$_GET['op']??$_POST['op']??'bootstrap';$method=$_SERVER['REQUEST_METHOD']??'GET';
if($op==='monitor-audio'&&$method==='GET'){ $id=verify_audio();$dl=(int)($_GET['dl']??0);$m=Db::one('SELECT audio_path,mime_type,sender_name,created_at FROM radio_messages WHERE id=?',[$id]);if(!$m)e('فایل صوتی یافت نشد',404);$p=__DIR__.'/'.$m['audio_path'];if(!is_file($p))e('فایل صوتی یافت نشد',404);header('Content-Type: '.($m['mime_type']?:'audio/mp4'));header('Content-Length:'.filesize($p));if($dl){$ext=(strpos((string)$m['mime_type'],'mpeg')!==false)?'mp3':'m4a';$safeName=preg_replace('/[^\p{L}\p{N}_-]+/u','-',(string)($m['sender_name']?:'radio'));$fname='bisim-'.$safeName.'-'.preg_replace('/[^0-9]/','',(string)$m['created_at']).'-'.$id.'.'.$ext;header('Content-Disposition: attachment; filename="'.$fname.'"');}else{header('Content-Disposition:inline; filename="radio-'.$id.'.m4a"');}Db::releaseIdle();readfile($p);exit;}
$me=auth();
// Configuration and monitoring use the installed schema only.
if($op==='channel-list'&&$method==='GET'){ $chs=Db::all('SELECT c.id,c.name,c.code,c.min_talk_ms,c.max_talk_ms,(SELECT COALESCE(MAX(m.id),0) FROM radio_messages m WHERE m.channel_id=c.id) last_message_id FROM radio_channels c WHERE c.is_active=1 ORDER BY c.priority DESC,c.name');j(['ok'=>true,'channels'=>array_map(fn($c)=>['id'=>(int)$c['id'],'name'=>$c['name'],'code'=>$c['code'],'min_talk_ms'=>(int)($c['min_talk_ms']??1500),'max_talk_ms'=>(int)($c['max_talk_ms']??25000),'last_message_id'=>(int)$c['last_message_id']],$chs)]);}
if($op==='monitor'&&$method==='GET'){ $cid=(int)($_GET['channel_id']??0);$after=(int)($_GET['after']??0);$c=Db::one('SELECT id,is_active FROM radio_channels WHERE id=?',[$cid]);if(!$c||!(int)$c['is_active'])e('کانال یافت نشد',404);if(!empty($_GET['initialize'])){$latest=Db::one('SELECT COALESCE(MAX(id),0) last_message_id FROM radio_messages WHERE channel_id=?',[$cid]);j(['ok'=>true,'messages'=>[],'last_message_id'=>(int)$latest['last_message_id']]);}$rows=Db::all('SELECT id,channel_id,sender_id,sender_name,duration_ms,created_at FROM radio_messages WHERE channel_id=? AND id>? ORDER BY id ASC LIMIT 20',[$cid,$after]);foreach($rows as&$r){$r['id']=(int)$r['id'];$r['audio_url']=audio_url($r['id']);$r['download_url']=audio_url($r['id'],1);}unset($r);// Read-only monitoring must not write a log row for every ~1.8-second poll.
j(['ok'=>true,'messages'=>$rows]);}
if($op==='archive'&&$method==='GET'){ $cid=(int)($_GET['channel_id']??0);$hours=max(1,min(720,(int)($_GET['hours']??24)));$before=(int)($_GET['before']??PHP_INT_MAX);$limit=max(1,min(500,(int)($_GET['limit']??200)));$rows=Db::all('SELECT id,channel_id,sender_id,sender_name,duration_ms,created_at FROM radio_messages WHERE id<? AND created_at>=DATE_SUB(NOW(),INTERVAL ? HOUR) AND (?=0 OR channel_id=?) ORDER BY id DESC LIMIT '.$limit,[$before,$hours,$cid,$cid]);foreach($rows as&$r){$r['id']=(int)$r['id'];$r['audio_url']=audio_url($r['id']);$r['download_url']=audio_url($r['id'],1);}unset($r);j(['ok'=>true,'messages'=>$rows,'hours'=>$hours,'retention_days'=>retention_days(),'retention_hours'=>retention_hours()]);}
if($op==='shift-limit-get'&&$method==='GET'){
  require_admin_op($me);require_once "$ROOT/lib/RadioShiftGate.php";
  j(['ok'=>true,'radio_limit_to_shift'=>kh_radio_shift_enabled()]);
}
if($op==='shift-limit-set'&&$method==='POST'){
  require_admin_op($me);$body=b();
  if(!array_key_exists('radio_limit_to_shift',$body)||!is_bool($body['radio_limit_to_shift']))e('مقدار محدودیت بی‌سیم باید صحیح یا غلط باشد',422);
  $enabled=$body['radio_limit_to_shift'];
  
  Db::run("INSERT INTO app_settings(`key`,`value`) VALUES('radio_limit_to_shift',?) ON DUPLICATE KEY UPDATE value=VALUES(value)",[$enabled?'1':'0']);
  j(['ok'=>true,'radio_limit_to_shift'=>$enabled]);
}
if($op==='retention-get'&&$method==='GET')j(['ok'=>true,'retention_days'=>retention_days(),'retention_hours'=>retention_hours()]);
if($op==='retention-set'&&$method==='POST'){require_admin_op($me);$x=b();$hours=max(1,min(87600,(int)($x['retention_hours']??(($x['retention_days']??1)*24))));Db::run("INSERT INTO app_settings(`key`,`value`) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)",['radio_archive_retention_hours',(string)$hours]);Db::run("INSERT INTO app_settings(`key`,`value`) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)",['radio_archive_retention_days',(string)max(1,(int)ceil($hours/24))]);Db::run('INSERT INTO radio_logs(channel_id,user_id,event_type,meta_json) VALUES(NULL,?,?,?)',[$me['id'],'archive_retention',json_encode(['hours'=>$hours,'days'=>max(1,(int)ceil($hours/24))],JSON_UNESCAPED_UNICODE)]);j(['ok'=>true,'retention_days'=>max(1,(int)ceil($hours/24)),'retention_hours'=>$hours]);}
if($op==='save'&&$method==='POST'){
  require_admin_op($me);$x=b();$id=(int)($x['id']??0);$name=trim((string)($x['name']??''));$code=strtolower(trim((string)($x['code']??'')));
  $description=trim((string)($x['description']??''));$type=(string)($x['channel_type']??'custom');$mode=(string)($x['match_mode']??'OR');$max=(int)($x['max_talk_ms']??25000);$priority=(int)($x['priority']??0);
  if($id<0||$name===''||mb_strlen($name)>100||!preg_match('/^[a-z0-9_-]{1,50}$/D',$code)||mb_strlen($description)>255||!in_array($type,['region','users','roles','custom'],true)||!in_array($mode,['OR','AND'],true)||$max<1500||$max>120000||abs($priority)>10000)e('مشخصات کانال نامعتبر است',422);
  $rules=$x['rules']??[];if(!is_array($rules))e('قوانین کانال نامعتبر است',422);$lists=[];
  foreach(['regions','users','roles']as$key){$values=$rules[$key]??[];if(!is_array($values)||count($values)>10000)e('اعضای کانال نامعتبر است',422);$lists[$key]=[];foreach($values as$value){if(!is_scalar($value)||!ctype_digit((string)$value)||(int)$value<1)e('شناسه عضو نامعتبر است',422);$lists[$key][(int)$value]=(int)$value;}}
  $pdo=Db::pdo();try{$pdo->beginTransaction();
    if($id){if(!Db::one('SELECT id FROM radio_channels WHERE id=? FOR UPDATE',[$id])){$pdo->rollBack();e('کانال یافت نشد',404);}Db::run('UPDATE radio_channels SET name=?,code=?,description=?,channel_type=?,match_mode=?,max_talk_ms=?,priority=?,is_active=? WHERE id=?',[$name,$code,$description,$type,$mode,$max,$priority,!empty($x['is_active'])?1:0,$id]);}
    else{Db::run('INSERT INTO radio_channels(name,code,description,channel_type,match_mode,max_talk_ms,priority,is_active) VALUES(?,?,?,?,?,?,?,?)',[$name,$code,$description,$type,$mode,$max,$priority,!empty($x['is_active'])?1:0]);$id=(int)$pdo->lastInsertId();}
    foreach(['regions'=>['radio_channel_regions','region_id'],'users'=>['radio_channel_users','user_id'],'roles'=>['radio_channel_roles','role_id']]as$key=>$spec){[$table,$column]=$spec;Db::run("DELETE FROM $table WHERE channel_id=?",[$id]);foreach(array_chunk(array_values($lists[$key]),250) as $chunk){$args=[];foreach($chunk as $memberId){$args[]=$id;$args[]=$memberId;}Db::run("INSERT INTO $table(channel_id,$column) VALUES ".implode(',',array_fill(0,count($chunk),'(?,?)')),$args);}}
    $pdo->commit();j(['ok'=>true,'id'=>$id]);
  }catch(Throwable$ex){if($pdo->inTransaction())$pdo->rollBack();error_log('radio channel save failed: '.$ex->getMessage());e('ذخیره کانال ناموفق بود؛ کد تکراری یا داده نامعتبر را بررسی کنید',500);}
}
if($op==='delete'&&$method==='POST'){
  require_admin_op($me);$id=(int)(b()['id']??0);if($id<1)e('شناسه کانال نامعتبر است',422);
  try{Db::run('UPDATE radio_channels SET is_active=0,current_speaker_id=NULL,lock_until=NULL WHERE id=?',[$id]);j(['ok'=>true,'id'=>$id]);}catch(Throwable$ex){error_log('radio channel deactivate failed: '.$ex->getMessage());e('غیرفعال‌سازی کانال ناموفق بود',500);}
}
if($op==='access'&&$method==='GET')j(['ok'=>true,'allowed'=>true,'role_id'=>(int)$me['role_id'],'can_manage'=>has_radio_permission($me)]);
if($op==='bootstrap'&&$method==='GET'){ require_admin_op($me);$chs=Db::all('SELECT id,name,code,description,is_active,channel_type,match_mode,min_talk_ms,max_talk_ms,priority,current_speaker_id,lock_until FROM radio_channels ORDER BY priority DESC,id');[$rules,$online]=radio_admin_channel_stats($chs);foreach($chs as&$c){$c['id']=(int)$c['id'];$c['is_active']=(bool)$c['is_active'];$c['min_talk_ms']=max(1500,(int)($c['min_talk_ms']??1500));$c['max_talk_ms']=max($c['min_talk_ms'],min(120000,(int)($c['max_talk_ms']??25000)));$c['priority']=(int)$c['priority'];$c['rules']=$rules[$c['id']];$c['online_count']=$online[$c['id']];}unset($c);$roles=Db::all('SELECT id,title name FROM roles ORDER BY title');$users=Db::all("SELECT id,first_name,last_name,username,role_id FROM users WHERE is_active=1 ORDER BY first_name,last_name,id");foreach($roles as&$r){$r['id']=(int)$r['id'];$r['name']=(string)($r['name']??'');}unset($r);foreach($users as&$u){$u['id']=(int)$u['id'];$u['role_id']=(int)($u['role_id']??0);$u['name']=trim((string)($u['first_name']??'').' '.(string)($u['last_name']??''));if($u['name']==='')$u['name']=(string)($u['username']??('کاربر '.$u['id']));unset($u['first_name'],$u['last_name'],$u['username']);}unset($u);j(['ok'=>true,'channels'=>$chs,'regions'=>regions(),'roles'=>$roles,'users'=>$users,'retention_hours'=>retention_hours(),'retention_days'=>retention_days()]);}
e('عملیات بی‌سیم پشتیبانی نمی‌شود',404);
