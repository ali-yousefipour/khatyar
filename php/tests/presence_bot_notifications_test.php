<?php
class Db {
  static $policy=[],$writes=[];
  static function one($sql){return ['value'=>json_encode(self::$policy)];}
  static function all($sql,$args=[]){return [];}
  static function run($sql,$args){self::$writes[]=$args;}
}
class MessengerHub {static $sent=0;static function sendToUserIds(...$args){self::$sent++;}}
require __DIR__.'/../lib/Push.php';
foreach([[],['bot_notifications'=>true],['bot_notifications'=>false]] as $policy){
 Db::$policy=$policy;MessengerHub::$sent=0;Db::$writes=[];
 Push::notify([7],'test','test',['type'=>'presence_check','immediate'=>true]);
 $expected=($policy['bot_notifications']??true)===false?0:1;
 if(MessengerHub::$sent!==$expected||count(Db::$writes)!==1)throw new RuntimeException('Mirror toggle changed notification persistence or routing');
}
Db::$policy=['bot_notifications'=>false];MessengerHub::$sent=0;
Push::send([7],'test','test',['type'=>'attendance']);
if(MessengerHub::$sent!==1)throw new RuntimeException('Other notifications affected');
echo "PASS default/on/off mirror, preserved inbox notification and unrelated attendance routing\n";
