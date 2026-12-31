<?php
ini_set('display_errors','0');
$ROOT=__DIR__.'/..';require "$ROOT/lib/Db.php";require "$ROOT/lib/RadioShiftGate.php";require "$ROOT/lib/RadioRealtime.php";require "$ROOT/lib/Jwt.php";require "$ROOT/lib/Http.php";$CONFIG=require "$ROOT/config.php";
if (method_exists('Db', 'installApiExceptionHandler')) Db::installApiExceptionHandler(($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET');

header('Content-Type: application/json; charset=utf-8');header('Cache-Control:no-store,max-age=0');header('X-Content-Type-Options:nosniff');header('Permissions-Policy:microphone=(self)');
function rj($v,$s=200){ Http::directJson($v,(int)$s); }function re($m,$s=400){
    $body=['ok'=>false,'error'=>$m];
    if($s===403)$body['error_code']='radio_access_denied';
    rj($body,$s);
}function rb(){ $x=json_decode(file_get_contents('php://input'),true);return is_array($x)?$x:$_POST;}
function te($t){static $c=[];if(isset($c[$t]))return$c[$t];$r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$t]);return$c[$t]=(int)($r['c']??0)>0;}function ce($t,$c){static$x=[];$k="$t.$c";if(isset($x[$k]))return$x[$k];$r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?",[$t,$c]);return$x[$k]=(int)($r['c']??0)>0;}
// Radio schema is provisioned by deployment migrations, never by requests.
function au(){
 global $CONFIG;
 $tok=Http::bearer();$p=$tok?Jwt::verify($tok,$CONFIG['jwt_secret']):null;
 if(!Jwt::isAccessPayload($p)||empty($p['sub']))re('توکن منقضی یا نامعتبر است',401);
 $dt=$p['dt']??'web';$deviceId=(string)($p['device_id']??'');
 // One indexed read; session status is never cached across polls.
 $deviceMatch=$deviceId!==''?' AND s.device_id=?':'';
 $args=$deviceId!==''?[$dt,$deviceId,$p['sub']]:[$dt,$p['sub']];
 $u=Db::one("SELECT u.*,r.title role_title,r.level,r.is_admin,
   s.user_id AS __radio_session_uid,s.device_id AS __radio_session_device,s.revoked_at AS __radio_session_revoked
   FROM users u LEFT JOIN roles r ON r.id=u.role_id
   LEFT JOIN user_sessions s ON s.user_id=u.id AND s.device_type=?".$deviceMatch."
   WHERE u.id=? LIMIT 1",$args);
 if(!$u||!(int)$u['is_active'])re('کاربر نامعتبر است',401);
 if(!in_array($dt,['web','android'],true)||empty($u['allow_'.$dt]))re('دسترسی این دستگاه غیرفعال شده است',403);
 if(!empty($u['must_change_pw']))re('برای ادامه ابتدا رمز عبور پیش‌فرض را تغییر دهید',403);
 $s=$u['__radio_session_uid']===null?null:['device_id'=>$u['__radio_session_device'],'revoked_at'=>$u['__radio_session_revoked']];
 unset($u['__radio_session_uid'],$u['__radio_session_device'],$u['__radio_session_revoked']);
 $unlimitedRole=$dt==='web'&&in_array($u['role_title']??'',['مدیر کل','رییس اداره بازرسی','نیروی اداری ارشد'],true);
 if(!$s||$s['revoked_at']||(!$unlimitedRole&&(string)$s['device_id']!==$deviceId))re('نشست منقضی یا باطل شده است',401);
  $u['__radio_dt']=$dt;$u['__radio_device_id']=$deviceId;
 return $u;
}
function ch($id){$c=Db::one('SELECT c.*,u.first_name AS __speaker_first,u.last_name AS __speaker_last,u.username AS __speaker_username,r.title AS __speaker_role FROM radio_channels c LEFT JOIN users u ON u.id=c.current_speaker_id LEFT JOIN roles r ON r.id=u.role_id WHERE c.id=? AND c.is_active=1',[(int)$id]);if(!$c)re('کانال بی‌سیم یافت نشد',404);return$c;}
// Batch channel access rules for the channel-list refresh (3 queries in total
// instead of 3 per channel). Never cache across requests or users.
function radio_rules_prefetch(array $channelIds): void {
 global $RADIO_RULE_CACHE;
 $ids=array_values(array_unique(array_filter(array_map('intval',$channelIds),static fn($n)=>$n>0)));
 $RADIO_RULE_CACHE=[];
 foreach($ids as $id)$RADIO_RULE_CACHE[$id]=['regions'=>[],'users'=>[],'roles'=>[]];
 if(!$ids)return;
 $marks=implode(',',array_fill(0,count($ids),'?'));
 foreach(['regions'=>['radio_channel_regions','region_id'],'users'=>['radio_channel_users','user_id'],'roles'=>['radio_channel_roles','role_id']] as $key=>$spec){
   [$table,$column]=$spec;
   try {$rows=Db::all("SELECT channel_id,$column v FROM $table WHERE channel_id IN ($marks)",$ids);}
   catch(Throwable $e){error_log('radio channel rules unavailable: '.$e->getMessage());re('تنظیمات دسترسی کانال بی‌سیم در دسترس نیست',503);}
   foreach($rows as $row){$id=(int)$row['channel_id'];if(isset($RADIO_RULE_CACHE[$id]))$RADIO_RULE_CACHE[$id][$key][]=(int)$row['v'];}
 }
}
function rules($id){
 global $RADIO_RULE_CACHE;
 $id=(int)$id;
 if(isset($RADIO_RULE_CACHE[$id]))return $RADIO_RULE_CACHE[$id];
 $a=['regions'=>[],'users'=>[],'roles'=>[]];
 // One indexed UNION read instead of three separate MySQL round trips on
 // every voice poll. Missing rule tables remain a hard fail-closed error.
 try {
  $rows=Db::all("SELECT 'regions' AS kind,region_id AS v FROM radio_channel_regions WHERE channel_id=?
    UNION ALL SELECT 'users' AS kind,user_id AS v FROM radio_channel_users WHERE channel_id=?
    UNION ALL SELECT 'roles' AS kind,role_id AS v FROM radio_channel_roles WHERE channel_id=?",[$id,$id,$id]);
  foreach($rows as $row){$kind=(string)($row['kind']??'');if(array_key_exists($kind,$a))$a[$kind][]=(int)$row['v'];}
 }catch(Throwable $e){error_log('radio channel rules unavailable: '.$e->getMessage());re('تنظیمات دسترسی کانال بی‌سیم در دسترس نیست',503);}
 return $a;
}
function uregion($u){static $resolved=[];$uid=(int)$u['id'];if(array_key_exists($uid,$resolved))return $resolved[$uid];foreach(['region_id','area_id','zone_id','district_id']as$c)if(array_key_exists($c,$u)&&!empty($u[$c]))return $resolved[$uid]=(int)$u[$c];foreach(['user_regions','user_region']as$t)if(te($t)&&ce($t,'user_id'))foreach(['region_id','area_id','zone_id']as$c)if(ce($t,$c)){$r=Db::one("SELECT $c v FROM $t WHERE user_id=? LIMIT 1",[$u['id']]);if($r&&$r['v']!==null)return $resolved[$uid]=(int)$r['v'];}return $resolved[$uid]=0;}
function okch($c,$u){$r=rules($c['id']);$g=[];if($r['regions'])$g[]=in_array(uregion($u),$r['regions'],true);if($r['roles'])$g[]=in_array((int)$u['role_id'],$r['roles'],true);if($r['users'])$g[]=in_array((int)$u['id'],$r['users'],true);if(!$g)return true;return($c['match_mode']??'OR')==='AND'?!in_array(false,$g,true):in_array(true,$g,true);}
function ec($id,$u){$c=ch($id);if(!okch($c,$u))re('شما عضو این کانال نیستید',403);return$c;}function logx($cid,$uid,$ev,$m=[]){if(te('radio_logs'))try{Db::run('INSERT INTO radio_logs(channel_id,user_id,event_type,meta_json) VALUES(?,?,?,?)',[$cid,$uid,$ev,json_encode($m,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES)]);}catch(Throwable$e){}}
function canListenAll($u){$level=(int)($u['level']??0);return $level>=1&&$level<=4;}
function requireListenAll($u){if(!canListenAll($u))re('این قابلیت فقط برای سمت‌های سطح ۱ تا ۴ فعال است',403);}
function radio_active_speakers(){
  return Db::all("SELECT c.id channel_id,c.name channel_name,u.id speaker_id,u.first_name,u.last_name,u.username,r.title speaker_role FROM radio_channels c JOIN users u ON u.id=c.current_speaker_id LEFT JOIN roles r ON r.id=u.role_id WHERE c.is_active=1 AND c.lock_until>NOW() ORDER BY c.id");
}
// Bounded long polling for shared-host PHP: at most six concurrent worker slots,
// maximum 3.5 seconds per request. Overflow immediately falls back to regular polling.
function radio_wait_for_change($readMessages,$isBusy){
  $requested=max(0,min(3500,(int)($_GET['wait_ms']??0)));
  // Shared hosting limits this account to a small number of concurrent MySQL
  // connections. A long poll repeatedly disconnects/reconnects and occupies a
  // PHP worker while waiting. Default to one immediate indexed read per poll.
  // Dedicated servers may explicitly opt in to bounded long polling.
  if($requested<1000 || getenv('KHATYAR_RADIO_LONG_POLL')!=='1')return [$readMessages(),false];
  $slot=null;
  $dir=sys_get_temp_dir();
  for($i=0;$i<6;$i++){
    $handle=@fopen($dir.'/khatyar-radio-wait-'.$i.'.lock','c');
    if($handle&&@flock($handle,LOCK_EX|LOCK_NB)){$slot=$handle;break;}
    if($handle)@fclose($handle);
  }
  if(!$slot)return [$readMessages(),false];
  $started=microtime(true);
  try {
    $messages=$readMessages();
    while(!$messages && !$isBusy() && (microtime(true)-$started)*1000<$requested){
      Db::releaseIdle();
      usleep(700000);
      $messages=$readMessages();
    }
    return [$messages,true];
  } finally {
    @flock($slot,LOCK_UN);
    @fclose($slot);
  }
}
function radio_audio_sig($id,$exp,$uid,$dt,$deviceId){global $CONFIG;return hash_hmac('sha256',((int)$id).'|'.((int)$exp).'|'.((int)$uid).'|'.$dt.'|'.$deviceId,(string)$CONFIG['jwt_secret']);}
function radio_audio_url($id,$uid,$u){$dt=(string)($u['__radio_dt']??'');$deviceId=(string)($u['__radio_device_id']??'');if(!in_array($dt,['web','android'],true)||$deviceId==='')re('نشست معتبر برای فایل صوتی وجود ندارد',401);$exp=time()+900;$sig=radio_audio_sig($id,$exp,$uid,$dt,$deviceId);return '/api/radio-api-v2.php?op=audio&id='.(int)$id.'&exp='.$exp.'&uid='.(int)$uid.'&dt='.rawurlencode($dt).'&device_id='.rawurlencode($deviceId).'&sig='.$sig;}
function radio_audio_signed_user(){
 global $CONFIG;
 $id=(int)($_GET['id']??0);$exp=(int)($_GET['exp']??0);$uid=(int)($_GET['uid']??0);
 $dt=(string)($_GET['dt']??'');$deviceId=(string)($_GET['device_id']??'');$sig=(string)($_GET['sig']??'');
 if(!$id||!$uid||!in_array($dt,['web','android'],true)||$deviceId===''||$exp<time()||!$sig||!hash_equals(radio_audio_sig($id,$exp,$uid,$dt,$deviceId),$sig))re('لینک صوتی نامعتبر یا منقضی است',401);
 $sql="SELECT u.*,r.title role_title,r.level,r.is_admin,s.device_id AS __radio_device_id,s.device_type AS __radio_dt,s.revoked_at AS __radio_session_revoked FROM users u LEFT JOIN roles r ON r.id=u.role_id INNER JOIN user_sessions s ON s.user_id=u.id AND s.device_type=? AND s.device_id=? WHERE u.id=? AND u.is_active=1 AND u.allow_".$dt."=1 AND s.revoked_at IS NULL LIMIT 1";
 $u=Db::one($sql,[$dt,$deviceId,$uid]);
 if(!$u)re('نشست صوتی منقضی یا باطل شده است',401);
 return $u;
}
$op=$_GET['op']??$_POST['op']??'state';$method=$_SERVER['REQUEST_METHOD']??'GET';
// MediaPlayer uses the scoped signed URL, without a bearer header.
$u=($op==='audio'&&$method==='GET'&&isset($_GET['sig']))?radio_audio_signed_user():au();
// A phone polls frequently. Never run schema DDL or repeated
// INFORMATION_SCHEMA probes on that hot path: they can exhaust shared-host DB
// connections under concurrent clients. Tables are installed by migrations.
// Schema changes are migration-only; settings and bootstrap are DML only.
function radio_listen_all_column(): bool {
  return ce('radio_user_settings','listen_all');
}
// Operators at levels 1–4 change exactly the same global setting as the website.
// Do not persist a per-user radio gate or override the role's own exemption.
if($op==='shift-limit-set'&&$method==='POST'){
  if(!canListenAll($u))re('تغییر محدودیت عمومی بی‌سیم فقط برای سطوح ۱ تا ۴ مجاز است',403);
  $payload=rb();
  if(!array_key_exists('enabled',$payload)||!is_bool($payload['enabled']))re('وضعیت محدودیت معتبر نیست',422);
  $enabled=$payload['enabled'];
  Db::run("INSERT INTO app_settings(`key`,`value`) VALUES('radio_limit_to_shift',?) ON DUPLICATE KEY UPDATE value=VALUES(value)",[$enabled?'1':'0']);
  $stored=kh_radio_shift_enabled();
  if($stored!==$enabled)re('تنظیم سراسری بی‌سیم ذخیره نشد؛ دوباره تلاش کنید',500);
  rj(['ok'=>true,'radio_limit_to_shift'=>$stored,'global_shift_restricted'=>$stored]);
}
// Frequent policy refresh needs only authentication and the global setting.
if($op==='policy'&&$method==='GET')rj(['ok'=>true,'global_shift_restricted'=>kh_radio_shift_enabled()]);
if(in_array($op,['presence','take','send','poll','poll-all','archive','responsible-recent','latest-three','realtime-ticket'],true))kh_radio_shift_require($u);
if($op==='realtime-ticket'&&$method==='GET'){
  $settings=Db::one('SELECT enabled,channel_id,'.(radio_listen_all_column()?'listen_all':'0 AS listen_all').' FROM radio_user_settings WHERE user_id=?',[$u['id']]);
  if(!$settings||empty($settings['enabled']))re('بی‌سیم برای این نشست فعال نیست',403);
  $requestedAll=!empty($_GET['listen_all']);if($requestedAll)requireListenAll($u);
  $listenAll=canListenAll($u)&&($requestedAll||!empty($settings['listen_all']));$channels=[];
  if($listenAll){$rows=Db::all('SELECT id FROM radio_channels WHERE is_active=1 ORDER BY id');$channels=array_map('intval',array_column($rows,'id'));}
  else{$cid=(int)($_GET['channel_id']??$settings['channel_id']??0);if(!$cid)re('ابتدا کانال بی‌سیم را انتخاب کنید',409);ec($cid,$u);$channels=[$cid];}
  if(!$channels)re('کانال مجازی فعالی برای دریافت وجود ندارد',403);
  $ticket=kh_radio_realtime_ticket(['user_id'=>(int)$u['id'],'device_id'=>(string)$u['__radio_device_id'],'device_type'=>(string)$u['__radio_dt'],'listen_all'=>$listenAll,'channels'=>$channels,'expires_at'=>time()+45]);
  if(!$ticket)re('مسیر اعلان زنده موقتاً در دسترس نیست',503);
  rj(['ok'=>true,'ticket'=>$ticket,'expires_in'=>45,'listen_all'=>$listenAll]);
}
if(($op==='channels'&&$method==='GET')||($op==='bootstrap'&&$method==='POST')){$rows=Db::all('SELECT c.*,(SELECT MAX(m.id) FROM radio_messages m WHERE m.channel_id=c.id) AS latest_id FROM radio_channels c WHERE c.is_active=1 ORDER BY c.priority DESC,c.id');$o=[];radio_rules_prefetch(array_column($rows,'id'));foreach($rows as$c)if(okch($c,$u)){$o[]=['id'=>(int)$c['id'],'name'=>$c['name'],'code'=>$c['code'],'description'=>$c['description'],'channel_type'=>$c['channel_type']??'custom','min_talk_ms'=>(int)($c['min_talk_ms']??1500),'max_talk_ms'=>(int)($c['max_talk_ms']??25000),'priority'=>(int)($c['priority']??0),'busy'=>!empty($c['current_speaker_id'])&&strtotime((string)$c['lock_until'])>time(),'speaker_id'=>$c['current_speaker_id']?(int)$c['current_speaker_id']:null,'last_message_id'=>(int)($c['latest_id']??0)];}$s=Db::one('SELECT enabled,channel_id,'.(radio_listen_all_column()?'listen_all':'0 AS listen_all').' FROM radio_user_settings WHERE user_id=?',[$u['id']]);$cid=(int)($s['channel_id']??($o[0]['id']??0));$allowed=canListenAll($u);$listenAll=$allowed&&$s&&!empty($s['listen_all']);$globalRestricted=kh_radio_shift_enabled();$restricted=!kh_radio_shift_responsible($u)&&$globalRestricted;$shiftStart=kh_radio_shift_started_at($u);$shiftAllowed=!$restricted||$shiftStart!==null;if($op==='bootstrap'){if(!$shiftAllowed)re('بی‌سیم فقط هنگام حضور در شیفت کاری فعال است. ابتدا ورود خود را ثبت کنید.',403);$ids=array_column($o,'id');if(!$ids)re('هیچ کانال مجازی برای حساب شما دریافت نشد.',403);$requested=(int)(rb()['channel_id']??0);$cid=in_array($requested,$ids,true)?$requested:(in_array($cid,$ids,true)?$cid:$ids[0]);Db::run('INSERT INTO radio_user_settings(user_id,enabled,channel_id) VALUES(?,1,?) ON DUPLICATE KEY UPDATE enabled=1,channel_id=VALUES(channel_id)',[$u['id'],$cid]);$s=['enabled'=>1];}$allMax=0;if($allowed){$x=Db::one('SELECT MAX(m.id) m FROM radio_messages m JOIN radio_channels c ON c.id=m.channel_id WHERE c.is_active=1');$allMax=(int)($x['m']??0);}rj(['ok'=>true,'bootstrap_version'=>1,'channels'=>$o,'enabled'=>$s?(bool)$s['enabled']:true,'channel_id'=>$cid,'listen_all_allowed'=>$allowed,'listen_all'=>$listenAll,'listen_all_last_message_id'=>$allMax,'shift_restricted'=>$restricted,'global_shift_restricted'=>$globalRestricted,'radio_limit_to_shift'=>$globalRestricted,'shift_limit_toggle_allowed'=>canListenAll($u),'shift_allowed'=>$shiftAllowed,'shift_started_at'=>$shiftStart]);}
if($op==='state'&&$method==='GET'){$s=Db::one('SELECT enabled,channel_id FROM radio_user_settings WHERE user_id=?',[$u['id']]);$cid=(int)($s['channel_id']??0);$c=$cid?ec($cid,$u):null;rj(['ok'=>true,'enabled'=>$s?(bool)$s['enabled']:true,'channel'=>$c?['id'=>(int)$c['id'],'name'=>$c['name'],'busy'=>!empty($c['current_speaker_id'])&&strtotime((string)$c['lock_until'])>time(),'speaker_id'=>$c['current_speaker_id']?(int)$c['current_speaker_id']:null]:null]);}
if($op==='presence'&&$method==='POST'){$cid=(int)(rb()['channel_id']??0);ec($cid,$u);Db::run('INSERT INTO radio_presence(channel_id,user_id,last_seen_at) VALUES(?,?,NOW()) ON DUPLICATE KEY UPDATE last_seen_at=NOW()',[$cid,$u['id']]);rj(['ok'=>true]);}
if($op==='settings'&&$method==='POST'){$b=rb();$cid=(int)($b['channel_id']??0);if($cid)ec($cid,$u);$en=!empty($b['enabled'])?1:0;if(!empty($b['listen_all']))requireListenAll($u);$la=(!empty($b['listen_all'])&&canListenAll($u))?1:0;if(radio_listen_all_column()){if(array_key_exists('listen_all',$b)){Db::run('INSERT INTO radio_user_settings(user_id,enabled,channel_id,listen_all) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE enabled=VALUES(enabled),channel_id=VALUES(channel_id),listen_all=VALUES(listen_all)',[$u['id'],$en,$cid?:null,$la]);}else{Db::run('INSERT INTO radio_user_settings(user_id,enabled,channel_id) VALUES(?,?,?) ON DUPLICATE KEY UPDATE enabled=VALUES(enabled),channel_id=VALUES(channel_id)',[$u['id'],$en,$cid?:null]);}}else{if($la)re('قابلیت شنود همه کانال‌ها نیازمند اجرای مهاجرت دیتابیس است',503);Db::run('INSERT INTO radio_user_settings(user_id,enabled,channel_id) VALUES(?,?,?) ON DUPLICATE KEY UPDATE enabled=VALUES(enabled),channel_id=VALUES(channel_id)',[$u['id'],$en,$cid?:null]);}rj(['ok'=>true,'enabled'=>(bool)$en,'channel_id'=>$cid,'listen_all'=>(bool)$la]);}
if($op==='take'&&$method==='POST'){$cid=(int)(rb()['channel_id']??0);$c=ec($cid,$u);$pdo=Db::pdo();$pdo->beginTransaction();try{$row=Db::one('SELECT current_speaker_id,lock_until,(lock_until>NOW()) AS active_lease FROM radio_channels WHERE id=? FOR UPDATE',[$cid]);if(!empty($row['current_speaker_id'])&&!empty($row['active_lease'])&&(int)$row['current_speaker_id']!==(int)$u['id']){$pdo->rollBack();re('کانال در حال استفاده است',409);}$minMs=max(1500,min(120000,(int)($c['min_talk_ms']??1500)));$maxMs=max($minMs,min(120000,(int)($c['max_talk_ms']??25000)));$ms=$maxMs;Db::run('UPDATE radio_channels SET current_speaker_id=?,lock_until=DATE_ADD(NOW(),INTERVAL ? SECOND) WHERE id=?',[$u['id'],ceil($ms/1000),$cid]);$pdo->commit();logx($cid,$u['id'],'take',['max_talk_ms'=>$ms]);$name=trim(($u['first_name']??'').' '.($u['last_name']??''))?:($u['username']??'کاربر');rj(['ok'=>true,'channel_id'=>$cid,'speaker_id'=>(int)$u['id'],'speaker_name'=>$name,'lease_ms'=>$ms]);}catch(Throwable$e){if($pdo->inTransaction())$pdo->rollBack();re('گرفتن کانال ناموفق بود',500);}}
if($op==='release'&&$method==='POST'){$cid=(int)(rb()['channel_id']??0);ec($cid,$u);Db::run('UPDATE radio_channels SET current_speaker_id=NULL,lock_until=NULL WHERE id=? AND current_speaker_id=?',[$cid,$u['id']]);logx($cid,$u['id'],'release');rj(['ok'=>true]);}
// Allow up to 120 seconds after the speaking lease for Android to finalize
// and upload the already-compressed AAC file on slow mobile networks. This is
// not extra speaking time; a newer speaker replaces the lease and invalidates
// the old sender before this upload window can be used.
if($op==='send'&&$method==='POST'){$cid=(int)($_POST['channel_id']??0);$c=ec($cid,$u);$row=Db::one('SELECT current_speaker_id,lock_until,(lock_until>=DATE_SUB(NOW(),INTERVAL 120 SECOND)) AS upload_window_valid FROM radio_channels WHERE id=?',[$cid]);if((int)($row['current_speaker_id']??0)!==(int)$u['id']||empty($row['upload_window_valid']))re('مجوز صحبت شما منقضی شده است',409);$min=(int)($c['min_talk_ms']??1500);$max=max($min,(int)($c['max_talk_ms']??25000));$duration=(int)($_POST['duration_ms']??0);if($duration<$min)re('مدت پیام صوتی کمتر از حداقل مجاز است',422);$duration=min($max,$duration);if(empty($_FILES['audio']['tmp_name']))re('فایل صوتی ارسال نشده است');$f=$_FILES['audio'];if((int)$f['size']>160000)re('فایل صوتی بیش از حد مجاز است',413);$mime=(string)($f['type']??'audio/mp4');if(!preg_match('~^(audio/(mp4|m4a|aac|webm|mpeg)|video/mp4)$~i',$mime))re('فرمت صوتی مجاز نیست',415);$dir=__DIR__.'/uploads/radio';if(!is_dir($dir)&&!@mkdir($dir,0750,true))re('فضای ذخیره بی‌سیم قابل ایجاد نیست',500);$name=trim(($u['first_name']??'').' '.($u['last_name']??''))?:($u['username']??'کاربر');$pdo=Db::pdo();$pdo->beginTransaction();$path='';try{Db::run('INSERT INTO radio_messages(channel_id,sender_id,sender_name,audio_path,mime_type,duration_ms,bytes_size) VALUES(?,?,?,?,?,?,?)',[$cid,$u['id'],$name,'pending',$mime,$duration,(int)$f['size']]);$id=(int)$pdo->lastInsertId();if($id<=0)throw new RuntimeException('radio message id unavailable');$path=$dir.'/'.$id.'.m4a';if(!@move_uploaded_file($f['tmp_name'],$path))throw new RuntimeException('radio audio file move failed');Db::run('UPDATE radio_messages SET audio_path=? WHERE id=?',['uploads/radio/'.$id.'.m4a',$id]);$pdo->commit();}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();if($path!==''&&is_file($path))@unlink($path);error_log('radio send persistence failed: '.$e->getMessage());re('ذخیره پیام صوتی ناموفق بود',500);}$radioPublished=kh_radio_realtime_publish($cid,$id);if(!$radioPublished)error_log('radio_realtime_publish_failed channel='.$cid.' message='.$id);Db::run('UPDATE radio_channels SET current_speaker_id=NULL,lock_until=NULL WHERE id=? AND current_speaker_id=?',[$cid,$u['id']]);logx($cid,$u['id'],'send',['message_id'=>$id,'duration_ms'=>$duration]);rj(['ok'=>true,'message'=>['id'=>$id,'channel_id'=>$cid,'sender_id'=>(int)$u['id'],'sender_name'=>$name,'duration_ms'=>$duration,'audio_url'=>radio_audio_url($id,(int)$u['id'],$u)]]);}
if($op==='poll-all'&&$method==='GET'){requireListenAll($u);$after=max(0,(int)($_GET['after']??0));if(!empty($_GET['initialize'])){$latest=Db::one('SELECT COALESCE(MAX(m.id),0) last_message_id FROM radio_messages m JOIN radio_channels c ON c.id=m.channel_id WHERE c.is_active=1');rj(['ok'=>true,'messages'=>[],'last_message_id'=>(int)$latest['last_message_id']]);}$rows=Db::all('SELECT * FROM radio_channels WHERE is_active=1');$ids=[];$names=[];foreach($rows as$c){$ids[]=(int)$c['id'];$names[(int)$c['id']]=$c['name'];}if(!$ids)rj(['ok'=>true,'messages'=>[],'active_speakers'=>[]]);$ph=implode(',',array_fill(0,count($ids),'?'));$params=$ids;$params[]=$after;[$msgs,$held]=radio_wait_for_change(
  fn()=>Db::all("SELECT id,channel_id,sender_id,sender_name,duration_ms,bytes_size,created_at FROM radio_messages WHERE channel_id IN ($ph) AND id>? AND created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) ORDER BY id ASC LIMIT 30",$params),
  fn()=>!empty(Db::one("SELECT id FROM radio_channels WHERE is_active=1 AND current_speaker_id IS NOT NULL AND lock_until>NOW() LIMIT 1"))
);foreach($msgs as&$r){$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id'],$u);$r['channel_name']=$names[(int)$r['channel_id']]??'';}unset($r);rj(['ok'=>true,'messages'=>$msgs,'active_speakers'=>radio_active_speakers(),'long_poll'=>$held]);}
if($op==='archive'&&$method==='GET'){$cid=(int)($_GET['channel_id']??0);ec($cid,$u);$hours=max(1,min(24,(int)($_GET['hours']??24)));$before=(int)($_GET['before']??PHP_INT_MAX);$limit=max(1,min(300,(int)($_GET['limit']??100)));$rows=Db::all('SELECT id,channel_id,sender_id,sender_name,duration_ms,bytes_size,created_at FROM radio_messages WHERE channel_id=? AND id<? AND created_at>=DATE_SUB(NOW(),INTERVAL ? HOUR) ORDER BY id DESC LIMIT '.$limit,[$cid,$before,$hours]);foreach($rows as&$r)$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id'],$u);unset($r);rj(['ok'=>true,'messages'=>$rows,'hours'=>$hours]);}
if($op==='poll'&&$method==='GET'){$cid=(int)($_GET['channel_id']??0);$after=max(0,(int)($_GET['after']??0));$c=ec($cid,$u);if(!empty($_GET['initialize'])){$latest=Db::one('SELECT COALESCE(MAX(id),0) last_message_id FROM radio_messages WHERE channel_id=?',[$cid]);rj(['ok'=>true,'messages'=>[],'last_message_id'=>(int)$latest['last_message_id']]);}[$rows,$held]=radio_wait_for_change(
  fn()=>Db::all('SELECT id,channel_id,sender_id,sender_name,duration_ms,bytes_size,created_at FROM radio_messages WHERE channel_id=? AND id>? AND created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) ORDER BY id ASC LIMIT 10',[$cid,$after]),
  fn()=>!empty(Db::one('SELECT id FROM radio_channels WHERE id=? AND current_speaker_id IS NOT NULL AND lock_until>NOW() LIMIT 1',[$cid]))
);$c=$held?ch($cid):$c;foreach($rows as&$r)$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id'],$u);unset($r);$speakerName=null;$speakerRole=null;if(!empty($c['current_speaker_id'])){if((int)$c['current_speaker_id']===(int)$u['id']){$speakerName='شما';$speakerRole=$u['role_title']??'';}else{$speakerName=trim(($c['__speaker_first']??'').' '.($c['__speaker_last']??''))?:($c['__speaker_username']??'کاربر');$speakerRole=$c['__speaker_role']??'';}}rj(['ok'=>true,'messages'=>$rows,'busy'=>!empty($c['current_speaker_id'])&&strtotime((string)$c['lock_until'])>time(),'speaker_id'=>$c['current_speaker_id']?(int)$c['current_speaker_id']:null,'speaker_name'=>$speakerName,'speaker_role'=>$speakerRole,'long_poll'=>$held]);}
if($op==='responsible-recent'&&$method==='GET'){$cid=(int)($_GET['channel_id']??0);ec($cid,$u);$sql='SELECT m.id,m.channel_id,m.sender_id,m.sender_name,m.duration_ms,m.bytes_size,m.created_at,r.title role_title,r.level role_level FROM radio_messages m INNER JOIN users su ON su.id=m.sender_id INNER JOIN roles r ON r.id=su.role_id WHERE m.channel_id=? AND m.created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) AND r.level BETWEEN 1 AND 5 ORDER BY m.created_at DESC,m.id DESC LIMIT 3';$rows=Db::all($sql,[$cid]);foreach($rows as&$r){$r['role_level']=(int)$r['role_level'];$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id'],$u);}unset($r);rj(['ok'=>true,'messages'=>$rows]);}
if($op==='latest-three'&&$method==='GET'){$cid=(int)($_GET['channel_id']??0);ec($cid,$u);$sql='SELECT m.id,m.channel_id,m.sender_id,m.sender_name,m.duration_ms,m.bytes_size,m.created_at,r.title role_title FROM radio_messages m LEFT JOIN users su ON su.id=m.sender_id LEFT JOIN roles r ON r.id=su.role_id WHERE m.channel_id=? AND m.created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) ORDER BY m.created_at DESC,m.id DESC LIMIT 3';$rows=Db::all($sql,[$cid]);foreach($rows as&$r)$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id'],$u);unset($r);rj(['ok'=>true,'messages'=>$rows]);}
if($op==='audio'&&$method==='GET'){kh_radio_shift_require($u); $id=(int)($_GET['id']??0);$m=Db::one('SELECT m.*,c.is_active FROM radio_messages m JOIN radio_channels c ON c.id=m.channel_id WHERE m.id=? AND m.created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR)',[$id]);if(!$m||!(int)$m['is_active'])re('پیام صوتی یافت نشد',404);if(canListenAll($u))ch($m['channel_id']);else ec($m['channel_id'],$u);$p=__DIR__.'/'.$m['audio_path'];if(!is_file($p))re('فایل صوتی یافت نشد',404);header('Content-Type: '.($m['mime_type']?:'audio/mp4'));header('Content-Length:'.filesize($p));header('Content-Disposition:inline; filename="radio-'.$id.'.m4a"');Db::releaseIdle();readfile($p);exit;}
re('عملیات بی‌سیم نامعتبر است',404);
