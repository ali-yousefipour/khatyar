<?php
// Regression: bill-import chunks must not hold hundreds of multi-table writes in one transaction.
final class FakeImportConnection {
  public int $commits=0;
  private bool $active=false;
  public function beginTransaction(): bool { $this->active=true; return true; }
  public function inTransaction(): bool { return $this->active; }
  public function commit(): bool { if (!$this->active) throw new RuntimeException('No transaction'); $this->commits++; $this->active=false; return true; }
  public function rollBack(): bool { $this->active=false; return true; }
}
class Db {
  public static FakeImportConnection $connection;
  public static int $writes=0;
  public static int $statusUpdates=0;
  public static int $existingLookups=0;
  public static array $existing=['BILL-0','BILL-1'];
  public static function pdo(): FakeImportConnection { return self::$connection; }
  public static function one($sql,$params=[]): ?array { return null; }
  public static function all($sql,$params=[]): array {
    if (!str_contains($sql,'FROM bills WHERE bill_id IN')) throw new RuntimeException('Unexpected bill batch lookup');
    self::$existingLookups++;
    $rows=[];
    foreach (self::$existing as $id) if (in_array($id,$params,true)) {
      $rows[]=['bill_id'=>$id,'pay_id'=>$id==='BILL-0'?'OLD-PAY-0':'','status'=>'پرداخت نشده','paid_date'=>null];
    }
    return $rows;
  }
  public static function run($sql,$params=[]): void {
    if (str_contains($sql,'INSERT INTO bills(')) self::$writes++;
    elseif (str_contains($sql,'UPDATE bills SET pay_id=?,status=?')) self::$statusUpdates++;
    else throw new RuntimeException('Unexpected SQL from minimal bill fixture');
  }
}
Db::$connection=new FakeImportConnection();
require_once __DIR__.'/../lib/Xlsx.php';
$header=['شناسه قبض','شناسه پرداخت','وضعیت پرداخت','تاریخ پرداخت','مبلغ','کد بابت','عنوان شخص/شرکت'];
$rows=[$header];
for ($i=0;$i<125;$i++) $rows[]=['BILL-'.$i,$i===0?'PAY-0':'',$i===0?'پرداخت شده':'پرداخت نشده','', '5000','20','نمونه'];
$result=Importer::runRows('bills',$rows,0);
if ($result['imported']!==125 || $result['skipped']!==0 || $result['new_bills']!==123 || $result['existing_updated']!==1 || $result['existing_unchanged']!==1 || Db::$writes!==123 || Db::$statusUpdates!==1 || Db::$existingLookups!==1 || Db::$connection->commits!==3)
  throw new RuntimeException('Bill batching regression: '.json_encode(['result'=>$result,'writes'=>Db::$writes,'status_updates'=>Db::$statusUpdates,'existing_lookups'=>Db::$existingLookups,'commits'=>Db::$connection->commits],JSON_UNESCAPED_UNICODE));
$source=file_get_contents(__DIR__.'/../lib/routes.php');
if (!str_contains($source,"(\$p['kind'] === 'bills') ? 76 : 401"))
  throw new RuntimeException('Chunk endpoint must bound bill requests');
$panel=file_get_contents(__DIR__.'/../tools/panel_source.jsx');
if (!str_contains($panel,'const chunkSize=kind==="bills"?75:400;'))
  throw new RuntimeException('Import client must use the server-supported bill/fleet batch sizes');
echo "PASS bill-import: one batch lookup, 123 new bills, one changed and one unchanged existing bill, bounded bill/fleet HTTP chunks\n";
