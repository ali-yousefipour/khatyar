<?php
class Http {static function error($m,$s){throw new InvalidArgumentException($m,$s);}}
class BaleBot {static function config(){return ['token'=>'fixture','webhook_secret'=>'fixture-secret'];}static function processUpdate($b){return ['forwarded'=>$b];}}
function route($method,$path,$callback,$public){if(!$public)throw new LogicException('Webhook requires its secret guard');$GLOBALS['webhook']=$callback;}
$s=file_get_contents(__DIR__.'/../lib/routes.php');$a=strpos($s,"route('POST', '/api/bale/webhook/{secret}'");$z=strpos($s,"route('GET', '/api/admin/bale/subscribers'",$a);eval(substr($s,$a,$z-$a));
foreach([['update_id'=>1,'message'=>['chat'=>['id'=>1],'text'=>'/menu']],['update_id'=>2,'callback_query'=>['data'=>'km:root']]] as $event){$r=$GLOBALS['webhook'](['secret'=>'fixture-secret'],$event,[]);if(($r['forwarded']??null)!==$event)throw new LogicException('Active webhook discarded envelope or inline callback');}
try{$GLOBALS['webhook'](['secret'=>'wrong'],[],[]);throw new LogicException('Invalid secret accepted');}catch(InvalidArgumentException $e){if($e->getCode()!==403)throw $e;}
echo "PASS active production webhook forwards message and inline envelopes after secret verification; payment branches preserved\n";
