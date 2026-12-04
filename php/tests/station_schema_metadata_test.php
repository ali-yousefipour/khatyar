<?php
class Db{static $reads=0,$writes=[];static function all($sql,$args){self::$reads++;return [['COLUMN_NAME'=>'existing']];}static function run($sql){self::$writes[]=$sql;}}
$source=file_get_contents(__DIR__.'/../app/station-wizard-api.php');$start=strpos($source,'function sw_col(');$end=strpos($source,'function sw_schema(',$start);eval(substr($source,$start,$end-$start));
sw_col('line_station_locations','existing','TEXT NULL');sw_col('line_station_locations','added','TEXT NULL');sw_col('line_station_locations','added','TEXT NULL');
if(Db::$reads!==1||count(Db::$writes)!==1)throw new RuntimeException('metadata or migration repeated');
sw_col('lines','existing','TEXT NULL');if(Db::$reads!==2||count(Db::$writes)!==1)throw new RuntimeException('table metadata crossed scopes');
echo "PASS station schema: metadata read once per table; missing column added once\n";
