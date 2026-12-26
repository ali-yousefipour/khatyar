<?php
final class MobileConfigAdmin {
  private static function actor(array $user): int {
    if(empty($user['is_admin'])||(int)($user['id']??0)<1)Http::error('دسترسی مدیریتی لازم است',403);
    return (int)$user['id'];
  }
  private static function decode($raw) {
    $value=is_string($raw)?json_decode($raw,true):$raw;
    if(json_last_error()!==JSON_ERROR_NONE)throw new RuntimeException('Invalid stored mobile config JSON');
    return $value;
  }

  private static function notifyAdmins(int $actor,string $title,string $body,array $data=[]): void {
    try{
      require_once __DIR__.'/Push.php';
      $rows=Db::all("SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE r.is_admin=1 AND u.is_active=1 AND u.id<>?",[$actor]);
      $ids=array_values(array_filter(array_map(static fn($row)=>(int)($row['id']??0),$rows)));
      if($ids)Push::notify($ids,$title,$body,$data+['type'=>'radio_config_change']);
    }catch(Throwable $e){error_log('radio config admin notification failed: '.get_class($e));}
  }
  private static function values(): array {
    $rows=Db::all("SELECT config_key,config_value FROM mobile_config");
    $values=[];
    foreach($rows as $row)$values[$row['config_key']]=json_decode((string)$row['config_value'],true);
    return $values;
  }
  private static function lockConfigRows(): array {
    $rows=Db::all("SELECT config_key,config_value,classification,version FROM mobile_config ORDER BY config_key FOR UPDATE");
    $indexed=[];$values=[];
    foreach($rows as $row){$key=(string)$row['config_key'];$values[$key]=self::decode($row['config_value']);$indexed[$key]=$row;}
    return ['rows'=>$indexed,'values'=>$values];
  }
  private static function rateLimitLocked(int $actor,bool $publish,bool $countChange=true): void {
    Db::run("INSERT INTO mobile_config_admin_limits(actor_id,limit_day,changes_count,publishes_count)
      VALUES(?,CURRENT_DATE,0,0) ON DUPLICATE KEY UPDATE actor_id=VALUES(actor_id)",[$actor]);
    $limits=Db::one("SELECT changes_count,publishes_count FROM mobile_config_admin_limits
      WHERE actor_id=? AND limit_day=CURRENT_DATE FOR UPDATE",[$actor]);
    if($countChange&&(int)$limits['changes_count']>=10)Http::error('سقف روزانه ۱۰ تغییر تنظیمات تکمیل شده است',429);
    if($publish&&(int)$limits['publishes_count']>=5)Http::error('سقف روزانه ۵ انتشار تنظیمات تکمیل شده است',429);
    Db::run("UPDATE mobile_config_admin_limits SET changes_count=changes_count+?,publishes_count=publishes_count+?
      WHERE actor_id=? AND limit_day=CURRENT_DATE",[$countChange?1:0,$publish?1:0,$actor]);
  }
  private static function proposal(int $id): array {
    $row=Db::one("SELECT * FROM mobile_config_proposals WHERE id=? LIMIT 1",[$id]);
    if(!$row)Http::error('درخواست تغییر یافت نشد',404);
    return $row;
  }
  private static function auditProposal(array $proposal,int $actor,string $action,string $reason): void {
    self::writeAudit("INSERT INTO mobile_config_audit(config_key,old_value,new_value,classification,actor_id,change_reason,action)
      VALUES(?,?,?,?,?,?,?)",[
        $proposal['config_key'],$proposal['previous_value'],$proposal['proposed_value'],
        $proposal['classification'],$actor,$reason,$action
      ]);
  }
  private static function writeAudit(string $sql,array $params): void {
    try{Db::run($sql,$params);}catch(Throwable $error){try{require_once __DIR__.'/RadioV2Metrics.php';RadioV2Metrics::increment('config_audit_write_failure_total');}catch(Throwable $ignored){}throw $error;}
  }
  public static function draft(array $user,array $body): array {
    $actor=self::actor($user);require_once __DIR__.'/MobileConfigValidator.php';
    $key=trim((string)($body['key']??''));$reason=trim((string)($body['reason']??''));
    if(!preg_match('/^[a-z][a-z0-9_.-]{1,99}$/D',$key))Http::error('کلید تنظیمات معتبر نیست',422);
    if($reason===''||mb_strlen($reason)>500)Http::error('دلیل تغییر الزامی است',422);
    if(!array_key_exists('value',$body))Http::error('مقدار تنظیمات الزامی است',422);
    $json=json_encode($body['value'],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    if(strlen($json)>16384)Http::error('حجم مقدار تنظیمات بیش از حد مجاز است',413);
    $legalReviewReference=trim((string)($body['legal_review_reference']??''));
    if($key==='receipt.audit_days'&&$body['value']===365&&($legalReviewReference===''||mb_strlen($legalReviewReference)>255))
      Http::error('برای دورهٔ ۳۶۵ روزه، شناسه یا مرجع تأیید حقوقی الزامی است',422);
    if($legalReviewReference!==''&&mb_strlen($legalReviewReference)>255)Http::error('مرجع بررسی حقوقی بیش از حد مجاز است',422);
    $db=Db::pdo();$db->beginTransaction();
    try{
      $locked=self::lockConfigRows();
      $current=$locked['rows'][$key]??null;
      if(!$current)Http::error('کلید تنظیمات از قبل تعریف نشده است',404);
      if($current['classification']!=='sensitive')Http::error('Dual Approval فقط برای تنظیمات Sensitive است',409);
      $validation=MobileConfigValidator::validate([$key=>$body['value']],$locked['values']);
      if(!$validation['valid'])Http::error('مقدار پیشنهادی معتبر نیست: '.json_encode($validation['errors'],JSON_UNESCAPED_UNICODE),422);
      self::rateLimitLocked($actor,false);
      Db::run("INSERT INTO mobile_config_proposals(config_key,proposed_value,previous_value,classification,proposer_id,base_version,status,change_reason,legal_review_reference)
        VALUES(?,?,?,?,?,?,'draft',?,?)",[$key,$json,$current['config_value'],$current['classification'],$actor,(int)$current['version'],$reason,$legalReviewReference!==''?$legalReviewReference:null]);
      $id=(int)$db->lastInsertId();
      $proposal=self::proposal($id);
      self::auditProposal($proposal,$actor,'create',$reason);
      $db->commit();
      self::notifyAdmins($actor,'پیشنهاد تنظیمات حساس Radio v2','یک تغییر حساس برای بررسی مدیر دوم ثبت شد: '.$key,['config_key'=>$key,'proposal_id'=>$id,'status'=>'draft']);
      return ['ok'=>true,'id'=>$id,'status'=>'draft','base_version'=>(int)$current['version']];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  }
  public static function validateProposal(array $user,array $params): array {
    self::actor($user);require_once __DIR__.'/MobileConfigValidator.php';
    $p=self::proposal((int)($params['id']??0));
    if($p['status']!=='draft')Http::error('فقط Draft قابل اعتبارسنجی است',409);
    $current=Db::one("SELECT version FROM mobile_config WHERE config_key=? LIMIT 1",[$p['config_key']]);
    if(!$current||(int)$current['version']!==(int)$p['base_version'])Http::error('نسخه تنظیمات تغییر کرده است؛ Draft قدیمی است',409);
    $value=json_decode((string)$p['proposed_value'],true);
    $result=MobileConfigValidator::validate([$p['config_key']=>$value],self::values());
    return ['id'=>(int)$p['id'],'valid'=>$result['valid'],'errors'=>$result['errors']];
  }
  public static function preview(array $user,array $params): array {
    self::actor($user);$p=self::proposal((int)($params['id']??0));
    $current=Db::one("SELECT config_value,version FROM mobile_config WHERE config_key=? LIMIT 1",[$p['config_key']]);
    return ['id'=>(int)$p['id'],'status'=>$p['status'],'key'=>$p['config_key'],
      'current_value'=>json_decode((string)($current['config_value']??'null'),true),
      'proposed_value'=>json_decode((string)$p['proposed_value'],true),
      'base_version'=>(int)$p['base_version'],'current_version'=>(int)($current['version']??0),
      'proposer_id'=>(int)$p['proposer_id'],'approver_id'=>$p['approver_id']?(int)$p['approver_id']:null,
      'change_reason'=>$p['change_reason']];
  }
  public static function approve(array $user,array $params,array $body=[]): array {
    $actor=self::actor($user);$id=(int)($params['id']??0);
    $db=Db::pdo();$db->beginTransaction();
    try{
      $p=Db::one("SELECT * FROM mobile_config_proposals WHERE id=? FOR UPDATE",[$id]);
      if(!$p)Http::error('درخواست تغییر یافت نشد',404);
      if((int)$p['proposer_id']===$actor)Http::error('پیشنهاددهنده اجازه تأیید تغییر خودش را ندارد',403);
      if($p['config_key']==='receipt.audit_days'&&(int)json_decode((string)$p['proposed_value'],true)===365&&empty($p['legal_review_reference']))
        Http::error('تأیید حقوقی برای دورهٔ ۳۶۵ روزه ثبت نشده است',422);
      if($p['status']!=='draft')Http::error('وضعیت درخواست قابل تأیید نیست',409);
      $locked=self::lockConfigRows();
      $current=$locked['rows'][$p['config_key']]??null;
      if(!$current||(int)$current['version']!==(int)$p['base_version'])Http::error('نسخه تنظیمات تغییر کرده است؛ Draft قدیمی است',409);
      require_once __DIR__.'/MobileConfigValidator.php';
      $validation=MobileConfigValidator::validate([$p['config_key']=>json_decode((string)$p['proposed_value'],true)],$locked['values']);
      if(!$validation['valid'])Http::error('مقدار پیشنهادی معتبر نیست',422);
      $reason=trim((string)($body['reason']??'تأیید مدیر دوم'));
      if($reason===''||mb_strlen($reason)>500)Http::error('دلیل تأیید باید بین ۱ تا ۵۰۰ نویسه باشد',422);
      Db::run("UPDATE mobile_config_proposals SET status='approved',approver_id=?,review_reason=?,reviewed_at=NOW() WHERE id=?",[$actor,$reason,$id]);
      $p=self::proposal($id);self::auditProposal($p,$actor,'approve',$reason);
      $db->commit();
      self::notifyAdmins($actor,'تأیید پیشنهاد تنظیمات Radio v2','پیشنهاد '.$p['config_key'].' تأیید شد و در انتظار انتشار است.',['config_key'=>$p['config_key'],'proposal_id'=>$id,'status'=>'approved']);
      return ['ok'=>true,'id'=>$id,'status'=>'approved','approver_id'=>$actor];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  }
  public static function reject(array $user,array $params,array $body): array {
    $actor=self::actor($user);$id=(int)($params['id']??0);$reason=trim((string)($body['reason']??''));
    if($reason===''||mb_strlen($reason)>500)Http::error('دلیل رد درخواست الزامی است',422);
    $db=Db::pdo();$db->beginTransaction();
    try{
      $p=Db::one("SELECT * FROM mobile_config_proposals WHERE id=? FOR UPDATE",[$id]);
      if(!$p)Http::error('درخواست تغییر یافت نشد',404);
      if((int)$p['proposer_id']===$actor)Http::error('پیشنهاددهنده اجازه رد یا تأیید تغییر خودش را ندارد',403);
      if($p['status']!=='draft')Http::error('وضعیت درخواست قابل رد نیست',409);
      Db::run("UPDATE mobile_config_proposals SET status='rejected',approver_id=?,review_reason=?,reviewed_at=NOW() WHERE id=?",[$actor,$reason,$id]);
      $p=self::proposal($id);self::auditProposal($p,$actor,'reject',$reason);
      $db->commit();
      self::notifyAdmins($actor,'رد پیشنهاد تنظیمات Radio v2','پیشنهاد '.$p['config_key'].' رد شد.',['config_key'=>$p['config_key'],'proposal_id'=>$id,'status'=>'rejected']);
      return ['ok'=>true,'id'=>$id,'status'=>'rejected'];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  }
  public static function publishProposal(array $user,array $params): array {
    $actor=self::actor($user);$id=(int)($params['id']??0);require_once __DIR__.'/MobileConfigValidator.php';
    $db=Db::pdo();$db->beginTransaction();
    try{
      $p=Db::one("SELECT * FROM mobile_config_proposals WHERE id=? FOR UPDATE",[$id]);
      if(!$p)Http::error('درخواست تغییر یافت نشد',404);
      if($p['config_key']==='receipt.audit_days'&&(int)json_decode((string)$p['proposed_value'],true)===365&&empty($p['legal_review_reference']))
        Http::error('تأیید حقوقی برای دورهٔ ۳۶۵ روزه ثبت نشده است',422);
      if($p['status']!=='approved'||(int)$p['approver_id']!==$actor)Http::error('انتشار فقط توسط مدیر تأییدکننده مجاز است',403);
      $locked=self::lockConfigRows();
      $current=$locked['rows'][$p['config_key']]??null;
      if(!$current||(int)$current['version']!==(int)$p['base_version'])Http::error('نسخه تنظیمات تغییر کرده است؛ انتشار متوقف شد',409);
      $value=json_decode((string)$p['proposed_value'],true);
      $validation=MobileConfigValidator::validate([$p['config_key']=>$value],$locked['values']);
      if(!$validation['valid'])Http::error('مقدار پیشنهادی دیگر معتبر نیست',422);
      self::rateLimitLocked($actor,true,false);
      $json=(string)$p['proposed_value'];
      Db::run("UPDATE mobile_config SET config_value=?,version=version+1,updated_by=?,updated_at=NOW() WHERE config_key=?",[$json,$actor,$p['config_key']]);
      Db::run("UPDATE mobile_config_proposals SET status='published',published_at=NOW() WHERE id=?",[$id]);
      $p=self::proposal($id);self::auditProposal($p,$actor,'publish',(string)$p['change_reason']);
      $db->commit();
      self::notifyAdmins($actor,'انتشار تنظیمات حساس Radio v2','تغییر حساس '.$p['config_key'].' منتشر شد.',['config_key'=>$p['config_key'],'proposal_id'=>$id,'status'=>'published']);
      return ['ok'=>true,'id'=>$id,'status'=>'published','version'=>(int)$current['version']+1];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  }
  public static function rollbackProposal(array $user,array $params,array $body=[]): array {
    $actor=self::actor($user);$id=(int)($params['id']??0);
    $reason=trim((string)($body['reason']??'بازگشت تغییر'));
    if($reason===''||mb_strlen($reason)>500)Http::error('دلیل بازگشت باید بین ۱ تا ۵۰۰ نویسه باشد',422);
    $db=Db::pdo();$db->beginTransaction();
    try{
      $p=Db::one("SELECT * FROM mobile_config_proposals WHERE id=? FOR UPDATE",[$id]);
      if(!$p)Http::error('درخواست تغییر یافت نشد',404);
      if($p['status']!=='published')Http::error('فقط تغییر منتشرشده قابل بازگشت است',409);
      $current=Db::one("SELECT version FROM mobile_config WHERE config_key=? FOR UPDATE",[$p['config_key']]);
      if(!$current||(int)$current['version']!==(int)$p['base_version']+1)Http::error('تنظیمات بعد از این انتشار تغییر کرده است؛ Rollback خودکار امن نیست',409);
      $old=(string)($p['previous_value']??'null');
      Db::run("UPDATE mobile_config SET config_value=?,version=version+1,updated_by=?,updated_at=NOW() WHERE config_key=?",[$old,$actor,$p['config_key']]);
      Db::run("UPDATE mobile_config_proposals SET status='rolled_back',rolled_back_at=NOW() WHERE id=?",[$id]);
      self::writeAudit("INSERT INTO mobile_config_audit(config_key,old_value,new_value,classification,actor_id,change_reason,action) VALUES(?,?,?,?,?,?, 'rollback')",[$p['config_key'],$p['proposed_value'],$old,$p['classification'],$actor,$reason]);
      $db->commit();
      self::notifyAdmins($actor,'بازگشت تنظیمات Radio v2','تغییر '.$p['config_key'].' بازگردانی شد.',['config_key'=>$p['config_key'],'proposal_id'=>$id,'status'=>'rolled_back']);
      return ['ok'=>true,'id'=>$id,'status'=>'rolled_back','version'=>(int)$current['version']+1];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  }
  public static function list(array $user): array {
    self::actor($user);
    $rows=Db::all("SELECT config_key,config_value,classification,description,version,updated_by,updated_at
      FROM mobile_config ORDER BY classification,config_key");
    foreach($rows as &$row)$row['config_value']=self::decode($row['config_value']??null);
    unset($row);
    return ['items'=>$rows];
  }
  public static function save(array $user,array $body): array {
    require_once __DIR__.'/MobileConfigValidator.php';
    $actor=self::actor($user);
    $key=trim((string)($body['key']??''));
    $reason=trim((string)($body['reason']??''));
    $expectedVersion=filter_var($body['expected_version']??null,FILTER_VALIDATE_INT);
    if($expectedVersion===false||$expectedVersion===null)Http::error('نسخه مورد انتظار الزامی است',422);
    if(!preg_match('/^[a-z][a-z0-9_.-]{1,99}$/D',$key))Http::error('کلید تنظیمات معتبر نیست',422);
    if(!array_key_exists('value',$body))Http::error('مقدار تنظیمات الزامی است',422);
    if(strlen(json_encode($body['value'],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR))>16384)Http::error('حجم مقدار تنظیمات بیش از حد مجاز است',413);
    if($reason===''||mb_strlen($reason)>500)Http::error('دلیل تغییر باید بین ۱ تا ۵۰۰ نویسه باشد',422);
    $json=json_encode($body['value'],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    $db=Db::pdo();$db->beginTransaction();
    try {
      $locked=self::lockConfigRows();
      $current=$locked['rows'][$key]??null;
      if(!$current)Http::error('کلید تنظیمات از قبل تعریف نشده است',404);
      $classification=(string)$current['classification'];
      $validation=MobileConfigValidator::validate([$key=>$body['value']],$locked['values']);
      if(!$validation['valid'])Http::error('مقدار تنظیمات معتبر نیست: '.json_encode($validation['errors'],JSON_UNESCAPED_UNICODE),422);
      if($classification==='invariant')Http::error('تنظیم invariant قابل تغییر نیست',403);
      if($classification==='sensitive')Http::error('این تنظیم فقط از مسیر Dual Approval قابل انتشار است',409);
      Db::run("INSERT INTO mobile_config_admin_limits(actor_id,limit_day,changes_count,publishes_count)
        VALUES(?,CURRENT_DATE,0,0) ON DUPLICATE KEY UPDATE actor_id=VALUES(actor_id)",[$actor]);
      $limits=Db::one("SELECT changes_count,publishes_count FROM mobile_config_admin_limits
        WHERE actor_id=? AND limit_day=CURRENT_DATE FOR UPDATE",[$actor]);
      if((int)$limits['changes_count']>=10)Http::error('سقف روزانه ۱۰ تغییر تنظیمات تکمیل شده است',429);
      if((int)$limits['publishes_count']>=5)Http::error('سقف روزانه ۵ انتشار تنظیمات تکمیل شده است',429);
      $old=$current;
      if((int)$old['version']!==(int)$expectedVersion)Http::error('نسخه تنظیمات تغییر کرده است؛ فهرست را تازه‌سازی کنید',409);
      $oldValue=self::decode($old['config_value']);
      $action=$oldValue===null?'create':'update';
      Db::run("UPDATE mobile_config SET config_value=?,version=version+1,updated_by=?,updated_at=NOW() WHERE config_key=?",[$json,$actor,$key]);
      self::writeAudit("INSERT INTO mobile_config_audit(config_key,old_value,new_value,classification,actor_id,change_reason,action)
        VALUES(?,?,?,?,?,?,?)",[$key,$old['config_value'],$json,$classification,$actor,$reason,'publish']);
      Db::run("UPDATE mobile_config_admin_limits SET changes_count=changes_count+1,publishes_count=publishes_count+1
        WHERE actor_id=? AND limit_day=CURRENT_DATE",[$actor]);
      $db->commit();
      return ['ok'=>true,'key'=>$key,'version'=>(int)$old['version']+1,'published'=>true];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  }
  public static function proposals(array $user): array {
    self::actor($user);
    $rows=Db::all("SELECT id,config_key,proposed_value,previous_value,classification,proposer_id,approver_id,base_version,status,change_reason,review_reason,legal_review_reference,created_at,reviewed_at,published_at,rolled_back_at FROM mobile_config_proposals ORDER BY id DESC LIMIT 100");
    foreach($rows as &$row){$row['proposed_value']=self::decode($row['proposed_value']);$row['previous_value']=self::decode($row['previous_value']??null);}
    unset($row);return ['items'=>$rows];
  }
  public static function audit(array $user): array {
    self::actor($user);
    $rows=Db::all("SELECT id,config_key,old_value,new_value,classification,actor_id,change_reason,action,created_at
      FROM mobile_config_audit ORDER BY id DESC LIMIT 100");
    foreach($rows as &$row){
      $row['old_value']=self::decode($row['old_value']??null);
      $row['new_value']=self::decode($row['new_value']??null);
    }
    unset($row);
    return ['items'=>$rows];
  }
  public static function remove(array $user,array $params,array $body): array {
    $actor=self::actor($user);
    $key=trim((string)($params['key']??''));
    $reason=trim((string)($body['reason']??''));
    $expectedVersion=filter_var($body['expected_version']??null,FILTER_VALIDATE_INT);
    if($expectedVersion===false||$expectedVersion===null)Http::error('نسخه مورد انتظار الزامی است',422);
    if(!preg_match('/^[a-z][a-z0-9_.-]{1,99}$/D',$key))Http::error('کلید تنظیمات معتبر نیست',422);
    if($reason===''||mb_strlen($reason)>500)Http::error('دلیل حذف الزامی است',422);
    $db=Db::pdo();$db->beginTransaction();
    try{
      $locked=self::lockConfigRows();
      $old=$locked['rows'][$key]??null;
      if(!$old)Http::error('تنظیمات یافت نشد',404);
      Db::run("INSERT INTO mobile_config_admin_limits(actor_id,limit_day,changes_count,publishes_count)
        VALUES(?,CURRENT_DATE,0,0) ON DUPLICATE KEY UPDATE actor_id=VALUES(actor_id)",[$actor]);
      $limits=Db::one("SELECT changes_count,publishes_count FROM mobile_config_admin_limits
        WHERE actor_id=? AND limit_day=CURRENT_DATE FOR UPDATE",[$actor]);
      if((int)$limits['changes_count']>=10)Http::error('سقف روزانه ۱۰ تغییر تنظیمات تکمیل شده است',429);
      if((int)$limits['publishes_count']>=5)Http::error('سقف روزانه ۵ انتشار تنظیمات تکمیل شده است',429);
      if((int)$old['version']!==(int)$expectedVersion)Http::error('نسخه تنظیمات تغییر کرده است؛ فهرست را تازه‌سازی کنید',409);
      if($old['classification']!=='operational')Http::error('تنظیمات sensitive یا invariant قابل حذف مستقیم نیست',403);
      $json=(string)$old['config_value'];
      Db::run("DELETE FROM mobile_config WHERE config_key=?",[$key]);
      self::writeAudit("INSERT INTO mobile_config_audit(config_key,old_value,new_value,classification,actor_id,change_reason,action)
        VALUES(?,?,?, ?,?,?, 'delete')",[$key,$json,'null',$old['classification'],$actor,$reason]);
      Db::run("UPDATE mobile_config_admin_limits SET changes_count=changes_count+1,publishes_count=publishes_count+1
        WHERE actor_id=? AND limit_day=CURRENT_DATE",[$actor]);
      $db->commit();
      return ['ok'=>true,'key'=>$key,'deleted'=>true];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  }
}
