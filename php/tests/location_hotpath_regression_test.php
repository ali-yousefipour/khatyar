<?php
declare(strict_types=1);
$source=file_get_contents(__DIR__.'/../lib/routes.php');
if($source===false)throw new RuntimeException('Route source unavailable');
function checkLocation($ok,$message){if(!$ok)throw new RuntimeException($message);}
function _req_setting($key,$default=null){return $default;}
class Db {
  public static array $writes=[],$metadata=[];
  public static int $reads=0,$failCode=0;
  public static function run($sql,$params=[]){
    self::$writes[]=[$sql,$params];
    if(self::$failCode!==0){
      $e=new PDOException('synthetic database failure');
      $e->errorInfo=['HY000',self::$failCode,'synthetic'];
      self::$failCode=0;
      throw $e;
    }
  }
  public static function all($sql,$params=[]){
    self::$reads++;
    checkLocation(str_contains($sql,'information_schema.COLUMNS'),'one fixed schema read');
    return self::$metadata;
  }
}
foreach(['_kh_insert_location_ping','_live_location_sql'] as $fn){
  $a=strpos($source,'function '.$fn.'(');
  $b=$a===false?false:strpos($source,"\n}",$a);
  checkLocation($a!==false&&$b!==false,'missing helper '.$fn);
  eval(substr($source,$a,$b+2-$a));
}
$legacy=false;$pg=['mocked'=>false,'via_gsm'=>true,'accuracy'=>31.5,'provider'=>'network'];$date='2026-12-14 12:00:00';
_kh_insert_location_ping(42,36.2,59.6,$date,$pg,$legacy);
checkLocation(!$legacy&&count(Db::$writes)===1&&count(Db::$writes[0][1])===8,'modern write retains diagnostics');
checkLocation(Db::$writes[0][1][5]===1&&Db::$writes[0][1][6]===31.5,'GSM accuracy retained');
Db::$writes=[];Db::$failCode=1054;
_kh_insert_location_ping(42,36.2,59.6,$date,$pg,$legacy);
_kh_insert_location_ping(42,36.3,59.7,$date,$pg,$legacy);
checkLocation($legacy&&count(Db::$writes)===3,'one unknown-column fallback per batch');
checkLocation(count(Db::$writes[1][1])===5&&count(Db::$writes[2][1])===5,'remaining writes use legacy schema');
foreach([1203,1205,2006,2013] as $code){
  Db::$writes=[];Db::$failCode=$code;$legacy=false;
  try{_kh_insert_location_ping(42,36.2,59.6,$date,$pg,$legacy);throw new RuntimeException('database failure hidden');}
  catch(PDOException $e){checkLocation((int)$e->errorInfo[1]===$code,'original driver error');}
  checkLocation(!$legacy&&count(Db::$writes)===1,'ambiguous write never replayed');
}
Db::$metadata=[['table_name'=>'location_pings','column_name'=>'captured_at']];
$sql=_live_location_sql(false);
checkLocation(Db::$reads===1&&!str_contains($sql,'JOIN user_net_state'),'legacy map uses one metadata read and no absent table');
checkLocation(str_contains($sql,'lp.captured_at AS received_at'),'legacy receipt time fallback');
Db::$metadata=[
  ['table_name'=>'location_pings','column_name'=>'captured_at'],
  ['table_name'=>'location_pings','column_name'=>'received_at'],
  ['table_name'=>'location_pings','column_name'=>'via_gsm'],
  ['table_name'=>'user_net_state','column_name'=>'user_id'],
  ['table_name'=>'user_net_state','column_name'=>'battery_level'],
];
$sql=_live_location_sql(true);
checkLocation(Db::$reads===2&&str_contains($sql,'LEFT JOIN user_net_state')&&str_contains($sql,'ns.battery_level'),'new map keeps optional state');
checkLocation(str_contains($sql,'COALESCE(lp.received_at,lp.captured_at)')&&str_contains($sql,'WHERE EXISTS'),'receipt timestamp and shift scope preserved');
$a=strpos($source,"route('POST', '/api/locations'");
$b=strpos($source,"route('GET', '/api/admin/station-exits'",$a);
checkLocation($a!==false&&$b!==false&&!preg_match('/ALTER TABLE|CREATE TABLE/i',substr($source,$a,$b-$a)),'location route performs no DDL');
echo "PASS location query budget, compatibility, monitoring DDL isolation and write replay safety\n";
