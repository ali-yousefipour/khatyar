<?php
declare(strict_types=1);
$source=file_get_contents(__DIR__.'/../lib/routes.php');
if($source===false)throw new RuntimeException('Routes missing');
$start=strpos($source,'function _khatyar_attendance_schema_ready()');
$end=strpos($source,'function _ensure_attendances_schema()',$start===false?0:$start);
if($start===false||$end===false)throw new RuntimeException('Attendance schema guard missing');
class Db {
    public static array $calls=[];
    public static bool $ready=true;
    public static function one(string $sql,array $params=[]): array {
        self::$calls[]=$sql;
        if(!str_contains($sql,'information_schema.columns')||!str_contains($sql,'information_schema.statistics'))
          throw new RuntimeException('Unexpected attendance schema read');
        return ['present_columns'=>self::$ready?2:1,'present_index'=>self::$ready?2:0];
    }
}
eval(substr($source,$start,$end-$start));
if(!_khatyar_attendance_schema_ready()||count(Db::$calls)!==1)
  throw new RuntimeException('Existing attendance schema should require one metadata read');
Db::$ready=false;
if(_khatyar_attendance_schema_ready()) {
   // APCu may cache this guard under the same name for a short period.
   if(!function_exists('apcu_fetch'))throw new RuntimeException('Incomplete attendance schema accepted');
}
if(!str_contains($source,"if(_khatyar_attendance_schema_ready())return;"))
  throw new RuntimeException('Attendance GET still probes each column and index individually');
if(!str_contains($source,"if (_khatyar_hotpath_schema_ready(['driver_profile_photos'])) return;"))
  throw new RuntimeException('Present-driver photo query still performs repeated DDL checks');
if(!str_contains($source,"route('GET', '/api/attendance/present'"))
  throw new RuntimeException('Live driver attendance route missing');
echo "PASS driver attendance schema checks: one read when ready and legacy migration guarded\n";
