<?php
/** Executes the production managed menu and command policy without network access. */
class Db {
  public static array $config=[],$updates=[];
  public static bool $failUpdates=false;
  public static array $logs=[],$bodies=[];
  public static function run($sql,$args=[]){
    if(str_contains($sql,'INSERT IGNORE INTO bale_webhook_updates')){
      if(self::$failUpdates)throw new RuntimeException('table unavailable');
      $count=isset(self::$updates[$args[0]])?0:1;self::$updates[$args[0]]=true;
      return new class($count){public function __construct(private int $n){}public function rowCount(){return $this->n;}};
    }
    if(str_contains($sql,'INSERT INTO bale_message_log')){
      self::$logs[]=substr_count($sql,'?')===count($args);self::$bodies[]=$args[3];
    }
    return new class{public function rowCount(){return 1;}};
  }
  public static function one($sql,$args=[]){
    if(str_contains($sql,'app_settings'))return $args[0]==='bale_management_published'?['value'=>json_encode(self::$config)]:null;
    if(str_contains($sql,'bale_subscribers'))return (string)$args[0]==='11'?['user_id'=>10]:null;
    if(str_contains($sql,'FROM users'))return ['role_id'=>7];
    return null;
  }
}
require __DIR__.'/../lib/Bale.php';
function check($ok,$label){if(!$ok)throw new RuntimeException($label);echo "PASS $label\n";}
$public=['id'=>'home','title'=>'عمومی','action_type'=>'message','enabled'=>true,'sort_order'=>2];
$restricted=['id'=>'staff','title'=>'کارکنان','action_type'=>'submenu','enabled'=>true,'sort_order'=>1,'roles'=>[7]];
$child=['id'=>'child','title'=>'جزئیات','parent_id'=>'staff','action_type'=>'profile','enabled'=>true,'keyboard'=>'inline'];
Db::$config=['menus'=>[$public,$restricted,$child],'settings'=>['columns'=>1],'messages'=>['welcome'=>'خوش آمدید','help'=>'راهنمای جدید','unknown'=>'نامعتبر']];
check(BaleBot::mainKeyboard()['keyboard']===[[['text'=>'عمومی']]],'anonymous keyboard hides restricted role and child');
check(BaleBot::mainKeyboard('11')['keyboard']===[[['text'=>'کارکنان']],[['text'=>'عمومی']]],'linked active user role controls ordering');
$m=new ReflectionMethod(BaleBot::class,'managedKeyboard');$m->setAccessible(true);
check($m->invoke(null,'11','staff')['inline_keyboard'][0][0]['callback_data']==='km:child','submenu emits local allowlisted callback id');
check(BaleBot::config()['welcome']==='خوش آمدید','published welcome affects actual runtime config');
Db::$config['messages']['welcome']='متن تازه';BaleBot::resetManagementCache();check(BaleBot::config()['welcome']==='متن تازه','published setting changes are read without stale cache');
$method=new ReflectionMethod(BaleBot::class,'helpText');$method->setAccessible(true);check($method->invoke(null)==='راهنمای جدید','help command reads published text');
check(BaleBot::processUpdate(['callback_query'=>['data'=>'km:staff','message'=>['chat'=>['id'=>11,'type'=>'group']],'from'=>['id'=>11]]])['ignored'],'group callback cannot access private actions');
check(BaleBot::processUpdate(['callback_query'=>['data'=>'km:staff','message'=>['chat'=>['id'=>11,'type'=>'private']],'from'=>['id'=>12]]])['ignored'],'callback actor must own private chat');
check(BaleBot::processUpdate(['callback_query'=>['data'=>'https://evil','message'=>['chat'=>['id'=>11,'type'=>'private']],'from'=>['id'=>11]]])['ignored'],'untrusted callbacks never execute dynamic URLs or methods');
Db::$config['menus'][0]['enabled']=false;BaleBot::resetManagementCache();check(BaleBot::mainKeyboard()['keyboard']===[[['text'=>'راهنما']]],'disabled menus disappear with safe help fallback');

$event=['update_id'=>101,'callback_query'=>['data'=>'not-a-menu','message'=>['chat'=>['id'=>11]],'from'=>['id'=>11]]];
check(BaleBot::processUpdate($event)['ignored'],'new event claimed before processing');
check(BaleBot::processUpdate($event)['duplicate'],'duplicate update is never processed twice');
Db::$failUpdates=true;
try{BaleBot::processUpdate(['update_id'=>102]);throw new RuntimeException('missing table accepted');}catch(RuntimeException $e){check($e->getMessage()==='table unavailable','unavailable dedup store fails closed before dispatch');}
BaleBot::sendMessage('11','تست محلی',['target_type'=>'test']);
check(Db::$logs===[true],'send log placeholder count matches parameters without network');
check(BaleBot::processUpdate(['message'=>['chat'=>['id'=>-99,'type'=>'group'],'from'=>['id'=>11],'text'=>'اطلاعات من']])['ignored'],'group messages cannot reveal linked personal account');

Db::$config['commands']=[['command'=>'/custom','response'=>'پاسخ اختصاصی','enabled'=>true,'roles'=>[7]]];
BaleBot::resetManagementCache();
$response=BaleBot::processUpdate(['message'=>['chat'=>['id'=>11,'type'=>'private'],'from'=>['id'=>11],'text'=>'/custom']]);
check($response['action']==='managed_command'&&end(Db::$bodies)==='پاسخ اختصاصی','published command changes actual dispatch output');
Db::$config['commands'][0]['response']='پاسخ دوم';
$response=BaleBot::processUpdate(['message'=>['chat'=>['id'=>11,'type'=>'private'],'from'=>['id'=>11],'text'=>'/custom']]);
check(end(Db::$bodies)==='پاسخ دوم','next webhook request sees newly published response');
Db::$config['menus'][0]['enabled']=true;
Db::$config['menus'][0]['action_payload']='خروجی دکمه';
$response=BaleBot::processUpdate(['callback_query'=>['data'=>'km:home','message'=>['chat'=>['id'=>11,'type'=>'private']],'from'=>['id'=>11]]]);
check($response['action']==='managed_callback'&&end(Db::$bodies)==='خروجی دکمه','inline callback executes real configured menu action');
