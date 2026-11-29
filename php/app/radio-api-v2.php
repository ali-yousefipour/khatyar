<?php
ini_set('display_errors','0');
$ROOT=__DIR__.'/..';require "$ROOT/lib/Db.php";require "$ROOT/lib/RadioShiftGate.php";require "$ROOT/lib/Jwt.php";require "$ROOT/lib/Http.php";$CONFIG=require "$ROOT/config.php";
if (method_exists('Db', 'installApiExceptionHandler')) Db::installApiExceptionHandler(($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET');

header('Content-Type: application/json; charset=utf-8');header('Cache-Control:no-store,max-age=0');header('X-Content-Type-Options:nosniff');header('Permissions-Policy:microphone=(self)');
function rj($v,$s=200){http_response_code($s);echo json_encode($v,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);exit;}function re($m,$s=400){rj(['ok'=>false,'error'=>$m],$s);}function rb(){ $x=json_decode(file_get_contents('php://input'),true);return is_array($x)?$x:$_POST;}
function te($t){static $c=[];if(isset($c[$t]))return$c[$t];$r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$t]);return$c[$t]=(int)($r['c']??0)>0;}function ce($t,$c){static$x=[];$k="$t.$c";if(isset($x[$k]))return$x[$k];$r=Db::one("SELECT COUNT(*) c FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?",[$t,$c]);return$x[$k]=(int)($r['c']??0)>0;}
function radio_schema(){try{
 Db::run("CREATE TABLE IF NOT EXISTS radio_channels(id INT UNSIGNED NOT NULL AUTO_INCREMENT,name VARCHAR(100) NOT NULL,code VARCHAR(50) NOT NULL,description VARCHAR(255) NULL,is_active TINYINT(1) NOT NULL DEFAULT 1,current_speaker_id INT NULL,lock_until DATETIME NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,PRIMARY KEY(id),UNIQUE KEY uq_radio_channels_code(code),KEY idx_radio_channels_active(is_active),KEY idx_radio_channels_speaker(current_speaker_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
 foreach([['channel_type',"VARCHAR(20) NOT NULL DEFAULT 'custom'"],['match_mode',"VARCHAR(3) NOT NULL DEFAULT 'OR'"],['min_talk_ms','INT UNSIGNED NOT NULL DEFAULT 1500'],['max_talk_ms','INT UNSIGNED NOT NULL DEFAULT 25000'],['priority','INT NOT NULL DEFAULT 0']] as $x){if(!ce('radio_channels',$x[0]))Db::run("ALTER TABLE radio_channels ADD COLUMN {$x[0]} {$x[1]}");}
 Db::run("CREATE TABLE IF NOT EXISTS radio_messages(id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,channel_id INT UNSIGNED NOT NULL,sender_id INT NOT NULL,sender_name VARCHAR(190) NOT NULL,audio_path VARCHAR(255) NOT NULL,mime_type VARCHAR(80) NOT NULL DEFAULT 'audio/mp4',duration_ms INT UNSIGNED NOT NULL DEFAULT 0,bytes_size INT UNSIGNED NOT NULL DEFAULT 0,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(id),KEY idx_radio_messages_channel_id(channel_id,id),KEY idx_radio_messages_sender(sender_id,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
 Db::run("CREATE TABLE IF NOT EXISTS radio_user_settings(user_id INT NOT NULL PRIMARY KEY,enabled TINYINT(1) NOT NULL DEFAULT 1,channel_id INT UNSIGNED NULL,updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,KEY idx_radio_user_channel(channel_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
 Db::run("CREATE TABLE IF NOT EXISTS radio_channel_regions(channel_id INT UNSIGNED NOT NULL,region_id INT NOT NULL,PRIMARY KEY(channel_id,region_id),KEY(region_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
 Db::run("CREATE TABLE IF NOT EXISTS radio_channel_users(channel_id INT UNSIGNED NOT NULL,user_id INT NOT NULL,PRIMARY KEY(channel_id,user_id),KEY(user_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
 Db::run("CREATE TABLE IF NOT EXISTS radio_channel_roles(channel_id INT UNSIGNED NOT NULL,role_id INT NOT NULL,PRIMARY KEY(channel_id,role_id),KEY(role_id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
 Db::run("CREATE TABLE IF NOT EXISTS radio_presence(channel_id INT UNSIGNED NOT NULL,user_id INT NOT NULL,last_seen_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(channel_id,user_id),KEY(channel_id,last_seen_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
 Db::run("CREATE TABLE IF NOT EXISTS radio_logs(id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,channel_id INT UNSIGNED NULL,user_id INT NULL,event_type VARCHAR(40) NOT NULL,meta_json TEXT NULL,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(id),KEY(channel_id,id)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
 $cnt=Db::one('SELECT COUNT(*) c FROM radio_channels');if((int)($cnt['c']??0)===0){foreach([['عمومی','general','کانال عمومی ارتباط خطیار'],['مدیریت','management','ارتباط مدیریت و مسئولین'],['بازرسی','inspection','ارتباط واحد بازرسی'],['عملیات خطوط','field','ارتباط عملیات میدانی خطوط']] as $c)Db::run("INSERT INTO radio_channels(name,code,description) VALUES(?,?,?) ON DUPLICATE KEY UPDATE name=VALUES(name),description=VALUES(description),is_active=1",$c);}
}catch(Throwable $e){error_log('radio_schema bootstrap failed: '.$e->getMessage());}}
function au(){
 global $CONFIG;
 $tok=Http::bearer();$p=$tok?Jwt::verify($tok,$CONFIG['jwt_secret']):null;
 if(!Jwt::isAccessPayload($p)||empty($p['sub']))re('توکن منقضی یا نامعتبر است',401);
 $u=Db::one("SELECT u.*,r.title role_title,r.level,r.is_admin FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.id=? LIMIT 1",[$p['sub']]);
 if(!$u||!(int)$u['is_active'])re('کاربر نامعتبر است',401);
 $dt=$p['dt']??'web';$deviceId=(string)($p['device_id']??'');
 if(!in_array($dt,['web','android'],true)||empty($u['allow_'.$dt]))re('دسترسی این دستگاه غیرفعال شده است',403);
 // Match the signed device, as in index.php; another browser may have a newer session.
 if($deviceId!==''){
   $s=Db::one("SELECT device_id,revoked_at FROM user_sessions WHERE user_id=? AND device_type=? AND device_id=? LIMIT 1",[$u['id'],$dt,$deviceId]);
 }else{
   $s=Db::one("SELECT device_id,revoked_at FROM user_sessions WHERE user_id=? AND device_type=? LIMIT 1",[$u['id'],$dt]);
 }
 $unlimitedRole=$dt==='web'&&in_array($u['role_title']??'',['مدیر کل','رییس اداره بازرسی','نیروی اداری ارشد'],true);
 if(!$s||$s['revoked_at']||(!$unlimitedRole&&(string)$s['device_id']!==$deviceId))re('نشست منقضی یا باطل شده است',401);
 return $u;
}
function ch($id){$c=Db::one('SELECT * FROM radio_channels WHERE id=? AND is_active=1',[(int)$id]);if(!$c)re('کانال بی‌سیم یافت نشد',404);return$c;}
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
function uregion($u){foreach(['region_id','area_id','zone_id','district_id']as$c)if(array_key_exists($c,$u)&&!empty($u[$c]))return(int)$u[$c];foreach(['user_regions','user_region']as$t)if(te($t)&&ce($t,'user_id'))foreach(['region_id','area_id','zone_id']as$c)if(ce($t,$c)){$r=Db::one("SELECT $c v FROM $t WHERE user_id=? LIMIT 1",[$u['id']]);if($r&&$r['v']!==null)return(int)$r['v'];}return 0;}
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
function radio_audio_sig($id,$exp,$uid){global $CONFIG;return hash_hmac('sha256',((int)$id).'|'.((int)$exp).'|'.((int)$uid),(string)$CONFIG['jwt_secret']);}
function radio_audio_url($id,$uid){$exp=time()+900;return '/api/radio-api-v2.php?op=audio&id='.(int)$id.'&exp='.$exp.'&uid='.(int)$uid.'&sig='.radio_audio_sig($id,$exp,$uid);}
function radio_audio_signed_user(){global $CONFIG;$id=(int)($_GET['id']??0);$exp=(int)($_GET['exp']??0);$uid=(int)($_GET['uid']??0);$sig=(string)($_GET['sig']??'');if(!$id||!$uid||$exp<time()||!$sig||!hash_equals(radio_audio_sig($id,$exp,$uid),$sig))re('لینک صوتی نامعتبر یا منقضی است',401);$u=Db::one("SELECT u.*,r.title role_title,r.level,r.is_admin FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.id=? LIMIT 1",[$uid]);if(!$u||!(int)$u['is_active'])re('کاربر نامعتبر است',401);return $u;}
$op=$_GET['op']??$_POST['op']??'state';$method=$_SERVER['REQUEST_METHOD']??'GET';
// MediaPlayer uses the scoped signed URL, without a bearer header.
$u=($op==='audio'&&$method==='GET'&&isset($_GET['sig']))?radio_audio_signed_user():au();
// A phone polls every ~2 seconds. Never run CREATE/ALTER TABLE or repeated
// INFORMATION_SCHEMA probes on that hot path: they can exhaust shared-host DB
// connections under concurrent clients. Channel loading/settings are the only
// bootstrap points; live requests use the already prepared schema.
// Tables are installed by the deployment migration; never run CREATE/ALTER
// and repeated INFORMATION_SCHEMA probes from frequent read-only radio GETs.
// Keep legacy on-demand bootstrap limited to the infrequent settings mutation.
if($op==='settings'&&$method==='POST') radio_schema();
function radio_listen_all_column(): bool {
  try { return ce('radio_user_settings','listen_all'); }
  catch(Throwable $e) { error_log('radio listen_all column check failed: '.$e->getMessage()); return false; }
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
if(in_array($op,['presence','take','send','poll','poll-all','archive','responsible-recent','latest-three'],true))kh_radio_shift_require($u);
if($op==='channels'&&$method==='GET'){$rows=Db::all('SELECT * FROM radio_channels WHERE is_active=1 ORDER BY priority DESC,id');$o=[];radio_rules_prefetch(array_column($rows,'id'));foreach($rows as$c)if(okch($c,$u)){$lm=Db::one('SELECT MAX(id) m FROM radio_messages WHERE channel_id=?',[$c['id']]);$o[]=['id'=>(int)$c['id'],'name'=>$c['name'],'code'=>$c['code'],'description'=>$c['description'],'channel_type'=>$c['channel_type']??'custom','min_talk_ms'=>(int)($c['min_talk_ms']??1500),'max_talk_ms'=>(int)($c['max_talk_ms']??25000),'priority'=>(int)($c['priority']??0),'busy'=>!empty($c['current_speaker_id'])&&strtotime((string)$c['lock_until'])>time(),'speaker_id'=>$c['current_speaker_id']?(int)$c['current_speaker_id']:null,'last_message_id'=>(int)($lm['m']??0)];}$s=Db::one('SELECT enabled,channel_id,'.(radio_listen_all_column()?'listen_all':'0 AS listen_all').' FROM radio_user_settings WHERE user_id=?',[$u['id']]);$cid=(int)($s['channel_id']??($o[0]['id']??0));$allowed=canListenAll($u);$listenAll=$allowed&&$s&&!empty($s['listen_all']);$allMax=0;if($allowed){$x=Db::one('SELECT MAX(m.id) m FROM radio_messages m JOIN radio_channels c ON c.id=m.channel_id WHERE c.is_active=1');$allMax=(int)($x['m']??0);}rj(['ok'=>true,'channels'=>$o,'enabled'=>$s?(bool)$s['enabled']:true,'channel_id'=>$cid,'listen_all_allowed'=>$allowed,'listen_all'=>$listenAll,'listen_all_last_message_id'=>$allMax,'shift_restricted'=>kh_radio_shift_restricted($u),'global_shift_restricted'=>kh_radio_shift_enabled(),'radio_limit_to_shift'=>kh_radio_shift_enabled(),'shift_limit_toggle_allowed'=>canListenAll($u),'shift_allowed'=>kh_radio_shift_allowed($u),'shift_started_at'=>kh_radio_shift_started_at($u)]);}
if($op==='state'&&$method==='GET'){$s=Db::one('SELECT enabled,channel_id FROM radio_user_settings WHERE user_id=?',[$u['id']]);$cid=(int)($s['channel_id']??0);$c=$cid?ec($cid,$u):null;rj(['ok'=>true,'enabled'=>$s?(bool)$s['enabled']:true,'channel'=>$c?['id'=>(int)$c['id'],'name'=>$c['name'],'busy'=>!empty($c['current_speaker_id'])&&strtotime((string)$c['lock_until'])>time(),'speaker_id'=>$c['current_speaker_id']?(int)$c['current_speaker_id']:null]:null]);}
if($op==='presence'&&$method==='POST'){$cid=(int)(rb()['channel_id']??0);ec($cid,$u);if(te('radio_presence'))Db::run('INSERT INTO radio_presence(channel_id,user_id,last_seen_at) VALUES(?,?,NOW()) ON DUPLICATE KEY UPDATE last_seen_at=NOW()',[$cid,$u['id']]);rj(['ok'=>true]);}
if($op==='settings'&&$method==='POST'){$b=rb();$cid=(int)($b['channel_id']??0);if($cid)ec($cid,$u);$en=!empty($b['enabled'])?1:0;if(!empty($b['listen_all']))requireListenAll($u);$la=(!empty($b['listen_all'])&&canListenAll($u))?1:0;if(radio_listen_all_column()){Db::run('INSERT INTO radio_user_settings(user_id,enabled,channel_id,listen_all) VALUES(?,?,?,?) ON DUPLICATE KEY UPDATE enabled=VALUES(enabled),channel_id=VALUES(channel_id),listen_all=VALUES(listen_all)',[$u['id'],$en,$cid?:null,$la]);}else{if($la)re('قابلیت شنود همه کانال‌ها نیازمند اجرای مهاجرت دیتابیس است',503);Db::run('INSERT INTO radio_user_settings(user_id,enabled,channel_id) VALUES(?,?,?) ON DUPLICATE KEY UPDATE enabled=VALUES(enabled),channel_id=VALUES(channel_id)',[$u['id'],$en,$cid?:null]);}rj(['ok'=>true,'enabled'=>(bool)$en,'channel_id'=>$cid,'listen_all'=>(bool)$la]);}
if($op==='take'&&$method==='POST'){$cid=(int)(rb()['channel_id']??0);$c=ec($cid,$u);$pdo=Db::pdo();$pdo->beginTransaction();try{$row=Db::one('SELECT current_speaker_id,lock_until,(lock_until>NOW()) AS active_lease FROM radio_channels WHERE id=? FOR UPDATE',[$cid]);if(!empty($row['current_speaker_id'])&&!empty($row['active_lease'])&&(int)$row['current_speaker_id']!==(int)$u['id']){$pdo->rollBack();re('کانال در حال استفاده است',409);}$minMs=max(1500,min(120000,(int)($c['min_talk_ms']??1500)));$maxMs=max($minMs,min(120000,(int)($c['max_talk_ms']??25000)));$ms=$maxMs;Db::run('UPDATE radio_channels SET current_speaker_id=?,lock_until=DATE_ADD(NOW(),INTERVAL ? SECOND) WHERE id=?',[$u['id'],ceil($ms/1000),$cid]);$pdo->commit();logx($cid,$u['id'],'take',['max_talk_ms'=>$ms]);$name=trim(($u['first_name']??'').' '.($u['last_name']??''))?:($u['username']??'کاربر');rj(['ok'=>true,'channel_id'=>$cid,'speaker_id'=>(int)$u['id'],'speaker_name'=>$name,'lease_ms'=>$ms]);}catch(Throwable$e){if($pdo->inTransaction())$pdo->rollBack();re('گرفتن کانال ناموفق بود',500);}}
if($op==='release'&&$method==='POST'){$cid=(int)(rb()['channel_id']??0);ec($cid,$u);Db::run('UPDATE radio_channels SET current_speaker_id=NULL,lock_until=NULL WHERE id=? AND current_speaker_id=?',[$cid,$u['id']]);logx($cid,$u['id'],'release');rj(['ok'=>true]);}
// Allow up to 30 seconds after the speaking lease for Android to finalize and
// upload audio. This is NOT extra speaking time: duration_ms is still capped,
// and a newer speaker replacing this lease always invalidates the old sender.
if($op==='send'&&$method==='POST'){$cid=(int)($_POST['channel_id']??0);$c=ec($cid,$u);$row=Db::one('SELECT current_speaker_id,lock_until,(lock_until>=DATE_SUB(NOW(),INTERVAL 30 SECOND)) AS upload_window_valid FROM radio_channels WHERE id=?',[$cid]);if((int)($row['current_speaker_id']??0)!==(int)$u['id']||empty($row['upload_window_valid']))re('مجوز صحبت شما منقضی شده است',409);$min=(int)($c['min_talk_ms']??1500);$max=max($min,(int)($c['max_talk_ms']??25000));$duration=(int)($_POST['duration_ms']??0);if($duration<$min)re('مدت پیام صوتی کمتر از حداقل مجاز است',422);$duration=min($max,$duration);if(empty($_FILES['audio']['tmp_name']))re('فایل صوتی ارسال نشده است');$f=$_FILES['audio'];if((int)$f['size']>160000)re('فایل صوتی بیش از حد مجاز است',413);$mime=(string)($f['type']??'audio/mp4');if(!preg_match('~^(audio/(mp4|m4a|aac|webm|mpeg)|video/mp4)$~i',$mime))re('فرمت صوتی مجاز نیست',415);$dir=__DIR__.'/uploads/radio';if(!is_dir($dir)&&!@mkdir($dir,0750,true))re('فضای ذخیره بی‌سیم قابل ایجاد نیست',500);$name=trim(($u['first_name']??'').' '.($u['last_name']??''))?:($u['username']??'کاربر');$pdo=Db::pdo();$pdo->beginTransaction();$path='';try{Db::run('INSERT INTO radio_messages(channel_id,sender_id,sender_name,audio_path,mime_type,duration_ms,bytes_size) VALUES(?,?,?,?,?,?,?)',[$cid,$u['id'],$name,'pending',$mime,$duration,(int)$f['size']]);$id=(int)$pdo->lastInsertId();if($id<=0)throw new RuntimeException('radio message id unavailable');$path=$dir.'/'.$id.'.m4a';if(!@move_uploaded_file($f['tmp_name'],$path))throw new RuntimeException('radio audio file move failed');Db::run('UPDATE radio_messages SET audio_path=? WHERE id=?',['uploads/radio/'.$id.'.m4a',$id]);$pdo->commit();}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();if($path!==''&&is_file($path))@unlink($path);error_log('radio send persistence failed: '.$e->getMessage());re('ذخیره پیام صوتی ناموفق بود',500);}Db::run('UPDATE radio_channels SET current_speaker_id=NULL,lock_until=NULL WHERE id=? AND current_speaker_id=?',[$cid,$u['id']]);logx($cid,$u['id'],'send',['message_id'=>$id,'duration_ms'=>$duration]);rj(['ok'=>true,'message'=>['id'=>$id,'channel_id'=>$cid,'sender_id'=>(int)$u['id'],'sender_name'=>$name,'duration_ms'=>$duration,'audio_url'=>radio_audio_url($id,(int)$u['id'])]]);}
if($op==='poll-all'&&$method==='GET'){requireListenAll($u);$after=max(0,(int)($_GET['after']??0));if(!empty($_GET['initialize'])){$latest=Db::one('SELECT COALESCE(MAX(m.id),0) last_message_id FROM radio_messages m JOIN radio_channels c ON c.id=m.channel_id WHERE c.is_active=1');rj(['ok'=>true,'messages'=>[],'last_message_id'=>(int)$latest['last_message_id']]);}$rows=Db::all('SELECT * FROM radio_channels WHERE is_active=1');$ids=[];$names=[];foreach($rows as$c){$ids[]=(int)$c['id'];$names[(int)$c['id']]=$c['name'];}if(!$ids)rj(['ok'=>true,'messages'=>[],'active_speakers'=>[]]);$ph=implode(',',array_fill(0,count($ids),'?'));$params=$ids;$params[]=$after;[$msgs,$held]=radio_wait_for_change(
  fn()=>Db::all("SELECT id,channel_id,sender_id,sender_name,duration_ms,bytes_size,created_at FROM radio_messages WHERE channel_id IN ($ph) AND id>? AND created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) ORDER BY id ASC LIMIT 30",$params),
  fn()=>!empty(Db::one("SELECT id FROM radio_channels WHERE is_active=1 AND current_speaker_id IS NOT NULL AND lock_until>NOW() LIMIT 1"))
);foreach($msgs as&$r){$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id']);$r['channel_name']=$names[(int)$r['channel_id']]??'';}unset($r);rj(['ok'=>true,'messages'=>$msgs,'active_speakers'=>radio_active_speakers(),'long_poll'=>$held]);}
if($op==='archive'&&$method==='GET'){$cid=(int)($_GET['channel_id']??0);ec($cid,$u);$hours=max(1,min(24,(int)($_GET['hours']??24)));$before=(int)($_GET['before']??PHP_INT_MAX);$limit=max(1,min(300,(int)($_GET['limit']??100)));$rows=Db::all('SELECT id,channel_id,sender_id,sender_name,duration_ms,bytes_size,created_at FROM radio_messages WHERE channel_id=? AND id<? AND created_at>=DATE_SUB(NOW(),INTERVAL ? HOUR) ORDER BY id DESC LIMIT '.$limit,[$cid,$before,$hours]);foreach($rows as&$r)$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id']);unset($r);rj(['ok'=>true,'messages'=>$rows,'hours'=>$hours]);}
if($op==='poll'&&$method==='GET'){$cid=(int)($_GET['channel_id']??0);$after=max(0,(int)($_GET['after']??0));$c=ec($cid,$u);if(!empty($_GET['initialize'])){$latest=Db::one('SELECT COALESCE(MAX(id),0) last_message_id FROM radio_messages WHERE channel_id=?',[$cid]);rj(['ok'=>true,'messages'=>[],'last_message_id'=>(int)$latest['last_message_id']]);}[$rows,$held]=radio_wait_for_change(
  fn()=>Db::all('SELECT id,channel_id,sender_id,sender_name,duration_ms,bytes_size,created_at FROM radio_messages WHERE channel_id=? AND id>? AND created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) ORDER BY id ASC LIMIT 10',[$cid,$after]),
  fn()=>!empty(Db::one('SELECT id FROM radio_channels WHERE id=? AND current_speaker_id IS NOT NULL AND lock_until>NOW() LIMIT 1',[$cid]))
);$c=$held?ch($cid):$c;foreach($rows as&$r)$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id']);unset($r);$speakerName=null;$speakerRole=null;if(!empty($c['current_speaker_id'])){if((int)$c['current_speaker_id']===(int)$u['id']){$speakerName='شما';$speakerRole=$u['role_title']??'';}else{$su=Db::one('SELECT u.first_name,u.last_name,u.username,r.title role_title FROM users u LEFT JOIN roles r ON r.id=u.role_id WHERE u.id=? LIMIT 1',[$c['current_speaker_id']]);$speakerName=$su?(trim(($su['first_name']??'').' '.($su['last_name']??''))?:($su['username']??'کاربر')):'کاربر';$speakerRole=$su['role_title']??'';}}rj(['ok'=>true,'messages'=>$rows,'busy'=>!empty($c['current_speaker_id'])&&strtotime((string)$c['lock_until'])>time(),'speaker_id'=>$c['current_speaker_id']?(int)$c['current_speaker_id']:null,'speaker_name'=>$speakerName,'speaker_role'=>$speakerRole,'long_poll'=>$held]);}
if($op==='responsible-recent'&&$method==='GET'){$cid=(int)($_GET['channel_id']??0);ec($cid,$u);$sql='SELECT m.id,m.channel_id,m.sender_id,m.sender_name,m.duration_ms,m.bytes_size,m.created_at,r.title role_title,r.level role_level FROM radio_messages m INNER JOIN users su ON su.id=m.sender_id INNER JOIN roles r ON r.id=su.role_id WHERE m.channel_id=? AND m.created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) AND r.level BETWEEN 1 AND 5 ORDER BY m.created_at DESC,m.id DESC LIMIT 3';$rows=Db::all($sql,[$cid]);foreach($rows as&$r){$r['role_level']=(int)$r['role_level'];$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id']);}unset($r);rj(['ok'=>true,'messages'=>$rows]);}
if($op==='latest-three'&&$method==='GET'){$cid=(int)($_GET['channel_id']??0);ec($cid,$u);$sql='SELECT m.id,m.channel_id,m.sender_id,m.sender_name,m.duration_ms,m.bytes_size,m.created_at,r.title role_title FROM radio_messages m LEFT JOIN users su ON su.id=m.sender_id LEFT JOIN roles r ON r.id=su.role_id WHERE m.channel_id=? AND m.created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR) ORDER BY m.created_at DESC,m.id DESC LIMIT 3';$rows=Db::all($sql,[$cid]);foreach($rows as&$r)$r['audio_url']=radio_audio_url((int)$r['id'],(int)$u['id']);unset($r);rj(['ok'=>true,'messages'=>$rows]);}
if($op==='audio'&&$method==='GET'){kh_radio_shift_require($u); $id=(int)($_GET['id']??0);$m=Db::one('SELECT m.*,c.is_active FROM radio_messages m JOIN radio_channels c ON c.id=m.channel_id WHERE m.id=? AND m.created_at>=DATE_SUB(NOW(),INTERVAL 24 HOUR)',[$id]);if(!$m||!(int)$m['is_active'])re('پیام صوتی یافت نشد',404);if(canListenAll($u))ch($m['channel_id']);else ec($m['channel_id'],$u);$p=__DIR__.'/'.$m['audio_path'];if(!is_file($p))re('فایل صوتی یافت نشد',404);header('Content-Type: '.($m['mime_type']?:'audio/mp4'));header('Content-Length:'.filesize($p));header('Content-Disposition:inline; filename="radio-'.$id.'.m4a"');Db::releaseIdle();readfile($p);exit;}
re('عملیات بی‌سیم نامعتبر است',404);
