<?php
require_once __DIR__.'/BalePresentation.php';
/** Secret-free configuration. Routes must enforce ADMIN; writes serialize on one settings row. */
final class BaleManagement {
  public static function catalog(): array {
    $keys=['attendance','presence_check','leave','request','warnings','birthday','messages','bale_welcome','bale_help','bale_menu','bale_profile','bale_bind','report','report_forward','report_reply','report_cc','report_rejected','inbox_report','bills','driver','user','bale_form_submission','shift','late','absence','early_exit','checklist'];
    return ['actions'=>array_map(static fn($k)=>['key'=>$k,'title'=>$k],['message','form','profile','forms','help','submenu','disconnect']), 'variables'=>BalePresentation::variables(), 'templates'=>array_map(static fn($k)=>['key'=>$k,'title'=>$k,'variables'=>BalePresentation::variables(),'default_template'=>'{text}'],$keys)];
  }
  public static function validate(array $c): array {
    foreach($c as $k=>$v)if(!in_array($k,['menus','commands','templates','settings','messages'],true))throw new InvalidArgumentException('بخش غیرمجاز تنظیمات ربات.');
    foreach(['menus','commands','templates','settings','messages'] as $k){if(isset($c[$k])&&!is_array($c[$k]))throw new InvalidArgumentException('ساختار تنظیمات معتبر نیست.');$c[$k]=$c[$k]??[];}
    if(count($c['menus'])>100||count($c['commands'])>100)throw new InvalidArgumentException('تعداد گزینه‌ها بیش از حد مجاز است.');
    $ids=[];$parents=[];
    foreach($c['menus'] as $m){
      if(!is_array($m))throw new InvalidArgumentException('منوی نامعتبر.');
      $id=(string)($m['id']??'');$parent=(string)($m['parent_id']??'');
      if(!preg_match('/^[a-zA-Z0-9_-]{1,48}$/D',$id)||isset($ids[$id])||trim((string)($m['title']??''))===''||mb_strlen((string)$m['title'])>100)throw new InvalidArgumentException('عنوان یا شناسه منو معتبر نیست.');
      if(!in_array($m['action_type']??'', ['message','form','profile','forms','help','submenu','disconnect'],true)||!in_array($m['keyboard']??'reply',['reply','inline'],true))throw new InvalidArgumentException('عملکرد یا نوع دکمه معتبر نیست.');
      if(($m['action_type']??'')==='form'&&(int)($m['form_id']??0)<1)throw new InvalidArgumentException('فرم انتخاب نشده است.');
      self::roles($m['roles']??[]);if(isset($m['enabled'])&&!is_bool($m['enabled']))throw new InvalidArgumentException('وضعیت منو معتبر نیست.');
      if(mb_strlen((string)($m['action_payload']??''))>3000)throw new InvalidArgumentException('متن منو طولانی است.');
      $ids[$id]=true;$parents[$id]=$parent;
    }
    foreach($parents as $id=>$p){$seen=[$id=>true];$depth=0;while($p!==''){if(!isset($ids[$p])||isset($seen[$p])||++$depth>8)throw new InvalidArgumentException('ساختار زیرمنو چرخه یا والد نامعتبر دارد.');$seen[$p]=true;$p=$parents[$p];}}
    $commands=[];foreach($c['commands'] as $command){if(!is_array($command))throw new InvalidArgumentException('دستور نامعتبر.');$key=(string)($command['command']??'');if(!preg_match('~^/[a-z][a-z0-9_]{0,30}$~D',$key)||isset($commands[$key])||in_array($key,['/start','/stop','/cancel','/menu','/help'],true))throw new InvalidArgumentException('دستور تکراری، رزروشده یا نامعتبر.');$commands[$key]=true;self::roles($command['roles']??[]);if(!is_string($command['response']??null)||mb_strlen($command['response'])>3000)throw new InvalidArgumentException('پاسخ دستور معتبر نیست.');if(isset($command['enabled'])&&!is_bool($command['enabled']))throw new InvalidArgumentException('وضعیت دستور معتبر نیست.');}
    foreach($c['messages'] as $k=>$v)if(!in_array($k,['welcome','help','unknown','menu'],true)||!is_string($v)||mb_strlen($v)>3000)throw new InvalidArgumentException('پیام سیستمی معتبر نیست.');
    foreach($c['settings'] as $k=>$v)if($k!=='columns'||!in_array($v,[1,2,3],true))throw new InvalidArgumentException('تنظیم نمایش معتبر نیست.');
    BalePresentation::validate(['bale_notification_rules'=>$c['templates']]);
    return $c;
  }
  private static function roles($roles): void {if(!is_array($roles)||count($roles)>100)throw new InvalidArgumentException('نقش‌ها معتبر نیستند.');foreach($roles as $role)if(!is_int($role)||$role<1)throw new InvalidArgumentException('شناسه نقش معتبر نیست.');}
  private static function read(bool $lock=false): array {$r=Db::one('SELECT value FROM app_settings WHERE `key`=?'.($lock?' FOR UPDATE':''),['bale_management_state']);$s=$r?json_decode($r['value'],true):[];return is_array($s)?$s:[];}
  private static function write(string $key,array $value): void {Db::run('INSERT INTO app_settings(`key`,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)',[$key,json_encode($value,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);}
  private static function transaction(callable $fn): array {$pdo=Db::pdo();$pdo->beginTransaction();try{Db::run('INSERT IGNORE INTO app_settings(`key`,value) VALUES(?,?)',['bale_management_state','{}']);$s=$fn(self::read(true));self::write('bale_management_state',$s);$pdo->commit();if(class_exists('BaleBot')&&method_exists('BaleBot','resetManagementCache'))BaleBot::resetManagementCache();return self::view($s);}catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}}
  private static function view(array $s): array {return $s+['draft'=>null,'published'=>['revision'=>0,'config'=>[]],'history'=>[],'draft_revision'=>0,'catalog'=>self::catalog()];}
  private static function legacy(): array {
    $settings=[];foreach(['bale_welcome_text','bale_menu_columns','bale_notification_rules','bale_builtin_menu'] as $key){$r=Db::one('SELECT value FROM app_settings WHERE `key`=?',[$key]);if($r)$settings[$key]=json_decode($r['value'],true);}
    $menus=[];foreach(Db::all("SELECT * FROM bale_menu_items WHERE platform='bale' ORDER BY sort_order,id") as $m)$menus[]=['id'=>'legacy_'.$m['id'],'title'=>$m['title'],'parent_id'=>null,'action_type'=>$m['action_type'],'action_payload'=>$m['action_payload'],'form_id'=>$m['form_id'],'sort_order'=>(int)$m['sort_order'],'enabled'=>(bool)$m['is_active'],'roles'=>[],'keyboard'=>'reply'];
    foreach(['register'=>['ثبت‌نام','forms'],'profile'=>['اطلاعات من','profile'],'help'=>['راهنما','help'],'disconnect'=>['قطع اتصال','disconnect']] as $key=>$action)if(($settings['bale_builtin_menu'][$key]??true)!==false)$menus[]=['id'=>'builtin_'.$key,'title'=>$action[0],'parent_id'=>null,'action_type'=>$action[1],'roles'=>[],'keyboard'=>'reply','enabled'=>true,'sort_order'=>-10];
    return ['menus'=>$menus,'commands'=>[],'templates'=>(array)($settings['bale_notification_rules']??[]),'messages'=>isset($settings['bale_welcome_text'])?['welcome'=>(string)$settings['bale_welcome_text']]:[],'settings'=>['columns'=>(int)($settings['bale_menu_columns']??2)]];
  }
  public static function state(): array {$s=self::read();if(!$s)$s=['draft'=>['config'=>self::legacy(),'base_revision'=>0],'published'=>['revision'=>0,'config'=>[]]];return self::view($s);}
  private static function revision(array $s,int $expected): void {if((int)($s['published']['revision']??0)!==$expected)throw new RuntimeException('تنظیمات تغییر کرده است؛ صفحه را تازه‌سازی کنید.');}
  public static function saveDraft(array $config,int $actor,int $expected,?int $expectedDraft=null): array {$config=self::validate($config);return self::transaction(static function($s)use($config,$actor,$expected,$expectedDraft){self::revision($s,$expected);if($expectedDraft!==null&&(int)($s['draft_revision']??0)!==$expectedDraft)throw new RuntimeException('پیش‌نویس تغییر کرده است.');$s['draft_revision']=(int)($s['draft_revision']??0)+1;$s['draft']=['config'=>$config,'base_revision'=>$expected,'created_by'=>$actor,'created_at'=>gmdate('c')];return $s;});}
  private static function apply(array $s,array $config,int $actor): array {$old=$s['published']??null;if($old)$s['history'][]=$old;$s['history']=array_slice($s['history']??[],-30);$s['published']=['revision'=>(int)($old['revision']??0)+1,'config'=>self::validate($config),'created_by'=>$actor,'created_at'=>gmdate('c')];$s['draft']=null;self::write('bale_management_published',$s['published']['config']);return $s;}
  public static function publish(int $actor,int $expected,?int $expectedDraft=null): array {return self::transaction(static function($s)use($actor,$expected,$expectedDraft){self::revision($s,$expected);if($expectedDraft!==null&&(int)($s['draft_revision']??0)!==$expectedDraft)throw new RuntimeException('پیش‌نویس تغییر کرده است.');if(!isset($s['draft']['config']))throw new InvalidArgumentException('پیش‌نویس موجود نیست.');return self::apply($s,$s['draft']['config'],$actor);});}
  public static function rollback(int $target,int $actor,int $expected): array {return self::transaction(static function($s)use($target,$actor,$expected){self::revision($s,$expected);foreach($s['history']??[] as $h)if((int)$h['revision']===$target)return self::apply($s,$h['config'],$actor);throw new InvalidArgumentException('نسخه موجود نیست.');});}
  public static function preview(array $config,string $event,array $data=[]): array {$config=self::validate($config);return ['text'=>BalePresentation::render((string)($data['text']??'پیام نمونه خطیار'),['type'=>$event]+$data,$config['templates'])];}
}
