<?php
// Regression: vehicle and driver imports use one upsert per entity and cache repeated line lookups per request.
final class FakeFleetImportConnection {
  public int $commits=0;
  private bool $active=false;
  public function beginTransaction(): bool { $this->active=true; return true; }
  public function inTransaction(): bool { return $this->active; }
  public function commit(): bool { if (!$this->active) throw new RuntimeException('No transaction'); $this->commits++; $this->active=false; return true; }
  public function rollBack(): bool { $this->active=false; return true; }
}
class Db {
  public static FakeFleetImportConnection $connection;
  public static array $queries=[];
  public static int $lineLookups=0;
  public static function pdo(): FakeFleetImportConnection { return self::$connection; }
  public static function one($sql,$params=[]): ?array {
    if (str_contains($sql,'SELECT id FROM `lines` WHERE code=?')) { self::$lineLookups++; return ['id'=>7]; }
    return null;
  }
  public static function all($sql,$params=[]): array { throw new RuntimeException('Unexpected query: '.$sql); }
  public static function run($sql,$params=[]): void { self::$queries[]=['sql'=>$sql,'params'=>$params]; }
}
Db::$connection=new FakeFleetImportConnection();
require_once __DIR__.'/../lib/Xlsx.php';

$vehicles=[
  ['ردیف','شماره پلاک','شماره وین','نوع خودرو','کد بهره‌برداری','نام و خانوادگی بهره‌بردار','کد ملی بهره‌بردار'],
  ['1','12ب345ایران11','VIN-1','سمند','OP-1','مریم نمونه','1234567890'],
  ['2','13ج456ایران11','VIN-2','پراید','OP-2','رضا نمونه','1234567891'],
];
$result=Importer::runRows('vehicles',$vehicles,0);
if ($result['imported']!==2 || $result['skipped']!==0 || count(Db::$queries)!==6)
  throw new RuntimeException('Vehicle import must use one vehicle, one driver and one relation write per row: '.json_encode(['result'=>$result,'queries'=>count(Db::$queries)],JSON_UNESCAPED_UNICODE));
foreach (Db::$queries as $query) if (!str_contains($query['sql'],'ON DUPLICATE KEY UPDATE'))
  throw new RuntimeException('Vehicle or driver write lost its upsert contract');

Db::$queries=[]; Db::$lineLookups=0;
$oplic=[
  ['کد ملی','پلاک خودرو','کد خط','نوع راننده','وضعیت','نوع پلاک'],
  ['1234567890','12ب345ایران11','LINE-1','اصلی','فعال','تاکسی'],
  ['1234567891','13ج456ایران11','LINE-1','کمکی','فعال','تاکسی'],
];
$result=Importer::runRows('oplic',$oplic,0);
if ($result['imported']!==2 || $result['skipped']!==0 || count(Db::$queries)!==6 || Db::$lineLookups!==1)
  throw new RuntimeException('Operation-license import must cache a repeated line lookup: '.json_encode(['result'=>$result,'queries'=>count(Db::$queries),'line_lookups'=>Db::$lineLookups],JSON_UNESCAPED_UNICODE));

Db::$queries=[];
$taxilic=[
  ['کد ملی','نام','نام خانوادگی','وضعیت'],
  ['1234567890','مریم','نمونه','فعال'],
  ['1234567891','رضا','نمونه','فعال'],
];
$result=Importer::runRows('taxilic',$taxilic,0);
if ($result['imported']!==2 || $result['skipped']!==0 || count(Db::$queries)!==2)
  throw new RuntimeException('Taxi-license import must use one driver upsert per row: '.json_encode(['result'=>$result,'queries'=>count(Db::$queries)],JSON_UNESCAPED_UNICODE));

$routes=file_get_contents(__DIR__.'/../lib/routes.php');
if (!str_contains($routes,"(\$p['kind'] === 'bills') ? 76 : 401")) throw new RuntimeException('Chunk endpoint must bound the 400-row fleet batches');
$panel=file_get_contents(__DIR__.'/../tools/panel_source.jsx');
if (!str_contains($panel,'const chunkSize=kind==="bills"?75:400;')) throw new RuntimeException('Fleet-import client chunks must use 400 rows');
echo "PASS fleet-import: 400-row chunks; one SQL upsert per driver/vehicle and one lookup for repeated route lines\n";
