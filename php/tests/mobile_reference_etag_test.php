<?php
require_once __DIR__.'/../lib/Http.php';
function check($value,$msg){if(!$value)throw new RuntimeException($msg);}
$user=['id'=>1,'role_id'=>2];
$p='/api/my/app-config';$c=['config_revision'=>1,'image_quality'=>40];
$tag=Http::referenceEtag($p,$user,$c);
check(is_string($tag)&&strlen($tag)===66,'valid tag');
check($tag===Http::referenceEtag($p,$user,['image_quality'=>40,'config_revision'=>2]),'observation time must not change tag');
check($tag!==Http::referenceEtag($p,$user,['image_quality'=>50,'config_revision'=>2]),'changed config invalidates tag');
check($tag!==Http::referenceEtag($p,['id'=>2,'role_id'=>2],$c),'user scoped');
check($tag!==Http::referenceEtag($p,['id'=>1,'role_id'=>3],$c),'role scoped');
check(Http::referenceEtag('/api/my/checkin',$user,[])===null,'attendance stays live');
check(Http::referenceEtag('/api/my/payroll',$user,[])===null,'payroll stays live');
check(Http::referenceEtag('/api/my/lines',[],[])===null,'authentication required');
check(Http::referenceEtag('/api/my/lines',$user,['error'=>'denied'])===null,'errors never cached');
check(Http::referenceEtag('/api/inventory/item-types',$user,['items'=>[]])!==null,'inventory object cache');
check(Http::referenceEtag('/api/my/lines',$user,[['id'=>1]])!==Http::referenceEtag('/api/my/lines',$user,[['id'=>2]]),'changed lines invalidate tag');
echo "PASS reference ETag scope and change contract\n";
