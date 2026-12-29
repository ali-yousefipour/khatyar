<?php
// Independent school complaint workflow. Existing personnel identity is authoritative.
require_once __DIR__.'/SchoolComplaintNotifications.php';
require_once __DIR__.'/SchoolComplainantAuth.php';
require_once __DIR__.'/SchoolComplaintWizard.php';
function generateTrackingCode(): string {
 for($i=0;$i<20;$i++){ $code=(string)random_int(10000,99999); $row=Db::one('SELECT COUNT(*) n FROM school_complaints WHERE tracking_code=?',[$code]); if((int)($row['n']??0)===0)return $code; }
 Http::error('تولید کد رهگیری یکتا ممکن نشد',503);
}
/** Execute an insert that uses a fresh five-digit code; retry only tracking-code collisions. */
function generateTrackingCodeWithRetry(callable $insert, int $maxAttempts=10) {
 for($attempt=0;$attempt<$maxAttempts;$attempt++){
  $code=generateTrackingCode();
  try{return $insert($code);}catch(PDOException $e){
   $info=$e->errorInfo??[];$message=(string)$e->getMessage();
   $duplicate=(int)($info[1]??0)===1062 && (stripos($message,'tracking_code')!==false || stripos($message,'uniq_tracking_code')!==false);
   if(!$duplicate)throw $e;
  }
 }
 Http::error('تولید کد رهگیری یکتا ممکن نشد',503);
}
function sc_config(): array {
 $r=Db::one('SELECT config FROM school_complaint_settings WHERE id=1');
 return $r ? (json_decode($r['config'],true)?:[]) : [];
}
// Persist the notification in the same transaction as the case transition.
function sc_notify($uid,$id,$title): void {
 if((int)$uid<0)return; // Dedicated accounts poll the complaint inbox; not organizational notifications.
 Db::run("INSERT INTO notifications(user_id,title,body,data) VALUES(?,?,?,?)",[(int)$uid,$title,'برای مشاهده پرونده به صندوق شکایات سرویس مدارس مراجعه کنید.',json_encode(['type'=>'school_complaint','complaint_id'=>(int)$id],JSON_UNESCAPED_UNICODE)]);
}
function sc_overdue_scan(): int {
 $rows=Db::all("SELECT c.id FROM school_complaints c WHERE c.status<>'closed' AND c.due_at<NOW() ORDER BY c.due_at LIMIT 250");
 $count=0;$db=Db::pdo();
 foreach($rows as $candidate){
  $db->beginTransaction();
  try{
   $r=Db::one("SELECT id,assigned_to,supervisor_id,status,due_at FROM school_complaints WHERE id=? AND status<>'closed' AND due_at<NOW() FOR UPDATE",[$candidate['id']]);
   if($r){
    $stage=Db::one("SELECT id FROM school_complaint_events WHERE complaint_id=? AND action IN ('created','escalate','return') ORDER BY id DESC LIMIT 1",[$r['id']]);
    if($stage)foreach(array_unique([(int)$r['assigned_to'],(int)$r['supervisor_id']]) as $uid){
     if(!$uid)continue;
     $added=Db::exec("INSERT IGNORE INTO school_complaint_overdue_notices(complaint_id,stage_event_id,recipient_id) VALUES(?,?,?)",[$r['id'],$stage['id'],$uid]);
     if($added){sc_notify($uid,$r['id'],'پایان مهلت رسیدگی به شکایت سرویس مدارس');$count++;}
    }
   }
   $db->commit();
  }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
 }
 return $count;
}
function sc_auto_escalate_scan(): int {
 $hours=(int)(sc_config()['auto_escalate_hours']??0);if($hours<1)return 0;
 $rows=Db::all("SELECT c.id FROM school_complaints c WHERE c.status IN ('pending','in_progress','returned') AND COALESCE((SELECT MAX(e.created_at) FROM school_complaint_events e WHERE e.complaint_id=c.id),c.created_at)<=DATE_SUB(NOW(),INTERVAL ".(int)$hours." HOUR) ORDER BY c.id LIMIT 100");
 $count=0;$db=Db::pdo();
 foreach($rows as $item){$db->beginTransaction();try{
  $r=Db::one("SELECT id,assigned_to,supervisor_id,supervisor_hours,status FROM school_complaints WHERE id=? AND status IN ('pending','in_progress','returned') FOR UPDATE",[(int)$item['id']]);
  if(!$r||(int)$r['assigned_to']!==(int)(sc_config()['reviewer']??0)){$db->commit();continue;}
  $last=Db::one('SELECT created_at,created_at<=DATE_SUB(NOW(),INTERVAL '.(int)$hours.' HOUR) stale FROM school_complaint_events WHERE complaint_id=? ORDER BY id DESC LIMIT 1',[(int)$r['id']]);
  if(!$last||empty($last['stale'])){$db->commit();continue;}
  $config=sc_config();$supervisor=(int)($config['supervisor']??$r['supervisor_id']);
  if($supervisor<=0){$db->commit();continue;}
  Db::run("UPDATE school_complaints SET status='escalated',assigned_to=?,supervisor_id=?,due_at=? WHERE id=?",[$supervisor,$supervisor,sc_deadline((int)$r['supervisor_hours']),(int)$r['id']]);
  $eventId=Db::insert("INSERT INTO school_complaint_events(complaint_id,actor_id,action,body,visibility) VALUES(?,?,'escalate','ارجاع خودکار به علت نبود پیگیری در مهلت تنظیم‌شده',JSON_ARRAY('official'))",[(int)$r['id'],0]);
  SchoolComplaintNotifications::queue((int)$r['id'],(int)$eventId,'escalate',$config);
  sc_notify($supervisor,(int)$r['id'],'ارجاع هوشمند شکایت سرویس مدارس');$db->commit();$count++;
 }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}}
 return $count;
}
function sc_access($u): array {
 $c=sc_config();$id=(int)$u['id'];$admin=!empty($u['is_admin']);
 if(!empty($u['sc_complainant']))return ['allowed'=>true,'receive'=>false,'review'=>false,'supervisor'=>false,'report'=>false,'admin'=>false,'complaint:submit'=>true,'complaint:view_own'=>true,'otp:request'=>true,'otp:verify'=>true,'drivers:view'=>false];
 if(!empty($u['sc_only']))return ['allowed'=>true,'receive'=>!empty($u['sc_receive'])&&empty($u['sc_observe']),'review'=>$id===(int)($c['reviewer']??0),'supervisor'=>$id===(int)($c['supervisor']??0),'report'=>!empty($u['sc_report']),'observer'=>!empty($u['sc_observe']),'admin'=>false];
 $role=Db::one("SELECT value FROM app_settings WHERE `key`='role_perms'");
 $perms=$role?json_decode($role['value'],true):[];
 $allowed=$admin||in_array('schoolcomplaints',(array)($perms[(string)$u['role_id']]??[]),true);
 $receive=$admin||in_array($id,array_map('intval',(array)($c['receivers']??[])),true);
 $review=$id===(int)($c['reviewer']??0);$super=$id===(int)($c['supervisor']??0);
 // Reporting is a separate, explicitly configured permission; role-based module access alone does not expose unrelated cases.
 $report=$admin||in_array($id,array_map('intval',(array)($c['reporters']??[])),true);
 return ['allowed'=>$allowed||$receive||$review||$super||$report,'receive'=>$receive,'review'=>$review,'supervisor'=>$super,'report'=>$report,'observer'=>false,'admin'=>$admin];
}
function sc_need($u,$cap='allowed'): array {
 $a=sc_access($u);if(empty($a[$cap]))Http::error('دسترسی مجاز نیست',403);return $a;
}
function sc_service_vehicle_details(int $id): ?array {
 if($id<=0)return null;
 if(function_exists('_ssv_tables'))_ssv_tables();
 if(function_exists('_ssv_sepand_schema'))_ssv_sepand_schema();
 $row=Db::one('SELECT * FROM school_service_vehicles WHERE id=? AND is_active=1 LIMIT 1',[$id]);
 if(!$row)return null;
 $ownerName=null;$companyName=null;
 if(!empty($row['sepand_driver_national_code'])){
  $driverTable=Db::one("SELECT COUNT(*) n FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name='school_service_sepand_drivers'");
  if((int)($driverTable['n']??0)>0){
   $driver=Db::one('SELECT first_name,last_name,company_name FROM school_service_sepand_drivers WHERE national_code=? LIMIT 1',[$row['sepand_driver_national_code']]);
   if($driver){$ownerName=trim((string)($driver['first_name']??'').' '.(string)($driver['last_name']??''))?:null;$companyName=$driver['company_name']??null;}
  }
 }
 $two=(string)($row['plate_two']??'');$letter=(string)($row['plate_letter']??'');$three=(string)($row['plate_three']??'');$region=(string)($row['plate_region_code']??'');
 $inspection=Db::one('SELECT COUNT(*) n FROM school_service_inspections WHERE plate_two=? AND plate_letter=? AND plate_three=? AND plate_region_code=?',[$two,$letter,$three,$region]);
 return ['id'=>(int)$row['id'],'plate_two'=>$two,'plate_letter'=>$letter,'plate_three'=>$three,'plate_region_code'=>$region,
  'vehicle_type'=>(string)($row['vehicle_type']??$row['sepand_tip']??''),'model_year'=>(string)($row['sepand_make_year']??''),
  'owner_name'=>$ownerName,'company_name'=>$companyName,'inspection_count'=>(int)($inspection['n']??0)];
}
function sc_vehicle_snapshot_by_plate(array $plate): ?array {
 $digits=static function($v){$v=(string)$v;return strtr($v,array_combine(preg_split('//u','۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩',-1,PREG_SPLIT_NO_EMPTY),str_split('01234567890123456789')));};
 $two=preg_replace('/\D+/','',$digits($plate['plate_two']??''));$three=preg_replace('/\D+/','',$digits($plate['plate_three']??''));$region=preg_replace('/\D+/','',$digits($plate['plate_region_code']??''));
 $letter=trim((string)($plate['plate_letter']??''));
 if(!preg_match('/^\d{2}$/D',$two)||!preg_match('/^\d{3}$/D',$three)||!preg_match('/^\d{2}$/D',$region)||!preg_match('/^[\p{L}]{1,8}$/uD',$letter))Http::error('پلاک واردشده کامل و معتبر نیست.',422);
 $row=Db::one('SELECT id FROM school_service_vehicles WHERE plate_two=? AND plate_letter=? AND plate_three=? AND plate_region_code=? AND is_active=1 LIMIT 1',[$two,$letter,$three,$region]);
 return $row?sc_service_vehicle_details((int)$row['id']):null;
}
function sc_text($v,$max,$required=true): string {
 if(!is_string($v))Http::error('مقدار نامعتبر است',422);
 $v=trim($v);if(($required&&$v==='')||mb_strlen($v)>$max)Http::error('اطلاعات ناقص یا طولانی است',422);return $v;
}
function sc_phone($v,$type): string {
 $v=sc_text($v,30);
 $v=strtr($v,array_combine(preg_split('//u','۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩',-1,PREG_SPLIT_NO_EMPTY),str_split('01234567890123456789')));
 $v=preg_replace('/[\s()\-]+/u','',$v);
 if(str_starts_with($v,'+98'))$v='0'.substr($v,3);
 if(str_starts_with($v,'0098'))$v='0'.substr($v,4);
 if(!preg_match($type==='driver'?'/^09[0-9]{9}$/D':'/^0[1-9][0-9]{9}$/D',$v))Http::error('شماره تماس معتبر وارد کنید',422);
 return $v;
}
function sc_reception_type($value): string {
 if(!is_string($value)||!in_array($value,['phone','in_person'],true))Http::error('نوع دریافت شکایت را انتخاب کنید',422);
 return $value;
}
function sc_received_date($value): string {
 $date=sc_date($value);
 $now=(new DateTimeImmutable('now',new DateTimeZone('Asia/Tehran')))->format('Y-m-d H:i:s');
 if($date>$now)Http::error('تاریخ دریافت شکایت نمی‌تواند در آینده باشد',422);
 return $date;
}
function sc_deadline($hours): string {
 return (new DateTimeImmutable('now',new DateTimeZone('Asia/Tehran')))->modify('+'.(int)$hours.' hours')->format('Y-m-d H:i:s');
}
function sc_date($v): string {
 $v=sc_text($v,19);$d=DateTimeImmutable::createFromFormat('!Y-m-d H:i:s',$v,new DateTimeZone('Asia/Tehran'));
 if(!$d||$d->format('Y-m-d H:i:s')!==$v)Http::error('تاریخ نامعتبر است',422);return $v;
}
// Overall SLA is fixed at creation from the two snapshotted stage budgets.
// Each completed stage is measured against the preceding assignment event.
function sc_overall_due_expr(): string {
 return "TIMESTAMPADD(HOUR,c.review_hours+c.supervisor_hours,c.created_at)";
}
function sc_completed_on_time_expr(): string {
 $overall=sc_overall_due_expr();
 return "(c.status='closed' AND c.closed_at<=$overall AND c.closed_at<=c.due_at AND NOT EXISTS (
 SELECT 1 FROM school_complaint_events finish
 JOIN school_complaint_events stage ON stage.id=(
 SELECT MAX(prev.id) FROM school_complaint_events prev
 WHERE prev.complaint_id=finish.complaint_id AND prev.id<finish.id AND prev.action IN ('created','escalate','return'))
 WHERE finish.complaint_id=c.id AND finish.action IN ('escalate','return','close')
 AND finish.created_at>TIMESTAMPADD(HOUR,CASE WHEN stage.action='escalate' THEN c.supervisor_hours ELSE c.review_hours END,stage.created_at)
 ))";
}
function sc_allowed_actions($r,$u): array {
 if(!empty($u['sc_observe']))return [];
 if($r['status']==='closed'||(int)$r['assigned_to']!==(int)$u['id'])return [];
 $status=$r['status'];$actions=['note'];
 if(in_array($status,['pending','returned'],true))$actions[]='start';
 if(in_array($status,['pending','in_progress','returned','escalated'],true))$actions[]='reply';
 if(in_array($status,['pending','in_progress','answered','returned'],true))$actions[]='escalate';
 if($status==='escalated'&&(int)$r['supervisor_id']===(int)$u['id']){$actions[]='return';$actions[]='close';}
 elseif($status==='answered'&&!(sc_config()['require_supervisor']??true))$actions[]='close';
 return $actions;
}
function sc_case($id,$u): array {
 $a=sc_need($u);$r=Db::one('SELECT * FROM school_complaints WHERE id=?',[$id]);
 if(!$r)Http::error('پرونده یافت نشد',404);
 if(!empty($u['sc_complainant'])&&(int)($r['complainant_id']??0)!==(int)$u['id'])Http::error('دسترسی به پرونده مجاز نیست',403);
 if(empty($u['sc_complainant'])&&!$a['report']&&(int)$r['created_by']!==(int)$u['id']&&(int)$r['assigned_to']!==(int)$u['id']&&(int)$r['supervisor_id']!==(int)$u['id']&&!Db::one('SELECT id FROM school_complaint_events WHERE complaint_id=? AND actor_id=? LIMIT 1',[$id,$u['id']]))Http::error('دسترسی به پرونده مجاز نیست',403);
 $r['school_snapshot']=json_decode($r['school_snapshot'],true);$r['company_snapshot']=json_decode($r['company_snapshot'],true);
 $r['service_vehicle_snapshot']=!empty($r['service_vehicle_snapshot'])?json_decode($r['service_vehicle_snapshot'],true):null;$r['student_snapshot']=!empty($r['student_snapshot'])?json_decode($r['student_snapshot'],true):null;
 $r['can_edit_reception']=!empty($a['receive'])&&(!empty($a['admin'])||(int)$r['created_by']===(int)$u['id']);
 $r['reception_audit']=Db::all('SELECT actor_id,old_reception_type,new_reception_type,old_received_at,new_received_at,changed_at FROM school_complaint_reception_audit WHERE complaint_id=? ORDER BY id DESC LIMIT 50',[$id]);
 $r['allowed_actions']=sc_allowed_actions($r,$u);
 $r['can_act']=!empty($r['allowed_actions']);
 $overall=(new DateTimeImmutable($r['created_at'],new DateTimeZone('Asia/Tehran')))->modify('+'.((int)$r['review_hours']+(int)$r['supervisor_hours']).' hours');
 $r['overall_due_at']=$overall->format('Y-m-d H:i:s');
 $r['overall_remaining_minutes']=(int)floor(($overall->getTimestamp()-time())/60);
 $r['overall_overdue']=$r['status']==='closed' ? $r['closed_at']>$r['overall_due_at'] : $r['overall_remaining_minutes']<0;
 $r['can_attach']=$r['status']!=='closed'&&(empty($u['sc_observe'])&&((int)$r['assigned_to']===(int)$u['id']||(int)$r['created_by']===(int)$u['id']));
 $r['assigned_name']=sc_identity_name((int)$r['assigned_to']);
 $r['remaining_minutes']=(int)floor(((new DateTimeImmutable($r['due_at'],new DateTimeZone('Asia/Tehran')))->getTimestamp()-time())/60);
 $r['overdue']=$r['status']!=='closed'&&new DateTimeImmutable($r['due_at'],new DateTimeZone('Asia/Tehran'))<new DateTimeImmutable('now');
 return $r;
}
function sc_list($u,$inbox=false,$summary=false): array {
 $a=sc_need($u);$w=['1=1'];$p=[];
 if($inbox&&!$a['report']){$w[]='(c.assigned_to=? OR c.created_by=? OR EXISTS (SELECT 1 FROM school_complaint_events e WHERE e.complaint_id=c.id AND e.actor_id=?)'.((!empty($a['receive'])||!empty($a['supervisor']))?" OR c.status='pending'":'').')';array_push($p,$u['id'],$u['id'],$u['id']);}
 elseif(!$a['report']){$w[]='(c.created_by=? OR c.assigned_to=? OR c.supervisor_id=? OR EXISTS (SELECT 1 FROM school_complaint_events e WHERE e.complaint_id=c.id AND e.actor_id=?))';array_push($p,$u['id'],$u['id'],$u['id'],$u['id']);}
 foreach(['school_id','company_id'] as $k)if(!empty($_GET[$k])){$w[]="c.$k=?";$p[]=(int)$_GET[$k];}
 foreach(['first_name','last_name','phone'] as $k)if(!empty($_GET[$k])){$w[]="c.$k LIKE ?";$p[]='%'.sc_text($_GET[$k],100).'%';}
 foreach(['from'=>'>=','to'=>'<='] as $k=>$op)if(!empty($_GET[$k])){$w[]="c.received_at $op ?";$p[]=sc_date($_GET[$k]);}
 foreach(['status','complainant_type','reception_type','tracking_code','subject'] as $k)if(isset($_GET[$k])&&$_GET[$k]!==''){$w[]="c.$k=?";$p[]=sc_text($_GET[$k],255);}
 if(!empty($_GET['district'])){$w[]="JSON_UNQUOTE(JSON_EXTRACT(c.school_snapshot,'$.educational_district'))=?";$p[]=sc_text($_GET['district'],100);}
 foreach(['closed_from'=>'>=','closed_to'=>'<='] as $k=>$op)if(!empty($_GET[$k])){$w[]="c.closed_at $op ?";$p[]=sc_date($_GET[$k]);}
 foreach(['assigned_to','created_by','supervisor_id'] as $k)if(!empty($_GET[$k])){$w[]="c.$k=?";$p[]=(int)$_GET[$k];}
 if(($_GET['overdue']??'')==='1')$w[]="(c.status<>'closed' AND c.due_at<NOW())";
 $where=implode(' AND ',$w);
 if($summary){$onTime=sc_completed_on_time_expr();$overallDue=sc_overall_due_expr();$metrics=Db::one("SELECT COUNT(*) total,COALESCE(SUM(c.status='pending'),0) pending,COALESCE(SUM(c.status='in_progress'),0) in_progress,COALESCE(SUM(c.status='answered'),0) answered,COALESCE(SUM(c.status='returned'),0) returned,COALESCE(SUM(c.status='escalated'),0) escalated,COALESCE(SUM(c.status='closed'),0) closed,COALESCE(SUM(c.status<>'closed' AND c.due_at<NOW()),0) overdue,COALESCE(SUM(c.reception_type='phone'),0) phone,COALESCE(SUM(c.reception_type='in_person'),0) in_person,COALESCE(SUM(c.reception_type IS NULL),0) reception_unknown,COALESCE(SUM(c.complainant_type='parent'),0) parents,COALESCE(SUM(c.complainant_type='driver'),0) drivers,COALESCE(SUM(DATE(c.received_at)=CURRENT_DATE()),0) today,AVG(CASE WHEN c.closed_at IS NOT NULL THEN TIMESTAMPDIFF(MINUTE,c.created_at,c.closed_at) END) average_resolution_minutes,100*SUM(c.status='closed')/NULLIF(COUNT(*),0) resolved_percent,100*SUM($onTime)/NULLIF(SUM(c.status='closed'),0) on_time_percent,COALESCE(SUM(c.status<>'closed' AND $overallDue<NOW()),0) overall_overdue FROM school_complaints c WHERE $where",$p)??[];
 $metrics['charts']=[];
 $receiverName="COALESCE((SELECT CONCAT_WS(' ',u.first_name,u.last_name) FROM users u WHERE u.id=c.created_by),(SELECT a.display_name FROM school_complaint_accounts a WHERE a.id=-c.created_by))";
 $assigneeName="COALESCE((SELECT CONCAT_WS(' ',u.first_name,u.last_name) FROM users u WHERE u.id=c.assigned_to),(SELECT a.display_name FROM school_complaint_accounts a WHERE a.id=-c.assigned_to))";
 foreach(['status'=>'c.status','reception'=>'c.reception_type','type'=>'c.complainant_type','subject'=>'c.subject','district'=>"JSON_UNQUOTE(JSON_EXTRACT(c.school_snapshot,'$.educational_district'))",'school'=>"JSON_UNQUOTE(JSON_EXTRACT(c.school_snapshot,'$.name'))",'company'=>"JSON_UNQUOTE(JSON_EXTRACT(c.company_snapshot,'$.name'))",'day'=>'DATE(c.received_at)', 'overdue'=>"(c.status<>'closed' AND c.due_at<NOW())",'receiver'=>$receiverName,'assignee'=>$assigneeName] as $key=>$expr){$metrics['charts'][$key]=Db::all("SELECT $expr label,COUNT(*) total FROM school_complaints c WHERE $where GROUP BY $expr ORDER BY total DESC LIMIT 12",$p);}
 // Group by Persian calendar month using counts per Gregorian day, not top-N days.
 $days=Db::all("SELECT DATE(c.received_at) label,COUNT(*) total FROM school_complaints c WHERE $where GROUP BY DATE(c.received_at) ORDER BY label",$p);
 $metrics['charts']['month']=[];$metrics['month']=null;
 if(class_exists('IntlDateFormatter')){
  $fmt=new IntlDateFormatter('fa_IR@calendar=persian',IntlDateFormatter::NONE,IntlDateFormatter::NONE,'Asia/Tehran',IntlDateFormatter::TRADITIONAL,'yyyy-MM');
  $months=[];$current=$fmt->format(time());
  foreach($days as $day){$d=new DateTimeImmutable($day['label'].' 12:00:00',new DateTimeZone('Asia/Tehran'));$key=$fmt->format($d);if($key===false)continue;$months[$key]=($months[$key]??0)+(int)$day['total'];}
  $metrics['month']=$months[$current]??0;
  foreach(array_slice($months,-12,null,true) as $key=>$total)$metrics['charts']['month'][]=['label'=>$key,'total'=>$total];
 }
 return $metrics;}
 $page=max(1,min(100000,(int)($_GET['page']??1)));$size=max(1,min(100,(int)($_GET['page_size']??50)));
 $offset=($page-1)*$size;
 $sort=['id'=>'c.id','received_at'=>'c.received_at','status'=>'c.status','due_at'=>'c.due_at','tracking_code'=>'c.tracking_code','last_name'=>'c.last_name'][(string)($_GET['sort']??'id')]??'c.id';
 $direction=strtolower((string)($_GET['direction']??''))==='asc'?'ASC':'DESC';
 $limit=isset($_GET['page'])?"LIMIT $size OFFSET $offset":"LIMIT 500";
 $overallDue=sc_overall_due_expr();
 $rows=Db::all("SELECT c.id,c.complainant_type,c.reception_type,c.school_id,c.company_id,c.tracking_code,c.first_name,c.last_name,c.phone,c.subject,c.status,c.received_at,c.created_at,c.due_at,c.closed_at,c.assigned_to,$overallDue overall_due_at,TIMESTAMPDIFF(MINUTE,NOW(),$overallDue) overall_remaining_minutes,COALESCE((SELECT CONCAT_WS(' ',u.first_name,u.last_name) FROM users u WHERE u.id=c.assigned_to),(SELECT a.display_name FROM school_complaint_accounts a WHERE a.id=-c.assigned_to)) assigned_name,TIMESTAMPDIFF(MINUTE,NOW(),c.due_at) remaining_minutes,JSON_UNQUOTE(JSON_EXTRACT(c.school_snapshot,'$.name')) school_name,JSON_UNQUOTE(JSON_EXTRACT(c.company_snapshot,'$.name')) company_name,(c.status<>'closed' AND c.due_at<NOW()) overdue FROM school_complaints c WHERE $where ORDER BY $sort $direction,c.id DESC $limit",$p);
 if(!isset($_GET['page']))return $rows;
 $total=(int)(Db::one("SELECT COUNT(*) n FROM school_complaints c WHERE $where",$p)['n']??0);
 $result=['rows'=>$rows,'total'=>$total,'page'=>$page,'page_size'=>$size];
 if($inbox){
  $scope=!$a['report']?'(c.assigned_to=? OR c.created_by=? OR EXISTS (SELECT 1 FROM school_complaint_events e WHERE e.complaint_id=c.id AND e.actor_id=?)'.((!empty($a['receive'])||!empty($a['supervisor']))?" OR c.status='pending'":'').')':'1=1';
  $args=!$a['report']?[$u['id'],$u['id'],$u['id']]:[];
  $result['metrics']=Db::one("SELECT COUNT(*) total,COALESCE(SUM(c.status='pending'),0) pending,COALESCE(SUM(c.status IN ('in_progress','returned')),0) in_progress,COALESCE(SUM(c.status='escalated'),0) escalated,COALESCE(SUM(c.status='answered'),0) answered,COALESCE(SUM(c.status='closed'),0) closed,COALESCE(SUM(c.status<>'closed' AND c.due_at<NOW()),0) overdue FROM school_complaints c WHERE $scope",$args)??[];
 }
 return $result;
}
require_once __DIR__.'/school_complaint_accounts.php';
function sc_public_complaint_list(int $complainantId): array {
 $rows=Db::all("SELECT c.id,c.tracking_code,c.status,c.subject,c.created_at,c.service_vehicle_snapshot,c.student_national_code,c.student_snapshot,
 JSON_UNQUOTE(JSON_EXTRACT(c.school_snapshot,'$.name')) school_name,
 (SELECT MAX(e.created_at) FROM school_complaint_events e WHERE e.complaint_id=c.id) last_updated
 FROM school_complaints c WHERE c.complainant_id=? ORDER BY c.id DESC LIMIT 200",[$complainantId]);
 $publicActions=['created'=>'ثبت شد','start'=>'در حال بررسی','reply'=>'پاسخ ثبت شد','close'=>'مختومه شد'];
 foreach($rows as &$row){$events=Db::all("SELECT action,body,visibility,created_at FROM school_complaint_events WHERE complaint_id=? ORDER BY created_at,id",[(int)$row['id']]);$row['history']=[];foreach($events as $event){$visibility=json_decode((string)($event['visibility']??'[]'),true)?:[];$isPublic=in_array('complainant',$visibility,true);if(!$isPublic&&!in_array($event['action'],['created','start','reply','close'],true))continue;$row['history'][]=['status'=>$publicActions[$event['action']]??'به‌روزرسانی پرونده','at'=>$event['created_at'],'message'=>$isPublic?(trim((string)$event['body'])?:null):null];}$row['service_vehicle_snapshot']=!empty($row['service_vehicle_snapshot'])?json_decode($row['service_vehicle_snapshot'],true):null;$row['student_snapshot']=!empty($row['student_snapshot'])?json_decode($row['student_snapshot'],true):null;unset($row['id']);}unset($row);
 return $rows;
}
route('GET','/api/school-complaints/access',function($p,$b,$u){return sc_access($u);});
route('GET','/api/school-complaints/public/mine',function($p,$b,$u){
 if(empty($u['sc_complainant']))Http::error('دسترسی شاکی لازم است',403);return sc_public_complaint_list((int)$u['id']);
});
route('GET','/api/school-complaints/my',function($p,$b,$u){
 if(empty($u['sc_complainant']))Http::error('دسترسی شاکی لازم است',403);
 return sc_public_complaint_list((int)$u['id']);
});
route('POST','/api/school-complaints/submit',function($p,$b,$u){
 if(empty($u['sc_complainant']))Http::error('دسترسی شاکی لازم است',403);
 return SchoolComplaintWizard::submitComplainantComplaint((int)$u['id'],is_array($b)?$b:[]);
});
route('GET','/api/school-complaints/settings',function($p,$b,$u){sc_need($u,'admin');return sc_config();});
route('PUT','/api/school-complaints/settings',function($p,$b,$u){
 sc_need($u,'admin');$review=(int)($b['reviewer']??0);$super=(int)($b['supervisor']??0);
 $receivers=array_values(array_unique(array_filter(array_map('intval',(array)($b['receivers']??[])))));
 $reporters=array_values(array_unique(array_filter(array_map('intval',(array)($b['reporters']??[])))));
 if(!$review||!$super||$review===$super||!$receivers)Http::error('مسئولان و دریافت‌کنندگان را تعیین کنید',422);
 foreach(array_unique(array_merge($receivers,$reporters,[$review,$super])) as $id)if(!sc_identity_active($id))Http::error('کاربر فعال یافت نشد',422);
 $topics=[];foreach((array)($b['topics']??[]) as $topic)$topics[]=sc_text($topic,255);
 $rh=(int)($b['review_hours']??24);$sh=(int)($b['supervisor_hours']??24);
 if(min($rh,$sh)<1||max($rh,$sh)>8760)Http::error('مهلت نامعتبر است',422);
 $auto=(int)($b['auto_escalate_hours']??0);if($auto<0||$auto>8760)Http::error('زمان ارجاع هوشمند نامعتبر است',422);
 $c=['reviewer'=>$review,'supervisor'=>$super,'receivers'=>$receivers,'reporters'=>$reporters,'topics'=>array_values(array_unique($topics)),'review_hours'=>$rh,'supervisor_hours'=>$sh,'auto_escalate_hours'=>$auto,'copy_notifications_to_observers'=>($b['copy_notifications_to_observers']??false)===true,'require_supervisor'=>($b['require_supervisor']??true)===true,'notifications'=>SchoolComplaintNotifications::normalize($b['notifications']??[])];
 Db::run('INSERT INTO school_complaint_settings(id,config) VALUES(1,?) ON DUPLICATE KEY UPDATE config=VALUES(config)',[json_encode($c,JSON_UNESCAPED_UNICODE)]);return ['ok'=>true];
});
route('GET','/api/school-complaints/topics',function($p,$b,$u){sc_need($u);return array_values(array_unique(array_merge(sc_config()['topics']??[],['سایر'])));});
route('GET','/api/school-complaints/users',function($p,$b,$u){
 sc_need($u,'admin');$q=sc_text((string)($_GET['q']??''),100,false);$like='%'.$q.'%';
 $staff=Db::all("SELECT id,first_name,last_name,username FROM users WHERE is_active=1 AND (first_name LIKE ? OR last_name LIKE ? OR username LIKE ? OR CONCAT_WS(' ',first_name,last_name) LIKE ?) ORDER BY last_name,first_name LIMIT 50",[$like,$like,$like,$like]);
 $operators=Db::all('SELECT id,username,display_name FROM school_complaint_accounts WHERE is_active=1 AND (display_name LIKE ? OR username LIKE ?) ORDER BY display_name LIMIT 50',[$like,$like]);
 foreach($operators as $a)$staff[]=['id'=>sc_operator_id((int)$a['id']),'first_name'=>$a['display_name'],'last_name'=>'','username'=>$a['username'].' (اختصاصی شکایات)'];
 return $staff;
});
route('GET','/api/school-complaints/drivers',function($p,$b,$u){
 if(!empty($u['sc_complainant']))Http::error('',403);
 $access=sc_need($u,'receive');$q=sc_text((string)($_GET['q']??''),100,false);
 if(mb_strlen($q)<2)return [];
 $like='%'.$q.'%';
 $rows=Db::all("SELECT first_name,last_name,mobile,national_code FROM school_service_sepand_drivers WHERE first_name LIKE ? OR last_name LIKE ? OR mobile LIKE ? OR national_code LIKE ? OR CONCAT_WS(' ',first_name,last_name) LIKE ? ORDER BY last_name,first_name LIMIT 30",array_fill(0,5,$like));
 if(empty($access['admin']))foreach($rows as &$row){$mobile=preg_replace('/\D+/','',(string)($row['mobile']??''));$nid=preg_replace('/\D+/','',(string)($row['national_code']??''));$row['mobile']=strlen($mobile)>=7?substr($mobile,0,4).'***'.substr($mobile,-4):'***';$row['national_code']=strlen($nid)>=4?'***-**-'.substr($nid,-4):'***';}unset($row);return $rows;
});
route('GET','/api/school-complaints/schools',function($p,$b,$u){
 sc_need($u);$q=sc_text((string)($_GET['q']??''),100,false);
 $rows=Db::all('SELECT id,code,name,educational_district,address,education_level,school_type,gender,shift,student_count,phone,latitude,longitude FROM school_service_schools WHERE is_active=1 AND (name LIKE ? OR code LIKE ? OR educational_district LIKE ? OR address LIKE ?) ORDER BY name LIMIT 100',array_fill(0,4,'%'.$q.'%'));
 $rows=_ssv_attach_school_photo_urls($rows);
 return $rows;
});
route('GET','/api/school-complaints/companies',function($p,$b,$u){
 sc_need($u);$q=sc_text((string)($_GET['q']??''),100,false);
 $cols='c.id,c.name,c.address,c.manager_name,c.manager_mobile,c.landline_phone';
 if(!empty($_GET['school_id']))return Db::all("SELECT $cols FROM school_service_companies c JOIN school_service_school_companies m ON m.company_id=c.id WHERE m.school_id=? AND c.is_active=1 ORDER BY m.is_primary DESC,c.name",[(int)$_GET['school_id']]);
 return Db::all("SELECT $cols FROM school_service_companies c WHERE c.is_active=1 AND c.name LIKE ? ORDER BY c.name LIMIT 100",['%'.$q.'%']);
});
route('GET','/api/school-complaints/vehicles/lookup',function($p,$b,$u){
 sc_need($u);$vehicle=sc_vehicle_snapshot_by_plate(['plate_two'=>$_GET['plate_two']??'','plate_letter'=>$_GET['plate_letter']??'','plate_three'=>$_GET['plate_three']??'','plate_region_code'=>$_GET['plate_region_code']??'']);
 return ['found'=>(bool)$vehicle,'vehicle'=>$vehicle];
});
route('POST','/api/school-complaints',function($p,$b,$u){
 $public=!empty($u['sc_complainant']);if(!$public)sc_need($u,'receive');$key=$b['submission_key']??null;
 if($public)return SchoolComplaintWizard::submitComplainantComplaint((int)$u['id'],is_array($b)?$b:[]);
 if($key!==null&&(!is_string($key)||!preg_match('/^[a-f0-9-]{32,36}$/D',$key)))Http::error('شناسه ثبت نامعتبر است',422);
 if($key!==null&&($existing=Db::one('SELECT id,tracking_code FROM school_complaints WHERE submission_key=?',[$key])))return $existing;
 $c=sc_config();$review=(int)($c['reviewer']??0);$super=(int)($c['supervisor']??0);
 if(!$review||!$super)Http::error('ابتدا گردش رسیدگی را تنظیم کنید',422);
 foreach([$review,$super] as $id)if(!sc_identity_active($id))Http::error('مسئول فعال تعیین نشده است',422);
 if($public){$b['phone']=$u['mobile'];$b['complainant_type']='parent';}
 $type=$b['complainant_type']??'';if(!in_array($type,['parent','driver'],true))Http::error('نوع شاکی نامعتبر است',422);
 $first=sc_text($b['first_name']??'',100);$last=sc_text($b['last_name']??'',100);
 $phone=sc_phone($b['phone']??'',$type);$address=sc_text($b['address']??'',700,$type==='parent');
 $school=Db::one('SELECT id,code,name,educational_district,address,education_level,school_type,gender,shift,student_count,phone,latitude,longitude FROM school_service_schools WHERE id=? AND is_active=1',[(int)($b['school_id']??0)]);
 $company=Db::one('SELECT id,name,address,manager_name,manager_mobile,landline_phone FROM school_service_companies WHERE id=? AND is_active=1',[(int)($b['company_id']??0)]);
 if(!$school||!$company)Http::error('مدرسه و شرکت معتبر انتخاب کنید',422);
 foreach(['address','educational_district','education_level','school_type','phone'] as $k)if(isset($b['school_snapshot'][$k]))$school[$k]=sc_text($b['school_snapshot'][$k],700,false);
 foreach(['address','manager_name','manager_mobile','landline_phone'] as $k)if(isset($b['company_snapshot'][$k]))$company[$k]=sc_text($b['company_snapshot'][$k],500,false);
 $subject=sc_text($b['subject']??'',255);if($subject==='سایر')$subject=sc_text($b['custom_subject']??'',255);elseif(!in_array($subject,(array)($c['topics']??[]),true))Http::error('موضوع معتبر انتخاب کنید',422);$body=sc_text($b['body']??'',12000);
 $reception=$public?'direct':sc_reception_type($b['reception_type']??null);$received=sc_received_date($b['received_at']??'');$rh=(int)$c['review_hours'];$sh=(int)$c['supervisor_hours'];
 $vehicleId=!empty($b['service_vehicle_id'])?(int)$b['service_vehicle_id']:0;$vehicle=$vehicleId?sc_service_vehicle_details($vehicleId):null;
 if(!empty($b['vehicle_check_enabled'])&&!$vehicle)Http::error('خودروی تأییدشده برای این شکایت معتبر نیست؛ پلاک را دوباره بررسی کنید.',422);
 $result=generateTrackingCodeWithRetry(function($code)use($key,$public,$u,$type,$reception,$first,$last,$phone,$address,$school,$company,$subject,$body,$received,$review,$super,$rh,$sh,$c,$vehicle){
 $db=Db::pdo();$db->beginTransaction();
 try{
 $id=Db::insert('INSERT INTO school_complaints(tracking_code,submission_key,complainant_id,complaint_type,complainant_type,reception_type,first_name,last_name,phone,address,school_id,company_id,school_snapshot,company_snapshot,service_vehicle_id,service_vehicle_snapshot,subject,body,received_at,created_by,assigned_to,supervisor_id,review_hours,supervisor_hours,due_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',[$code,$key,$public?$u['id']:null,$public?'direct':$reception,$type,$reception,$first,$last,$phone,$address,$school['id'],$company['id'],json_encode($school,JSON_UNESCAPED_UNICODE),json_encode($company,JSON_UNESCAPED_UNICODE),$vehicle['id']??null,$vehicle?json_encode($vehicle,JSON_UNESCAPED_UNICODE):null,$subject,$body,$received,$u['id'],$review,$super,$rh,$sh,sc_deadline($rh)]);
 $eventId=Db::insert("INSERT INTO school_complaint_events(complaint_id,actor_id,action,body,visibility) VALUES(?,?,'created','',JSON_ARRAY('official','complainant'))",[$id,$public?-$u['id']:$u['id']]);
 SchoolComplaintNotifications::queue((int)$id,(int)$eventId,'created',$c);
 if($public)SchoolComplaintNotifications::enqueueComplainant((int)$id,(int)$eventId,'created');
 sc_notify($review,$id,'شکایت جدید سرویس مدارس');$db->commit();
 if($public)SchoolComplaintNotifications::dispatchAfterCommit(10);
 return ['id'=>$id,'tracking_code'=>$code];
 }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
 });
 return $result;
});
route('GET','/api/school-complaints/inbox',function($p,$b,$u){return sc_list($u,true);});
route('GET','/api/school-complaints/search',function($p,$b,$u){return sc_list($u);});
route('GET','/api/school-complaints/dashboard',function($p,$b,$u){return sc_list($u,false,true);});
route('GET','/api/school-complaints/{id}',function($p,$b,$u){
 $r=sc_case((int)$p['id'],$u);if(!empty($u['sc_complainant'])){$events=Db::all("SELECT action,body,visibility,created_at FROM school_complaint_events WHERE complaint_id=? ORDER BY id",[$r['id']]);$labels=['created'=>'ثبت شد','start'=>'در حال بررسی','reply'=>'پاسخ ثبت شد','close'=>'مختومه شد'];$r['events']=[];foreach($events as $event){$visibility=json_decode((string)($event['visibility']??'[]'),true)?:[];$isPublic=in_array('complainant',$visibility,true);if(!$isPublic&&!in_array($event['action'],['created','start','reply','close'],true))continue;$r['events'][]=['action'=>$event['action'],'body'=>$isPublic?$event['body']:'','created_at'=>$event['created_at'],'status_label'=>$labels[$event['action']]??'به‌روزرسانی پرونده'];}unset($r['assigned_name'],$r['reception_audit'],$r['allowed_actions'],$r['can_act'],$r['can_attach'],$r['can_edit_reception']);return $r;}$r['events']=Db::all("SELECT e.*,COALESCE(NULLIF(CONCAT_WS(' ',u.first_name,u.last_name),''),a.display_name) actor_name FROM school_complaint_events e LEFT JOIN users u ON u.id=e.actor_id LEFT JOIN school_complaint_accounts a ON a.id=-e.actor_id WHERE e.complaint_id=? ORDER BY e.id",[$r['id']]);return $r;
});
route('PATCH','/api/school-complaints/{id}/reception',function($p,$b,$u){
 $a=sc_need($u,'receive');$id=(int)$p['id'];
 $case=sc_case($id,$u);
 if(empty($a['admin'])&&(int)$case['created_by']!==(int)$u['id'])Http::error('اصلاح اطلاعات دریافت این پرونده مجاز نیست',403);
 $reception=sc_reception_type($b['reception_type']??null);
 $received=sc_received_date($b['received_at']??null);
 $db=Db::pdo();$db->beginTransaction();
 try{
  $old=Db::one('SELECT id,reception_type,received_at FROM school_complaints WHERE id=? FOR UPDATE',[$id]);
  if(!$old)Http::error('پرونده یافت نشد',404);
  if($old['reception_type']!==$reception||$old['received_at']!==$received){
   Db::run('UPDATE school_complaints SET reception_type=?,received_at=? WHERE id=?',[$reception,$received,$id]);
   Db::run('INSERT INTO school_complaint_reception_audit(complaint_id,actor_id,old_reception_type,new_reception_type,old_received_at,new_received_at) VALUES(?,?,?,?,?,?)',
     [$id,(int)$u['id'],$old['reception_type'],$reception,$old['received_at'],$received]);
  }
  $db->commit();
 }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
 return ['id'=>$id,'reception_type'=>$reception,'received_at'=>$received];
});
route('GET','/api/school-complaints/{id}/attachments',function($p,$b,$u){
 $r=sc_case((int)$p['id'],$u);
 return Db::all("SELECT id,filename,mime,byte_size,created_at,uploader_id FROM school_complaint_attachments WHERE complaint_id=? ORDER BY id",[$r['id']]);
});
route('POST','/api/school-complaints/{id}/attachments',function($p,$b,$u){
 $id=(int)$p['id'];$r=sc_case($id,$u);
 if(!$r['can_attach'])Http::error('مجوز افزودن مستندات ندارید',403);
 $filename=sc_text($b['filename']??'',255);
 $filename=preg_replace('~[\\\\/\\x00-\\x1f\\x7f]+~u','_',$filename);
 $encoded=$b['content']??null;
 if(!is_string($encoded)||strlen($encoded)>4*1024*1024)Http::error('حجم فایل بیش از حد مجاز است',413);
 $raw=base64_decode($encoded,true);if($raw===false||$raw===''||strlen($raw)>3*1024*1024)Http::error('فایل نامعتبر یا بزرگ است',422);
 $mime=(new finfo(FILEINFO_MIME_TYPE))->buffer($raw);
 $allowed=['image/jpeg','image/png','application/pdf'];
 if(!in_array($mime,$allowed,true))Http::error('فقط تصاویر JPEG و PNG و مستند PDF پذیرفته می‌شوند',422);
 if($mime!=='application/pdf'&&!@getimagesizefromstring($raw))Http::error('تصویر نامعتبر است',422);
 $digest=hash('sha256',$raw);
 $db=Db::pdo();$db->beginTransaction();
 try{
  $locked=Db::one('SELECT status,assigned_to,created_by FROM school_complaints WHERE id=? FOR UPDATE',[$id]);
  if(!$locked||$locked['status']==='closed'||!in_array((int)$u['id'],[(int)$locked['assigned_to'],(int)$locked['created_by']],true)){$db->rollBack();Http::error('مجوز افزودن مستندات ندارید',403);}
  $existing=Db::one('SELECT id FROM school_complaint_attachments WHERE complaint_id=? AND digest=?',[$id,$digest]);
  if($existing){$db->commit();return ['id'=>(int)$existing['id'],'duplicate'=>true];}
  $quota=Db::one('SELECT COUNT(*) n,COALESCE(SUM(byte_size),0) bytes FROM school_complaint_attachments WHERE complaint_id=?',[$id]);
  if((int)$quota['n']>=20||(int)$quota['bytes']+strlen($raw)>30*1024*1024){$db->rollBack();Http::error('ظرفیت مستندات پرونده تکمیل شده است',422);}
  $aid=Db::insert('INSERT INTO school_complaint_attachments(complaint_id,uploader_id,filename,mime,byte_size,digest,content) VALUES(?,?,?,?,?,?,?)',[$id,$u['id'],$filename,$mime,strlen($raw),$digest,$raw]);
  $db->commit();return ['id'=>$aid];
 }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
});
route('GET','/api/school-complaints/{id}/attachments/{attachment_id}',function($p,$b,$u){
 $r=sc_case((int)$p['id'],$u);
 $file=Db::one('SELECT filename,mime,content FROM school_complaint_attachments WHERE complaint_id=? AND id=?',[$r['id'],(int)$p['attachment_id']]);
 if(!$file)Http::error('مستند یافت نشد',404);
 return ['filename'=>$file['filename'],'mime'=>$file['mime'],'content'=>base64_encode($file['content'])];
});
route('POST','/api/school-complaints/{id}/action',function($p,$b,$u){
 $id=(int)$p['id'];sc_case($id,$u);$act=$b['action']??'';
 if(!in_array($act,['start','note','reply','escalate','return','close'],true))Http::error('عملیات نامعتبر است',422);
 $note=sc_text($b['body']??'',12000,$act!=='start');$db=Db::pdo();$db->beginTransaction();
 try{
 $r=Db::one('SELECT * FROM school_complaints WHERE id=? FOR UPDATE',[$id]);
 if(!$r||$r['status']==='closed'||(int)$r['assigned_to']!==(int)$u['id']){$db->rollBack();Http::error('پرونده در اختیار شما نیست یا مختومه شده است',409);}
 if(!in_array($act,sc_allowed_actions($r,$u),true)){$db->rollBack();Http::error('عملیات در وضعیت فعلی مجاز نیست',409);}
 if($act==='start'&&!in_array($r['status'],['pending','returned'],true)){$db->rollBack();Http::error('شروع بررسی در این وضعیت مجاز نیست',409);}
 if($act==='reply'&&!in_array($r['status'],['pending','in_progress','returned','escalated'],true)){$db->rollBack();Http::error('ثبت پاسخ در این وضعیت مجاز نیست',409);}
 if($act==='start'&&in_array($r['status'],['pending','returned'],true))Db::run("UPDATE school_complaints SET status='in_progress' WHERE id=?",[$id]);
 if($act==='reply'&&in_array($r['status'],['pending','in_progress','returned'],true))Db::run("UPDATE school_complaints SET status='answered' WHERE id=?",[$id]);
 if($act==='return'){
 if($r['status']!=='escalated'||(int)$r['supervisor_id']!==(int)$u['id']){$db->rollBack();Http::error('بازگشت فقط توسط مسئول واحد مجاز است',409);}
 $previous=Db::one("SELECT actor_id FROM school_complaint_events WHERE complaint_id=? AND action='escalate' ORDER BY id DESC LIMIT 1",[$id]);
 $reviewer=(int)($previous['actor_id']??0);if(!$reviewer||!sc_identity_active($reviewer)){$db->rollBack();Http::error('رسیدگی‌کننده قبلی فعال نیست',409);}
 Db::run("UPDATE school_complaints SET status='returned',assigned_to=?,due_at=? WHERE id=?",[$reviewer,sc_deadline($r['review_hours']),$id]);
 }
 if($act==='escalate'){
 if(!in_array($r['status'],['pending','in_progress','answered','returned'],true)){$db->rollBack();Http::error('پرونده قبلاً ارجاع شده است',409);}
 if(!sc_identity_active((int)$r['supervisor_id'])){$db->rollBack();Http::error('مسئول واحد فعال نیست',422);}
 Db::run("UPDATE school_complaints SET status='escalated',assigned_to=supervisor_id,due_at=? WHERE id=?",[sc_deadline($r['supervisor_hours']),$id]);
 }
 if($act==='close'&&$r['status']==='escalated'&&(int)$r['supervisor_id']!==(int)$u['id']){$db->rollBack();Http::error('مختومه کردن فقط توسط مسئول واحد مجاز است',409);}
 if($act==='close'&&$r['status']!=='escalated'&&(sc_config()['require_supervisor']??true)){$db->rollBack();Http::error('تأیید مسئول واحد الزامی است',409);}
 if($act==='close')Db::run("UPDATE school_complaints SET status='closed',closed_at=NOW() WHERE id=?",[$id]);
 $defaultVisibility=$act==='reply'?['official','complainant']:['official'];
 $visibility=array_values(array_unique(array_filter((array)($b['visibility']??$defaultVisibility),static fn($value)=>in_array($value,['official','company','complainant'],true))));
 if(!$visibility)$visibility=['official'];
 $eventId=Db::insert('INSERT INTO school_complaint_events(complaint_id,actor_id,action,body,visibility) VALUES(?,?,?,?,?)',[$id,$u['id'],$act,$note,json_encode($visibility,JSON_UNESCAPED_UNICODE)]);
 SchoolComplaintNotifications::queue($id,(int)$eventId,$act,sc_config());
 if(!empty($r['complainant_id'])&&in_array($act,['start','reply','close','escalate','return'],true))SchoolComplaintNotifications::enqueueComplainant($id,(int)$eventId,$act);
 if($act==='escalate')sc_notify($r['supervisor_id'],$id,'ارجاع شکایت سرویس مدارس');
 if($act==='return')sc_notify($reviewer,$id,'بازگشت شکایت برای بررسی تکمیلی');
 if($act==='close')sc_notify($r['created_by'],$id,'مختومه شدن شکایت سرویس مدارس');
 $db->commit();
 if(!empty($r['complainant_id'])&&in_array($act,['start','reply','close','escalate','return'],true))SchoolComplaintNotifications::dispatchAfterCommit(10);
 }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
 return ['ok'=>true];
});
