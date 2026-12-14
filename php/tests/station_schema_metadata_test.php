<?php
require_once __DIR__.'/../lib/Http.php';
class Db {
  static $marker=false,$calls=[];
  static function one($sql,$args=[]){self::$calls[]=[$sql,$args];return self::$marker?['value'=>'true']:null;}
  static function run($sql,$args=[]){self::$calls[]=[$sql,$args];}
}
function check($ok,$label){if(!$ok)throw new RuntimeException($label);}
$src=file_get_contents(__DIR__.'/../lib/routes.php');
$a=strpos($src,'function _kh_operational_schema_contract(');
$b=strpos($src,'function _kh_operational_schema_key(',$a);
check($a!==false&&$b!==false,'Deployment contract extraction');
eval(substr($src,$a,$b-$a));
Db::$marker=true;Http::requireStationCaptureSchema();
check(count(Db::$calls)===1&&Db::$calls[0][1]===['operational_schema_station_capture_v1'],'One marker lookup for verified schema');
Db::$marker=false;Db::$calls=[];Http::requireStationCaptureSchema();
$expected=[];
foreach(_kh_operational_schema_contract('station_capture') as $table=>$cols){
  $projection=implode(',',array_map(static fn($c)=>chr(96).$c.chr(96),explode(',',$cols)));
  $expected[]=['SELECT '.$projection.' FROM '.chr(96).$table.chr(96).' LIMIT 0',[]];
}
check(array_slice(Db::$calls,1)===$expected,'Runtime read-only readiness matches deployment contract');
foreach(['station-wizard-api.php','line-station-api-v2.php'] as $path){
  $s=file_get_contents(__DIR__.'/../app/'.$path);
  check(str_contains($s,'Http::requireStationCaptureSchema()'),'Station guard '.$path);
  check(!preg_match('/CREATE TABLE|ALTER TABLE|INSERT IGNORE INTO station_sign_types/i',$s),'No request-time migration '.$path);
}
echo "PASS station schema: one verified marker lookup; read-only rolling verification matches deployment contract\n";
