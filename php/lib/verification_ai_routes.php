<?php
require_once __DIR__.'/VerificationAi.php';

function _verification_ai_require_schema(): void {
    static $ready=null;
    if($ready===true)return;
    try{Db::one('SELECT setting_key FROM verification_ai_settings LIMIT 0');$ready=true;}
    catch(Throwable $e){Http::error('ساختار پایگاه دادهٔ بررسی هوشمند نصب نشده است.',503);}
}

function _verification_ai_scope_sql(array $actor,string $column='a.user_id'): array {
    if(!in_array($column,['a.user_id','u.id'],true))throw new InvalidArgumentException('invalid_scope_column');
    $ids=VerificationAi::visibleUserIds($actor);
    if($ids===null)return ['',[]];
    if(!$ids)return [' AND 1=0',[]];
    return [' AND '.$column.' IN ('.implode(',',array_fill(0,count($ids),'?')).')',$ids];
}

function _verification_ai_date_range(): array {
    $from=trim((string)($_GET['from']??''));$to=trim((string)($_GET['to']??''));
    $today=new DateTimeImmutable('today',new DateTimeZone('Asia/Tehran'));
    foreach(['from'=>$from,'to'=>$to] as $label=>$date)if($date!==''){
        if(!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/',$date,$m)||!checkdate((int)$m[2],(int)$m[3],(int)$m[1]))Http::error('بازهٔ تاریخ معتبر نیست',422);
    }
    if($from===''&&$to===''){$to=$today->format('Y-m-d');$from=$today->modify('-29 days')->format('Y-m-d');}
    elseif($from==='')$from=(new DateTimeImmutable($to,new DateTimeZone('Asia/Tehran')))->modify('-29 days')->format('Y-m-d');
    elseif($to==='')$to=$today->format('Y-m-d');
    foreach(['from'=>$from,'to'=>$to] as $label=>$date){
        if(!preg_match('/^(\d{4})-(\d{2})-(\d{2})$/',$date,$m)||!checkdate((int)$m[2],(int)$m[3],(int)$m[1]))Http::error('بازهٔ تاریخ معتبر نیست',422);
    }
    if($from>$to)Http::error('ابتدای بازه باید قبل از پایان آن باشد.',422);
    if((strtotime($to)-strtotime($from))>366*86400)Http::error('بازهٔ گزارش حداکثر یک سال است.',422);
    return [$from,$to];
}

function _verification_ai_like(string $value): string {
    return '%'.strtr($value,['!'=>'!!','%'=>'!%','_'=>'!_']).'%';
}

function _verification_ai_case_filters(array $actor): array {
    [$scope,$params]=_verification_ai_scope_sql($actor,'a.user_id');
    $where=' WHERE 1=1'.$scope;[$from,$to]=_verification_ai_date_range();
    $where.=' AND pc.captured_at>=? AND pc.captured_at<DATE_ADD(?,INTERVAL 1 DAY)';$params[]=$from;$params[]=$to;
    $status=trim((string)($_GET['status']??''));
    if($status!==''){if(!in_array($status,['pending','reviewed','closed','escalated','awaiting_explanation'],true))Http::error('وضعیت بررسی معتبر نیست',422);$where.=' AND a.review_status=?';$params[]=$status;}
    $priority=trim((string)($_GET['priority']??''));
    if($priority!==''){if(!in_array($priority,['normal','attention','review','high'],true))Http::error('اولویت معتبر نیست',422);$where.=' AND a.priority=?';$params[]=$priority;}
    $reason=trim((string)($_GET['reason']??''));
    if($reason!==''){if(!preg_match('/^[a-z0-9_]{2,64}$/',$reason))Http::error('نوع هشدار معتبر نیست',422);$where.=' AND JSON_CONTAINS(a.reason_codes,JSON_QUOTE(?))=1';$params[]=$reason;}
    $location=trim((string)($_GET['location']??''));
    if($location!==''){if(!in_array($location,['inside','near_boundary','outside_candidate','invalid_location','stale_or_invalid','accuracy_insufficient','possible_tampering','needs_review','disabled'],true))Http::error('وضعیت مکانی معتبر نیست',422);$where.=" AND JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.state'))=?";$params[]=$location;}
    $query=substr(trim((string)($_GET['q']??'')),0,160);
    if($query!==''){$like=_verification_ai_like($query);$where.=" AND (CONCAT_WS(' ',u.first_name,u.last_name) LIKE ? ESCAPE '!' OR COALESCE(u.personnel_code,'') LIKE ? ESCAPE '!' OR COALESCE(u.username,'') LIKE ? ESCAPE '!')";array_push($params,$like,$like,$like);}
    $zone=substr(trim((string)($_GET['zone']??'')),0,120);
    if($zone!==''){$where.=" AND z.name LIKE ? ESCAPE '!'";$params[]=_verification_ai_like($zone);}
    $slot=substr(trim((string)($_GET['slot']??'')),0,80);
    if($slot!==''){$where.=' AND pc.slot=?';$params[]=$slot;}
    $lineId=trim((string)($_GET['line_id']??''));
    if($lineId!==''){if(!ctype_digit($lineId)||(int)$lineId<=0)Http::error('شناسهٔ خط معتبر نیست',422);$where.=" AND JSON_CONTAINS(r.location_json,CONCAT('[',CAST(? AS UNSIGNED),']'),'$.authorized_line_ids')=1";$params[]=$lineId;}
    $station=substr(trim((string)($_GET['station']??'')),0,120);
    if($station!==''){
        if(ctype_digit($station)){$where.=" AND CAST(JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.nearest_fence_id')) AS UNSIGNED)=?";$params[]=(int)$station;}
        else{$where.=" AND JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.nearest_fence_name')) LIKE ? ESCAPE '!'";$params[]=_verification_ai_like($station);}
    }
    $reviewer=substr(trim((string)($_GET['reviewer']??'')),0,120);
    if($reviewer!==''){
        if(ctype_digit($reviewer)){$where.=' AND a.reviewed_by=?';$params[]=(int)$reviewer;}
        else{$where.=" AND CONCAT_WS(' ',rv.first_name,rv.last_name) LIKE ? ESCAPE '!'";$params[]=_verification_ai_like($reviewer);}
    }
    $model=substr(trim((string)($_GET['model_version']??'')),0,80);
    if($model!==''){$where.=' AND r.model_version=?';$params[]=$model;}
    return [$where,$params,$from,$to];
}

function _verification_ai_case_from_sql(): string {
    return ' FROM verification_ai_alerts a JOIN presence_checks pc ON pc.id=a.check_id JOIN users u ON u.id=a.user_id LEFT JOIN zones z ON z.id=u.zone_id LEFT JOIN users rv ON rv.id=a.reviewed_by LEFT JOIN verification_ai_results r ON r.check_id=a.check_id';
}

function _verification_ai_case_rows(string $where,array $params,int $limit,int $offset=0): array {
    $limit=max(1,min(5000,$limit));$offset=max(0,$offset);
    $items=Db::all("SELECT a.id alert_id,a.check_id,a.user_id,a.priority,a.reason_codes,a.review_status,a.reviewed_by,a.created_at,
        pc.slot,pc.slot_date,pc.captured_at,COALESCE(NULLIF(u.personnel_code,''),u.username) employee_code,CONCAT(u.first_name,' ',u.last_name) name,z.name zone_name,
        CONCAT_WS(' ',rv.first_name,rv.last_name) reviewer_name,r.model_version,r.selfie_state,r.station_image_state,
        JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.state')) location_state,
        JSON_EXTRACT(r.location_json,'$.nearest_distance_m') nearest_distance_m,
        JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.nearest_fence_id')) nearest_fence_id,
        JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.nearest_fence_name')) nearest_fence_name,
        JSON_EXTRACT(r.location_json,'$.authorized_line_ids') authorized_line_ids
        ". _verification_ai_case_from_sql()." $where ORDER BY FIELD(a.priority,'high','review','attention','normal'),a.created_at DESC,a.id DESC LIMIT $limit OFFSET $offset",$params);
    foreach($items as &$item){$item['reason_codes']=json_decode((string)$item['reason_codes'],true)?:[];$item['authorized_line_ids']=json_decode((string)($item['authorized_line_ids']??''),true)?:[];}unset($item);
    return $items;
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
    [$scope,$args]=_verification_ai_scope_sql($u,'u.id');[$from,$to]=_verification_ai_date_range();
    $where=' WHERE 1=1'.$scope.' AND pc.captured_at>=? AND pc.captured_at<DATE_ADD(?,INTERVAL 1 DAY)';$args[]=$from;$args[]=$to;
    $zero=['from'=>$from,'to'=>$to,'total'=>0,'analyzed'=>0,'queued'=>0,'no_alert'=>0,'pending'=>0,'reviewed'=>0,'inside'=>0,'outside_candidate'=>0,'selfie_reuse'=>0,'station_reuse'=>0,'image_quality_issue'=>0,'reference_missing'=>0,'failed'=>0,'face_model_disabled'=>true,'station_model_disabled'=>true];
    if($scope===' AND 1=0')return $zero;
    $row=Db::one("SELECT COUNT(*) total,SUM(r.check_id IS NOT NULL) analyzed,
        SUM(j.status IN ('queued','retry','processing')) queued,SUM(j.status='dead') failed,
        SUM(r.check_id IS NOT NULL AND a.id IS NULL) no_alert,SUM(a.review_status='pending') pending,
        SUM(a.review_status IN ('reviewed','closed','escalated','awaiting_explanation')) reviewed,
        SUM(JSON_UNQUOTE(JSON_EXTRACT(r.location_json,'$.state'))='inside') inside,
        SUM(JSON_CONTAINS(a.reason_codes,JSON_QUOTE('outside_current_authorized_geofences'))=1) outside_candidate,
        SUM(JSON_CONTAINS(a.reason_codes,JSON_QUOTE('possible_selfie_reuse'))=1) selfie_reuse,
        SUM(JSON_CONTAINS(a.reason_codes,JSON_QUOTE('possible_station_image_reuse'))=1) station_reuse,
        SUM(r.selfie_state IN ('low_resolution','invalid','unavailable') OR r.station_image_state IN ('low_resolution','invalid','unavailable')) image_quality_issue,
        SUM(JSON_CONTAINS(r.location_json,JSON_QUOTE('authorized_station_reference_missing'),'$.reasons')=1) reference_missing
        FROM presence_checks pc JOIN users u ON u.id=pc.user_id
        LEFT JOIN verification_ai_results r ON r.check_id=pc.id LEFT JOIN verification_ai_jobs j ON j.check_id=pc.id LEFT JOIN verification_ai_alerts a ON a.check_id=pc.id $where",$args)?:[];
    foreach(array_keys($zero) as $key)if(isset($row[$key]))$zero[$key]=(int)$row[$key];
    return $zero;
},false,4);

route('GET','/api/admin/verification-ai/cases',function($p,$b,$u){
    _verification_ai_require_schema();
    [$where,$params,$from,$to]=_verification_ai_case_filters($u);
    if(str_contains($where,' AND 1=0'))return ['items'=>[],'total'=>0,'page'=>1,'page_size'=>50,'from'=>$from,'to'=>$to];
    $page=max(1,min(5000,(int)($_GET['page']??1)));$size=max(1,min(100,(int)($_GET['page_size']??50)));
    $count=(int)(Db::one('SELECT COUNT(*) n'._verification_ai_case_from_sql().$where,$params)['n']??0);
    $page=min($page,max(1,(int)ceil($count/$size)));
    return ['items'=>_verification_ai_case_rows($where,$params,$size,($page-1)*$size),'total'=>$count,'page'=>$page,'page_size'=>$size,'from'=>$from,'to'=>$to];
},false,4);

route('GET','/api/admin/verification-ai/cases/export',function($p,$b,$u){
    _verification_ai_require_schema();[$where,$params,$from,$to]=_verification_ai_case_filters($u);
    $total=(int)(Db::one('SELECT COUNT(*) n'._verification_ai_case_from_sql().$where,$params)['n']??0);
    if($total>5000)Http::error('برای خروجی Excel بازه یا فیلترها را محدود کنید؛ حداکثر ۵۰۰۰ ردیف مجاز است.',422);
    $items=_verification_ai_case_rows($where,$params,max(1,$total));
    require_once __DIR__.'/XlsxWriter.php';
    $writer=new XlsxWriter(['ردیف','نام و نام خانوادگی','کد پرسنلی','زمان ثبت','شیفت','منطقه','ایستگاه','شناسه خطوط هنگام تحلیل','وضعیت مکانی','فاصله از محدوده (متر)','اولویت','وضعیت رسیدگی','دلایل بررسی','مسئول بررسی','نسخه تحلیل']);
    $writer->setProfessionalStyle(true);$writer->setFontName('Vazirmatn');$writer->setTextCol(2);$writer->setReportHeading('گزارش بررسی هوشمند صحت‌سنجی','بازه '.$from.' تا '.$to,'تعداد پرونده‌ها: '.$total.' · خروجی محدود به دامنهٔ دسترسی گزارش‌گیرنده است.');
    $locationLabels=['inside'=>'داخل محدوده مجاز','near_boundary'=>'نزدیک مرز','outside_candidate'=>'خارج از محدوده فعلی','invalid_location'=>'موقعیت نامعتبر','stale_or_invalid'=>'موقعیت قدیمی یا نامعتبر','accuracy_insufficient'=>'دقت GPS ناکافی','possible_tampering'=>'احتمال دست‌کاری موقعیت','needs_review'=>'نیازمند بررسی انسانی','disabled'=>'تحلیل غیرفعال'];
    foreach($items as $index=>$item){$when=function_exists('fa_datetime')?fa_datetime($item['captured_at']):(string)$item['captured_at'];$writer->addRow([$index+1,$item['name'],$item['employee_code'],$when,$item['slot'],$item['zone_name'],$item['nearest_fence_name'],implode('، ',$item['authorized_line_ids']),$locationLabels[$item['location_state']]??'نامشخص',$item['nearest_distance_m'],$item['priority'],$item['review_status'],implode('، ',$item['reason_codes']),$item['reviewer_name'],$item['model_version']]);}
    Db::run('INSERT INTO verification_ai_audit_logs(actor_id,action,detail_json) VALUES(?,?,?)',[(int)$u['id'],'export_cases',json_encode(['from'=>$from,'to'=>$to,'filters'=>array_intersect_key($_GET,array_flip(['status','priority','reason','location','q','zone','slot','line_id','station','reviewer','model_version'])),'count'=>$total],JSON_UNESCAPED_UNICODE)]);
    $writer->output('verification-ai-cases-'.$from.'-'.$to.'.xlsx','پرونده‌های بررسی');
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
