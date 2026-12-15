<?php
require_once __DIR__.'/VerificationAi.php';

function _verification_ai_require_schema(): void {
    static $ready=null;
    if($ready===true)return;
    try{Db::one('SELECT setting_key FROM verification_ai_settings LIMIT 0');$ready=true;}
    catch(Throwable $e){Http::error('ساختار پایگاه دادهٔ بررسی هوشمند نصب نشده است.',503);}
}

function _verification_ai_scope_sql(array $actor): array {
    $ids=VerificationAi::visibleUserIds($actor);
    if($ids===null)return ['',[]];
    if(!$ids)return [' AND 1=0',[]];
    return [' AND a.user_id IN ('.implode(',',array_fill(0,count($ids),'?')).')',$ids];
}

function _verification_ai_case_detail(int $alertId,array $actor): array {
    $row=Db::one("SELECT a.id alert_id,a.check_id,a.user_id,a.priority,a.reason_codes,a.review_status,a.created_at alert_created_at,
        r.model_version,r.location_json,r.selfie_state,r.station_image_state,r.processing_ms,r.analyzed_at,
        pc.slot,pc.slot_date,pc.captured_at,pc.lat,pc.lng,
        u.first_name,u.last_name,COALESCE(NULLIF(u.personnel_code,''),u.username) employee_code,u.zone_id,z.name zone_name,ro.title role_title,
        ((pc.selfie_path IS NOT NULL AND pc.selfie_path<>'') OR (pc.selfie IS NOT NULL AND pc.selfie<>'')) has_selfie,
        ((pc.vehicles_photo_path IS NOT NULL AND pc.vehicles_photo_path<>'') OR (pc.vehicles_photo IS NOT NULL AND pc.vehicles_photo<>'')) has_station_image
      FROM verification_ai_alerts a JOIN verification_ai_results r ON r.check_id=a.check_id
      JOIN presence_checks pc ON pc.id=a.check_id JOIN users u ON u.id=a.user_id
      LEFT JOIN zones z ON z.id=u.zone_id LEFT JOIN roles ro ON ro.id=u.role_id WHERE a.id=?",[$alertId]);
    if(!$row)Http::error('پرونده پیدا نشد',404);
    if(!VerificationAi::canView($actor,(int)$row['user_id']))Http::error('دسترسی به پرونده مجاز نیست',403);
    $checkId=(int)$row['check_id'];
    $row['name']=trim((string)$row['first_name'].' '.(string)$row['last_name']);
    unset($row['first_name'],$row['last_name']);
    $row['captured_fa']=function_exists('fa_datetime')?fa_datetime($row['captured_at']):(string)$row['captured_at'];
    $row['reason_codes']=json_decode((string)$row['reason_codes'],true)?:[];
    $row['location']=json_decode((string)$row['location_json'],true)?:[];unset($row['location_json']);
    $row['reviews']=Db::all('SELECT actor_id,action,actor_note,created_at FROM verification_ai_reviews WHERE alert_id=? ORDER BY id DESC LIMIT 50',[$alertId]);
    $row['selfie_url']=!empty($row['has_selfie'])&&function_exists('_presence_image_token')?'/api/admin/verification-ai/cases/'.(int)$row['alert_id'].'/image/selfie?token='.urlencode(_presence_image_token($actor,$checkId,'selfie',900)):null;
    $row['station_image_url']=!empty($row['has_station_image'])&&function_exists('_presence_image_token')?'/api/admin/verification-ai/cases/'.(int)$row['alert_id'].'/image/vehicles?token='.urlencode(_presence_image_token($actor,$checkId,'vehicles',900)):null;
    unset($row['has_selfie'],$row['has_station_image']);
    $row['human_decision_only']=true;
    return $row;
}

route('GET','/api/admin/verification-ai/dashboard',function($p,$b,$u){
    _verification_ai_require_schema();
    [$scope,$args]=_verification_ai_scope_sql($u);
    $zero=['total'=>0,'pending'=>0,'reviewed'=>0,'queued'=>0,'failed'=>0,'inside'=>0,'outside_candidate'=>0,'face_model_disabled'=>true,'station_model_disabled'=>true];
    if($scope===' AND 1=0')return $zero;
    $a=Db::one("SELECT COUNT(*) total,SUM(a.review_status='pending') pending,SUM(a.review_status IN ('reviewed','closed','escalated','awaiting_explanation')) reviewed,
        SUM(JSON_CONTAINS(a.reason_codes,JSON_QUOTE('outside_current_authorized_geofences'))=1) outside_candidate
        FROM verification_ai_alerts a WHERE 1=1 $scope",$args)?:[];
    $q=Db::one("SELECT SUM(status IN ('queued','retry','processing')) queued,SUM(status='dead') failed FROM verification_ai_jobs WHERE 1=1".str_replace('a.user_id','user_id',$scope),$args)?:[];
    $r=Db::one("SELECT SUM(JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.state'))='inside') inside FROM verification_ai_results r WHERE 1=1".str_replace('a.user_id','user_id',$scope),$args)?:[];
    return array_merge($zero,['total'=>(int)($a['total']??0),'pending'=>(int)($a['pending']??0),'reviewed'=>(int)($a['reviewed']??0),'outside_candidate'=>(int)($a['outside_candidate']??0),'queued'=>(int)($q['queued']??0),'failed'=>(int)($q['failed']??0),'inside'=>(int)($r['inside']??0)]);
},false,4);

route('GET','/api/admin/verification-ai/cases',function($p,$b,$u){
    _verification_ai_require_schema();
    [$scope,$args]=_verification_ai_scope_sql($u);if($scope===' AND 1=0')return ['items'=>[],'total'=>0,'page'=>1,'page_size'=>50];
    $where=' WHERE 1=1'.$scope;$params=$args;
    $status=trim((string)($_GET['status']??''));if($status!==''){if(!in_array($status,['pending','reviewed','closed','escalated','awaiting_explanation'],true))Http::error('وضعیت بررسی معتبر نیست',422);$where.=' AND a.review_status=?';$params[]=$status;}
    $priority=trim((string)($_GET['priority']??''));if($priority!==''){if(!in_array($priority,['normal','attention','review','high'],true))Http::error('اولویت معتبر نیست',422);$where.=' AND a.priority=?';$params[]=$priority;}
    $reason=trim((string)($_GET['reason']??''));if($reason!==''){if(!preg_match('/^[a-z0-9_]{2,64}$/',$reason))Http::error('نوع هشدار معتبر نیست',422);$where.=' AND JSON_CONTAINS(a.reason_codes,JSON_QUOTE(?))=1';$params[]=$reason;}
    $from=trim((string)($_GET['from']??''));$to=trim((string)($_GET['to']??''));
    foreach(['from'=>$from,'to'=>$to] as $label=>$date)if($date!==''&&(!preg_match('/^\d{4}-\d{2}-\d{2}$/',$date)||!strtotime($date)))Http::error('بازهٔ تاریخ معتبر نیست',422);
    if($from!==''){$where.=' AND DATE(pc.captured_at)>=?';$params[]=$from;}
    if($to!==''){$where.=' AND DATE(pc.captured_at)<=?';$params[]=$to;}
    $page=max(1,min(100000,(int)($_GET['page']??1)));$size=max(1,min(100,(int)($_GET['page_size']??50)));
    $count=(int)(Db::one("SELECT COUNT(*) n FROM verification_ai_alerts a JOIN presence_checks pc ON pc.id=a.check_id $where",$params)['n']??0);
    $listParams=$params;$listParams[]=$size;$listParams[]=($page-1)*$size;
    $items=Db::all("SELECT a.id alert_id,a.check_id,a.user_id,a.priority,a.reason_codes,a.review_status,a.created_at,
        pc.slot,pc.slot_date,pc.captured_at,COALESCE(NULLIF(u.personnel_code,''),u.username) employee_code,CONCAT(u.first_name,' ',u.last_name) name,z.name zone_name,
        r.model_version,r.selfie_state,r.station_image_state,JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.state')) location_state,
        JSON_EXTRACT(r.location_json,'$.nearest_distance_m') nearest_distance_m
        FROM verification_ai_alerts a JOIN presence_checks pc ON pc.id=a.check_id JOIN users u ON u.id=a.user_id
        LEFT JOIN zones z ON z.id=u.zone_id LEFT JOIN verification_ai_results r ON r.check_id=a.check_id
        $where ORDER BY FIELD(a.priority,'high','review','attention','normal'),a.created_at DESC,a.id DESC LIMIT ? OFFSET ?",$listParams);
    foreach($items as &$item)$item['reason_codes']=json_decode((string)$item['reason_codes'],true)?:[];unset($item);
    return ['items'=>$items,'total'=>$count,'page'=>$page,'page_size'=>$size];
},false,4);

route('GET','/api/admin/verification-ai/cases/{id}',function($p,$b,$u){
    _verification_ai_require_schema();
    $id=(int)($p['id']??0);if($id<=0)Http::error('شناسهٔ پرونده معتبر نیست',422);
    $detail=_verification_ai_case_detail($id,$u);
    Db::run('INSERT INTO verification_ai_audit_logs(actor_id,alert_id,check_id,action) VALUES(?,?,?,?)',[(int)$u['id'],$id,(int)$detail['check_id'],'view_case']);
    return $detail;
},false,4);

route('GET','/api/admin/verification-ai/cases/{id}/image/{kind}',function($p,$b){
    _verification_ai_require_schema();
    $alertId=(int)($p['id']??0);$kind=(string)($p['kind']??'');
    if($alertId<=0||!in_array($kind,['selfie','vehicles'],true))Http::error('تصویر پرونده معتبر نیست',404);
    $token=trim((string)($_GET['token']??''));$payload=$token!==''?Jwt::verify($token,$GLOBALS['CONFIG']['jwt_secret']):null;
    $expectedKind=$kind==='vehicles'?'vehicles':'selfie';
    if(!is_array($payload)||($payload['t']??'')!=='presence-image'||($payload['kind']??'')!==$expectedKind)Http::error('لینک تصویر نامعتبر یا منقضی است',403);
    $actor=Db::one('SELECT u.id,u.zone_id,u.is_active,r.level,r.is_admin FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=?',[(int)($payload['sub']??0)]);
    if(!$actor||empty($actor['is_active'])||(empty($actor['is_admin'])&&(int)($actor['level']??99)>4))Http::error('دسترسی به تصویر مجاز نیست',403);
    $deviceType=(string)($payload['dt']??'web');$deviceId=(string)($payload['device_id']??'');
    if($deviceId==='')Http::error('نشست تصویر معتبر نیست',403);
    $session=Db::one('SELECT revoked_at FROM user_sessions WHERE user_id=? AND device_type=? AND device_id=? LIMIT 1',[(int)$actor['id'],$deviceType,$deviceId]);
    if(!$session||$session['revoked_at'])Http::error('نشست تصویر منقضی یا باطل شده است',403);
    $case=Db::one('SELECT check_id,user_id FROM verification_ai_alerts WHERE id=?',[$alertId]);
    if(!$case||!VerificationAi::canView($actor,(int)$case['user_id']))Http::error('دسترسی به پرونده مجاز نیست',403);
    if((int)($payload['image_id']??0)!==(int)$case['check_id'])Http::error('لینک تصویر با پرونده تطبیق ندارد',403);
    $pathCol=$kind==='vehicles'?'vehicles_photo_path':'selfie_path';$dataCol=$kind==='vehicles'?'vehicles_photo':'selfie';
    $image=Db::one("SELECT $pathCol file_path,$dataCol image_data FROM presence_checks WHERE id=? AND user_id=?",[(int)$case['check_id'],(int)$case['user_id']]);
    if(!$image)Http::error('تصویر پیدا نشد',404);
    Db::run('INSERT INTO verification_ai_audit_logs(actor_id,alert_id,check_id,action,detail_json) VALUES(?,?,?,?,?)',[(int)$actor['id'],$alertId,(int)$case['check_id'],'view_image',json_encode(['kind'=>$kind])]);
    if(!empty($image['file_path']))Media::serve($image['file_path']);
    $raw=(string)($image['image_data']??'');
    if(preg_match('/^data:(image\\/\\w+);base64,(.*)$/s',$raw,$match)){header('Content-Type: '.$match[1]);echo base64_decode($match[2]);exit;}
    if($raw==='')Http::error('تصویر پیدا نشد',404);
    header('Content-Type: image/jpeg');echo $raw;exit;
},true);

route('POST','/api/admin/verification-ai/cases/{id}/review',function($p,$b,$u){
    _verification_ai_require_schema();
    return VerificationAi::review((int)($p['id']??0),$u,is_array($b)?$b:[]);
},false,4);

route('POST','/api/admin/verification-ai/cases/{id}/reprocess',function($p,$b,$u){
    _verification_ai_require_schema();
    $id=(int)($p['id']??0);$row=Db::one('SELECT id,user_id,check_id FROM verification_ai_alerts WHERE id=?',[$id]);
    if(!$row)Http::error('پرونده پیدا نشد',404);if(!VerificationAi::canView($u,(int)$row['user_id']))Http::error('دسترسی به پرونده مجاز نیست',403);
    $job=Db::one('SELECT id FROM verification_ai_jobs WHERE check_id=?',[(int)$row['check_id']]);if(!$job)Http::error('وظیفهٔ پردازش پیدا نشد',404);
    Db::run("UPDATE verification_ai_jobs SET status='queued',attempts=0,available_at=NOW(),locked_at=NULL,processed_at=NULL,last_error_code=NULL WHERE check_id=?",[(int)$row['check_id']]);
    Db::run('INSERT INTO verification_ai_audit_logs(actor_id,alert_id,check_id,action) VALUES(?,?,?,?)',[(int)$u['id'],$id,(int)$row['check_id'],'reprocess']);
    return ['ok'=>true,'queued'=>true];
},false,4);

route('GET','/api/admin/verification-ai/settings',function($p,$b,$u){
    _verification_ai_require_schema();
    $settings=VerificationAi::settings();
    $settings['face_enabled']=false;$settings['station_enabled']=false;
    $settings['queued_jobs']=(int)(Db::one("SELECT COUNT(*) n FROM verification_ai_jobs WHERE status IN ('queued','retry','processing')")['n']??0);
    $settings['failed_jobs']=(int)(Db::one("SELECT COUNT(*) n FROM verification_ai_jobs WHERE status='dead'")['n']??0);
    return ['settings'=>$settings,'model_version'=>VerificationAi::RULES_VERSION,'service_state'=>!empty($settings['enabled'])?'rules_only':'disabled'];
},false,3);

route('PUT','/api/admin/verification-ai/settings',function($p,$b,$u){
    _verification_ai_require_schema();
    $allowed=['enabled','shadow_mode','location_enabled','duplicate_enabled','notifications_enabled','minimum_gps_accuracy_m','max_fix_age_seconds','boundary_tolerance_m','station_radius_override_m','minimum_image_width','minimum_image_height','max_attempts','worker_batch_size'];
    $bounds=['minimum_gps_accuracy_m'=>[5,1000],'max_fix_age_seconds'=>[15,3600],'boundary_tolerance_m'=>[0,500],'station_radius_override_m'=>[0,5000],'minimum_image_width'=>[64,4000],'minimum_image_height'=>[64,4000],'max_attempts'=>[1,10],'worker_batch_size'=>[1,10]];
    $saved=[];
    foreach($allowed as $key){if(!array_key_exists($key,$b))continue;$value=$b[$key];
        if(in_array($key,['enabled','shadow_mode','location_enabled','duplicate_enabled','notifications_enabled'],true)){if(!is_bool($value))Http::error('مقدار تنظیم معتبر نیست',422);}
        else{if(!is_numeric($value)||!is_finite((float)$value)||(int)$value<(int)$bounds[$key][0]||(int)$value>(int)$bounds[$key][1])Http::error('مقدار تنظیم خارج از محدودهٔ مجاز است',422);$value=(int)$value;}
        $saved[$key]=$value;
    }
    if(!$saved)Http::error('تنظیمی برای ذخیره ارسال نشده است',422);
    foreach($saved as $key=>$value){Db::run('INSERT INTO verification_ai_settings(setting_key,value_json,updated_by) VALUES(?,?,?) ON DUPLICATE KEY UPDATE value_json=VALUES(value_json),updated_by=VALUES(updated_by)',[$key,json_encode($value), (int)$u['id']]);}
    Db::run('INSERT INTO verification_ai_audit_logs(actor_id,action,detail_json) VALUES(?,?,?)',[(int)$u['id'],'settings_update',json_encode(['keys'=>array_keys($saved)],JSON_UNESCAPED_UNICODE)]);
    return ['ok'=>true,'saved'=>array_keys($saved),'face_enabled'=>false,'station_enabled'=>false];
},false,3);

route('GET','/api/admin/verification-ai/models',function($p,$b,$u){
    _verification_ai_require_schema();
    $rows=Db::all('SELECT model_key,version,provider,status,metrics_json,approved_at FROM verification_ai_models ORDER BY created_at DESC LIMIT 100');
    foreach($rows as &$row)$row['metrics_json']=json_decode((string)($row['metrics_json']??''),true);unset($row);
    return ['active'=>VerificationAi::RULES_VERSION,'models'=>$rows,'face_match'=>'disabled','station_scene'=>'disabled'];
},false,3);
