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
    if(!preg_match('/^[a-z][a-z0-9_.-]{1,99}$/D',$key))Http::error('کلید تنظیمات معتبر نیست',422);
    if(!array_key_exists('value',$body))Http::error('مقدار تنظیمات الزامی است',422);
    if(strlen(json_encode($body['value'],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR))>16384)Http::error('حجم مقدار تنظیمات بیش از حد مجاز است',413);
    if($reason===''||mb_strlen($reason)>500)Http::error('دلیل تغییر باید بین ۱ تا ۵۰۰ نویسه باشد',422);
    $current=Db::one("SELECT classification FROM mobile_config WHERE config_key=? LIMIT 1",[$key]);
    if(!$current)Http::error('کلید تنظیمات از قبل تعریف نشده است',404);
    $classification=(string)$current['classification'];
    $allRows=Db::all('SELECT config_key,config_value FROM mobile_config');
    $currentValues=[];
    foreach($allRows as $row)$currentValues[$row['config_key']]=json_decode((string)$row['config_value'],true);
    $validation=MobileConfigValidator::validate([$key=>$body['value']],$currentValues);
    if(!$validation['valid'])Http::error('مقدار تنظیمات معتبر نیست: '.json_encode($validation['errors'],JSON_UNESCAPED_UNICODE),422);
    if($classification==='invariant')Http::error('تنظیم invariant قابل تغییر نیست',403);
    if($classification==='sensitive')Http::error('این تنظیم فقط از مسیر Dual Approval قابل انتشار است',409);
    $json=json_encode($body['value'],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    $db=Db::pdo();$db->beginTransaction();
    try {
      Db::run("INSERT INTO mobile_config_admin_limits(actor_id,limit_day,changes_count,publishes_count)
        VALUES(?,CURRENT_DATE,0,0) ON DUPLICATE KEY UPDATE actor_id=VALUES(actor_id)",[$actor]);
      $limits=Db::one("SELECT changes_count,publishes_count FROM mobile_config_admin_limits
        WHERE actor_id=? AND limit_day=CURRENT_DATE FOR UPDATE",[$actor]);
      if((int)$limits['changes_count']>=10)Http::error('سقف روزانه ۱۰ تغییر تنظیمات تکمیل شده است',429);
      if((int)$limits['publishes_count']>=5)Http::error('سقف روزانه ۵ انتشار تنظیمات تکمیل شده است',429);
      $old=Db::one("SELECT config_value,version FROM mobile_config WHERE config_key=? FOR UPDATE",[$key]);
      if(!$old)Http::error('کلید تنظیمات حذف شده است',409);
      $oldValue=self::decode($old['config_value']);
      $action=$oldValue===null?'create':'update';
      Db::run("UPDATE mobile_config SET config_value=?,version=version+1,updated_by=?,updated_at=NOW() WHERE config_key=?",[$json,$actor,$key]);
      Db::run("INSERT INTO mobile_config_audit(config_key,old_value,new_value,classification,actor_id,change_reason,action)
        VALUES(?,?,?,?,?,?,?)",[$key,$old['config_value'],$json,$classification,$actor,$reason,'publish']);
      Db::run("UPDATE mobile_config_admin_limits SET changes_count=changes_count+1,publishes_count=publishes_count+1
        WHERE actor_id=? AND limit_day=CURRENT_DATE",[$actor]);
      $db->commit();
      return ['ok'=>true,'key'=>$key,'version'=>(int)$old['version']+1,'published'=>true];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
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
    if(!preg_match('/^[a-z][a-z0-9_.-]{1,99}$/D',$key))Http::error('کلید تنظیمات معتبر نیست',422);
    if($reason===''||mb_strlen($reason)>500)Http::error('دلیل حذف الزامی است',422);
    $db=Db::pdo();$db->beginTransaction();
    try{
      Db::run("INSERT INTO mobile_config_admin_limits(actor_id,limit_day,changes_count,publishes_count)
        VALUES(?,CURRENT_DATE,0,0) ON DUPLICATE KEY UPDATE actor_id=VALUES(actor_id)",[$actor]);
      $limits=Db::one("SELECT changes_count,publishes_count FROM mobile_config_admin_limits
        WHERE actor_id=? AND limit_day=CURRENT_DATE FOR UPDATE",[$actor]);
      if((int)$limits['changes_count']>=10)Http::error('سقف روزانه ۱۰ تغییر تنظیمات تکمیل شده است',429);
      if((int)$limits['publishes_count']>=5)Http::error('سقف روزانه ۵ انتشار تنظیمات تکمیل شده است',429);
      $old=Db::one("SELECT config_value,classification FROM mobile_config WHERE config_key=? FOR UPDATE",[$key]);
      if(!$old)Http::error('تنظیمات یافت نشد',404);
      if($old['classification']!=='operational')Http::error('تنظیمات sensitive یا invariant قابل حذف مستقیم نیست',403);
      $json=(string)$old['config_value'];
      Db::run("DELETE FROM mobile_config WHERE config_key=?",[$key]);
      Db::run("INSERT INTO mobile_config_audit(config_key,old_value,new_value,classification,actor_id,change_reason,action)
        VALUES(?,?,?, ?,?,?, 'delete')",[$key,$json,'null',$old['classification'],$actor,$reason]);
      Db::run("UPDATE mobile_config_admin_limits SET changes_count=changes_count+1,publishes_count=publishes_count+1
        WHERE actor_id=? AND limit_day=CURRENT_DATE",[$actor]);
      $db->commit();
      return ['ok'=>true,'key'=>$key,'deleted'=>true];
    }catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}
  }
}
