<?php
require __DIR__.'/../lib/DeliveryQueue.php';
class Db {
 static $claimed=true;
 static function exec($q,$p=[]){
   if(!str_contains($q,"status IN ('pending','failed')")||!str_contains($q,'next_attempt_at<=NOW()'))throw new LogicException('Unsafe claim');
   self::run($q,$p);return self::$claimed?1:0;
 }
 static $writes=[],$fail=false,$rows=null;
 static function run($q,$p=[]){self::$writes[]=[$q,$p];return true;}
 static function all($q,$p=[]){if(self::$fail)throw new RuntimeException('fixture');if(!str_contains($q,'attempts < max_attempts'))throw new LogicException('Retry cap missing');return self::$rows??[['id'=>1,'channel'=>'bale','to_value'=>'fixture','title'=>'test','body'=>'body','payload'=>'{}','target_type'=>'test','target_id'=>1,'attempts'=>2]];}
}
class BaleBot {static function sendToMobile(...$args){DeliveryQueue::enqueue('bale','fixture','','body');return ['ok'=>false,'error'=>'fixture'];}}
function verifyQueue($name,$ok){if(!$ok)throw new LogicException($name);echo "PASS $name\n";}
$r=DeliveryQueue::process(50);verifyQueue('failed retry stays on original row',$r['failed']===1&&!array_filter(Db::$writes,fn($w)=>str_starts_with($w[0],'INSERT INTO delivery_queue')));
verifyQueue('original row keeps retry schedule',(bool)array_filter(Db::$writes,fn($w)=>str_contains($w[0],"status='failed'")&&end($w[1])===1));
verifyQueue('new messages still enqueue after processing',DeliveryQueue::enqueue('bale','fixture','','new')===true);
Db::$fail=true;try{DeliveryQueue::process();}catch(RuntimeException $e){}Db::$fail=false;verifyQueue('processing guard released on exception',DeliveryQueue::enqueue('bale','fixture','','after failure')===true);


// Confirmed provider credit rejection is not a transient delivery failure.
class Sms {
 static $calls=0;
 static function send(...$args){self::$calls++;return ['ok'=>false,'credit_rejected'=>true,'provider_code'=>14,'error'=>'credit fixture'];}
}
Db::$rows=[
 ['id'=>10,'channel'=>'sms','to_value'=>'fixture1','title'=>'','body'=>'body','payload'=>'{}','target_type'=>'test','target_id'=>1,'attempts'=>0],
 ['id'=>11,'channel'=>'sms','to_value'=>'fixture2','title'=>'','body'=>'body','payload'=>'{}','target_type'=>'test','target_id'=>2,'attempts'=>0],
 ['id'=>12,'channel'=>'bale','to_value'=>'fixture3','title'=>'test','body'=>'body','payload'=>'{}','target_type'=>'test','target_id'=>3,'attempts'=>0],
];
Db::$claimed=false;$lost=DeliveryQueue::process();
verifyQueue('worker losing the claim cannot send or count stale jobs',Sms::$calls===0&&$lost['processed']===0);
Db::$claimed=true;
Db::$writes=[];$r=DeliveryQueue::process();
verifyQueue('provider credit refusal is terminal and stops subsequent SMS in this invocation',
    $r['credit_rejected']&&Sms::$calls===1&&$r['processed']===2&&$r['failed']===2
    &&(bool)array_filter(Db::$writes,fn($w)=>($w[1][0]??null)==='cancelled'&&end($w[1])===10)
    &&!array_filter(Db::$writes,fn($w)=>str_contains($w[0],'next_attempt_at=DATE_ADD')&&end($w[1])===10));
verifyQueue('other delivery channels still process and next SMS is not claimed',
    (bool)array_filter(Db::$writes,fn($w)=>str_contains($w[0],"status='failed'")&&end($w[1])===12)
    &&!array_filter(Db::$writes,fn($w)=>str_contains($w[0],"status='processing'")&&end($w[1])===11));

class SmsCreditAlert {
 static $calls=0;
 static function process(){self::$calls++;return ['status'=>'fixture'];}
}
$before=SmsCreditAlert::$calls;Db::$rows=[];$r=DeliveryQueue::process();
verifyQueue('existing queue worker monitors credit even when no messages are queued',
    SmsCreditAlert::$calls===$before+1&&$r['sms_credit_alert']['status']==='fixture'&&$r['processed']===0);
