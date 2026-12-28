<?php
final class SchoolComplaintWizard {
 public static function submitComplainantComplaint(int $complainantId,array $data): array {
  $person=Db::one('SELECT id,mobile,first_name,last_name,address FROM complainants WHERE id=?',[$complainantId]);
  if(!$person)Http::error('نشست شاکی معتبر نیست',401);
  $config=sc_config();$review=(int)($config['reviewer']??0);$supervisor=(int)($config['supervisor']??0);
  if(!$review||!$supervisor||!sc_identity_active($review)||!sc_identity_active($supervisor))Http::error('گردش رسیدگی تنظیم نشده است',422);
  $first=sc_text($data['first_name']??'',100);if($first==='')$first=sc_text($person['first_name']??'',100);
  $last=sc_text($data['last_name']??'',100);if($last==='')$last=sc_text($person['last_name']??'',100);
  $address=sc_text($data['address']??'',700);if($address==='')$address=sc_text($person['address']??'',700);
  if($first===''||$last===''||$address==='')Http::error('مشخصات شاکی را کامل کنید',422);
  $school=Db::one('SELECT id,code,name,educational_district,address,education_level,school_type,gender,shift,student_count,phone,latitude,longitude FROM school_service_schools WHERE id=? AND is_active=1',[(int)($data['school_id']??0)]);
  $company=Db::one('SELECT id,name,address,manager_name,manager_mobile,landline_phone FROM school_service_companies WHERE id=? AND is_active=1',[(int)($data['company_id']??0)]);
  if(!$school||!$company)Http::error('مدرسه و شرکت معتبر انتخاب کنید',422);
  $vehicleId=!empty($data['vehicle_check_enabled'])?(int)($data['service_vehicle_id']??0):0;
  $vehicle=$vehicleId?sc_service_vehicle_details($vehicleId):null;
  if(!empty($data['vehicle_check_enabled'])&&!$vehicle)Http::error('خودروی تأییدشده برای این شکایت معتبر نیست؛ پلاک را دوباره بررسی کنید.',422);
  $subject=sc_text($data['subject']??'',255);if($subject==='سایر')$subject=sc_text($data['custom_subject']??'',255);elseif(!in_array($subject,(array)($config['topics']??[]),true))Http::error('موضوع معتبر انتخاب کنید',422);
  $body=sc_text($data['body']??'',12000);$received=(new DateTimeImmutable('now',new DateTimeZone('Asia/Tehran')))->format('Y-m-d H:i:s');$rh=(int)($config['review_hours']??24);$sh=(int)($config['supervisor_hours']??24);
  $key=$data['submission_key']??null;if(!is_string($key)||!preg_match('/^[a-f0-9-]{32,36}$/D',$key))Http::error('شناسه ثبت نامعتبر است',422);
  if($r=Db::one('SELECT id,tracking_code,received_at FROM school_complaints WHERE submission_key=? AND complainant_id=?',[$key,$complainantId]))return $r;
  if(Db::one('SELECT id FROM school_complaints WHERE submission_key=? LIMIT 1',[$key])){error_log('school complaint idempotency key ownership collision');Http::error('درخواست ثبت تکراری یا نامعتبر است',409);}
  try{return generateTrackingCodeWithRetry(function($code)use($key,$complainantId,$person,$first,$last,$address,$school,$company,$subject,$body,$received,$review,$supervisor,$rh,$sh,$config,$vehicle){
   $db=Db::pdo();$db->beginTransaction();
   try{
    $id=Db::insert("INSERT INTO school_complaints(tracking_code,submission_key,complainant_id,complaint_type,complainant_type,reception_type,first_name,last_name,phone,address,school_id,company_id,school_snapshot,company_snapshot,service_vehicle_id,service_vehicle_snapshot,subject,body,received_at,created_by,assigned_to,supervisor_id,review_hours,supervisor_hours,due_at) VALUES(?,?,?,'direct','parent','direct',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",[$code,$key,$complainantId,$first,$last,$person['mobile'],$address,$school['id'],$company['id'],json_encode($school,JSON_UNESCAPED_UNICODE),json_encode($company,JSON_UNESCAPED_UNICODE),$vehicle['id']??null,$vehicle?json_encode($vehicle,JSON_UNESCAPED_UNICODE):null,$subject,$body,$received,-$complainantId,$review,$supervisor,$rh,$sh,sc_deadline($rh)]);
    Db::run('UPDATE complainants SET first_name=?,last_name=?,full_name=?,address=? WHERE id=?',[$first,$last,trim($first.' '.$last),$address,$complainantId]);
    $event=Db::insert("INSERT INTO school_complaint_events(complaint_id,actor_id,action,body) VALUES(?,?,'created','')",[$id,-$complainantId]);
    SchoolComplaintNotifications::queue($id,$event,'created',$config);SchoolComplaintNotifications::enqueueComplainant($id,$event,'created');
    sc_notify($review,$id,'شکایت جدید سرویس مدارس');$db->commit();SchoolComplaintNotifications::dispatchAfterCommit(10);return ['id'=>$id,'tracking_code'=>$code,'received_at'=>$received];
   }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  });}catch(PDOException $e){if((int)($e->errorInfo[1]??0)===1062){if($r=Db::one('SELECT id,tracking_code FROM school_complaints WHERE submission_key=? AND complainant_id=?',[$key,$complainantId]))return $r;if(Db::one('SELECT id FROM school_complaints WHERE submission_key=? LIMIT 1',[$key])){error_log('school complaint idempotency key ownership collision');Http::error('درخواست ثبت تکراری یا نامعتبر است',409);}}throw $e;}
 }
}
