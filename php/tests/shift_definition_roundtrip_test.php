<?php
declare(strict_types=1);

$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function _shift_definition_payload(');
$end=strpos($source,"\nroute('GET', '/api/admin/shifts'",$start);
if($start===false||$end===false)throw new RuntimeException('Shift definition payload helper not found');

require_once __DIR__.'/../lib/ShiftCalc.php';
class Db {
  static $shift=null;
  static $days=[];
  static function one($sql,$args=[]){return self::$shift;}
  static function all($sql,$args=[]){return self::$days;}
}
class Http {
  static function error($message,$status){throw new RuntimeException($message,$status);}
}
eval(substr($source,$start,$end-$start));

function check($label,$expected,$actual){
  if($expected!==$actual)throw new RuntimeException($label.' expected '.var_export($expected,true).' got '.var_export($actual,true));
  echo "PASS $label\n";
}

Db::$shift=['id'=>42,'title'=>'شیفت هفته‌ای','type'=>'simple','weekly'=>'{"0":[{"s":"08:00","e":"16:00","es":"07:30","ls":"08:30","ee":"15:30","le":"16:30"}]}','advanced'=>null];
Db::$days=[['jdate'=>'1405-09-01','segments'=>'[{"s":"09:00","e":"17:00"}]','is_off'=>'0','day_config'=>'{"duty_min":480,"ot_begin":30,"ot_end":45}']];
$payload=_shift_definition_payload(42);
check('weekly JSON decoded to object',true,is_object($payload['weekly'])&&isset($payload['weekly']->{'0'}[0]['s']));
check('weekly segment round trips', '08:00', $payload['weekly']->{'0'}[0]['s']);
check('numeric weekday keys serialize as an object',true,str_starts_with(json_encode($payload['weekly']),'{'));
check('advanced null remains null',null,$payload['advanced']);
check('calendar segments decoded', '09:00', $payload['days'][0]['segments'][0]['s']);
check('calendar day config decoded', 480, $payload['days'][0]['day_config']['duty_min']);
check('off-day normalized to boolean',false,$payload['days'][0]['is_off']);

$putStart=strpos($source,"route('PUT', '/api/admin/shifts/{id}'");
$putEnd=strpos($source,"\nroute('DELETE', '/api/admin/shifts/{id}'",$putStart);
$put=substr($source,$putStart,$putEnd-$putStart);
check('PUT response returns persisted definition',true,str_contains($put,'return _shift_definition_payload((int)$p[\'id\']);'));
check('PUT rejects malformed weekly payload',true,str_contains($put,'array_key_exists($jsonField,$b)&&!is_array($b[$jsonField])'));
check('PUT persists numeric weekday keys as an object',true,str_contains($put,"json_encode((object)\$b['weekly']"));
check('GET list normalizes weekly values as an object',true,str_contains($source,"\$shift['weekly']=(object)ShiftCalc::parseJson"));
