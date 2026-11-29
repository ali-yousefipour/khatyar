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
  throw new RuntimeException('Missing tables must still reach additive installer');
foreach([
  "if(_khatyar_hotpath_schema_ready(['mobile_device_health','mobile_device_health_latest']))return;",
  "if (_khatyar_hotpath_schema_ready(['temp_line_drivers','temp_line_driver_history'])) return;",
  "if(_khatyar_hotpath_schema_ready(['inspector_modes','line_visit_reports','subordinate_daily_reviews']))return;",
] as $guard)if(!str_contains($source,$guard))throw new RuntimeException('High-traffic schema guard missing: '.$guard);
echo "PASS high-traffic schema bootstrap: one metadata query, no DDL when ready, additive path preserved\n";
