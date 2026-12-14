<?php
// Exercise real response-building code without starting the production router.
require_once __DIR__.'/../lib/Http.php';
$src=file_get_contents(__DIR__.'/../app/index.php');
$a=strpos($src,'function kh_mobile_bootstrap(');
$b=strpos($src,'if(count($mobileBootstrapHandlers)', $a);
if($a===false||$b===false)throw new RuntimeException('Missing bootstrap builder');
eval(substr($src,$a,$b-$a));
$_GET=[];
$handlers=[
 'app_config'=>static fn()=>['location_interval_sec'=>600],
 'app_items'=>static fn()=>['items'=>['Dashboard','CheckIn']],
 'school_access'=>static fn()=>['allowed'=>false],
 'lines'=>static fn()=>[['id'=>3,'code'=>'001','origin'=>'A','destination'=>'B','status'=>'active']],
 'shift_schedule'=>static fn()=>['days'=>[]],
 'checkin_config'=>static fn()=>['lines'=>[],'open'=>null],
 'profile'=>static fn()=>['id'=>7],
];
$full=kh_mobile_bootstrap($handlers,['id'=>7]);
$handlers['profile']=static function(){throw new RuntimeException('fixture unavailable');};
$partial=kh_mobile_bootstrap($handlers,['id'=>7],true);
$errors=[];
foreach([400,401,403,409,422,429,500,503] as $status){
  $errors[]=Http::normalizeError(['error'=>'fixture'],$status,'POST','fixture-request');
}
echo json_encode(['bootstrap_full'=>$full,'bootstrap_partial'=>$partial,'errors'=>$errors],JSON_THROW_ON_ERROR);
