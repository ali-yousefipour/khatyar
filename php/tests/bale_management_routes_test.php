<?php
const ADMIN=99;
class Http {static function error($message,$status){throw new InvalidArgumentException($message,$status);}}
class BaleManagement {
  static function state(){return ['ok'=>true];}
  static function saveDraft($config,$actor,$revision){return compact('config','actor','revision');}
  static function publish($actor,$revision){return compact('actor','revision');}
  static function rollback($target,$actor,$revision){return compact('target','actor','revision');}
  static function preview($config,$event,$data){return compact('config','event','data');}
}
function route($method,$path,$callback,$public,$role){
  if($public||$role!==ADMIN)throw new LogicException('Management route must remain admin-only');
  $GLOBALS['routes'][$method.' '.$path]=$callback;
}
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function _bale_management_call(');
$end=strpos($source,"route('GET', '/api/admin/bale/menu-items'",$start);
$slice=substr($source,$start,$end-$start);
$slice=str_replace("require_once __DIR__.'/BaleManagement.php';",'',$slice);
eval($slice);
$draft=$GLOBALS['routes']['PUT /api/admin/bale/management/draft'];
$saved=$draft([],['config'=>['menus'=>[]],'base_revision'=>0,'draft_revision'=>0],['id'=>7]);
if($saved['actor']!==7||$saved['revision']!==0)throw new LogicException('Actor/revision lost');
foreach([[],['config'=>[],'base_revision'=>'0'],['config'=>'invalid','base_revision'=>0]] as $bad){
  try{$draft([],$bad,['id'=>7]);throw new LogicException('Malformed draft accepted');}
  catch(InvalidArgumentException $expected){if($expected->getCode()!==422)throw $expected;}
}
foreach(['app/bale-webhook.php','public/bale-webhook.php'] as $wrapper){
  $text=file_get_contents(__DIR__.'/../'.$wrapper);
  if(str_contains($text,'curl_')||!str_contains($text,'api/bale-webhook.php'))throw new LogicException('Parallel webhook restored');
}
$webhook=file_get_contents(__DIR__.'/../app/api/bale-webhook.php');
if(!str_contains($webhook,'BaleBot::processUpdate($msg)')||!str_contains($webhook,"\$secret==='' || !hash_equals"))throw new LogicException('Webhook authentication/delegation missing');
echo "PASS admin scope, actor binding, input contracts, canonical webhook and fail-closed authentication\n";

$settingsStart=strpos($source,"route('GET', '/api/admin/settings'");
$settingsEnd=strpos($source,"route('PUT', '/api/admin/settings'",$settingsStart);
if(!str_contains(substr($source,$settingsStart,$settingsEnd-$settingsStart),"bale_management_state"))throw new LogicException("Internal state must not leak into generic settings saves");
