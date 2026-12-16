<?php
declare(strict_types=1);
$source=file_get_contents(__DIR__.'/../lib/routes.php');
if($source===false)throw new RuntimeException('Route source unavailable');
$start=strpos($source,'function _khatyar_hotpath_schema_ready(');
$end=strpos($source,'function _v182_health_tables()',$start===false?0:$start);
if($start===false||$end===false)throw new RuntimeException('Shared-host schema guard missing');
class Db {
  public static array $calls=[];
  public static bool $exists=true;
  public static function one(string $sql,array $params=[]): array {
    self::$calls[]=[$sql,$params];
    if(!str_contains($sql,'information_schema.tables'))throw new RuntimeException('Schema guard performed unexpected SQL');
    return ['n'=>self::$exists?count($params):0];
  }
}
eval(substr($source,$start,$end-$start));
$ready=_khatyar_hotpath_schema_ready(['mobile_device_health','mobile_device_health_latest']);
if(!$ready||count(Db::$calls)!==1||Db::$calls[0][1]!==['mobile_device_health','mobile_device_health_latest'])
  throw new RuntimeException('Installed health tables require single safe metadata read');
Db::$exists=false;
if(_khatyar_hotpath_schema_ready(['temp_line_drivers','temp_line_driver_history']))
  throw new RuntimeException('Missing tables must not be reported ready');
foreach([
  "_kh_operational_schema_require('health');",
  "_kh_operational_schema_require('temp_drivers');",
  "_kh_operational_schema_require('legacy_visit');",
] as $guard)if(!str_contains($source,$guard))throw new RuntimeException('High-traffic schema guard missing: '.$guard);
foreach(['_v182_health_tables'=>'health','_v183_visit_tables'=>'legacy_visit','_ensure_temp_line_drivers'=>'temp_drivers','_ensure_role_work_rules'=>'work_rules'] as $fn=>$group){
  $start=strpos($source,'function '.$fn.'()');
  $end=strpos($source,"\n}",$start);
  $body=substr($source,$start,$end-$start);
  if(preg_match('/CREATE TABLE|ALTER TABLE|_khatyar_hotpath_schema_ready/i',$body))throw new RuntimeException('Runtime DDL in '.$fn);
  if(!str_contains($body,"_kh_operational_schema_require('$group')"))throw new RuntimeException('Missing verified schema contract');
}
echo "PASS high-traffic schema bootstrap: health, legacy visit, temporary driver and work rule DDL removed\n";
