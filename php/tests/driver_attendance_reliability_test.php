<?php
// Exercise the actual route handlers with a transactional, isolated DB double.
class Http {
  public static function error($message,$code=400){throw new RuntimeException($message,$code);}
}
class TestTransaction {
  private $snapshot=null;
  public function beginTransaction(){if($this->snapshot!==null)throw new RuntimeException('nested transaction');$this->snapshot=[Db::$rows,Db::$receipts];}
  public function inTransaction(){return $this->snapshot!==null;}
  public function commit(){$this->snapshot=null;}
  public function rollBack(){[Db::$rows,Db::$receipts]=$this->snapshot;$this->snapshot=null;}
}
class Db {
  public static $rows=[],$receipts=[],$failReceipt=false;
  private static $pdo;
  public static function pdo(){return self::$pdo??=new TestTransaction();}
  public static function one($sql,$args=[]){
    if(str_contains($sql,'INFORMATION_SCHEMA.TABLES'))return ['n'=>1];
    if(str_contains($sql,'FROM attendance_action_receipts'))return self::$receipts[implode(':',$args)]??null;
    if(str_contains($sql,'SELECT national_id FROM drivers'))return ['national_id'=>'0012345678'];
    if(str_contains($sql,'FROM app_settings'))return null;
    if(str_contains($sql,'FOR UPDATE')){check(self::pdo()->inTransaction(),'driver lock must be transactional');return ['id'=>$args[0]];}
    if(str_contains($sql,'FROM attendances')){
      check(self::pdo()->inTransaction(),'attendance state must be read under lock');
      $rows=array_reverse(self::$rows,true);
      foreach($rows as $row){
        if(str_contains($sql,'WHERE id=? AND driver_id=?')){if($row['id']===$args[0]&&$row['driver_id']===$args[1])return $row;continue;}
        if($row['driver_id']!==$args[0])continue;
        if(str_contains($sql,'exit_at IS NULL')&&$row['exit_at']!==null)continue;
        if(str_contains($sql,'exit_at IS NOT NULL')&&$row['exit_at']===null)continue;
        return $row;
      }
      return null;
    }
    throw new RuntimeException('unexpected SQL '.$sql);
  }
  public static function insert($sql,$args){
    check(self::pdo()->inTransaction(),'entry must be transactional');
    $id=count(self::$rows)+1;self::$rows[$id]=['id'=>$id,'driver_id'=>$args[0],'user_id'=>$args[1],'line_id'=>$args[2],'created_at'=>$args[5],'exit_at'=>null];return $id;
  }
  public static function run($sql,$args){
    check(self::pdo()->inTransaction(),'receipt and mutation must share a transaction');
    if(str_contains($sql,'INSERT INTO attendance_action_receipts')){
      if(self::$failReceipt)throw new RuntimeException('simulated receipt failure');
      $key=implode(':',array_slice($args,0,3));check(!isset(self::$receipts[$key]),'duplicate receipt');
      self::$receipts[$key]=['response_json'=>$args[4]];return;
    }
    if(str_contains($sql,'UPDATE attendances')){self::$rows[$args[1]]['exit_at']=$args[0];return;}
    throw new RuntimeException('unexpected write '.$sql);
  }
}
function check($ok,$message){if(!$ok)throw new RuntimeException($message);}
function route($method,$path,$handler){$GLOBALS['routes'][$path]=$handler;}
function _ensure_attendances_schema(){}
function _driver_photo_access($id,$u){if(empty($u['lines']))Http::error('forbidden',403);}
function _driver_photo_guard($id){}
function _app_client_time($body){return $body['time'];}
function validGeo($lat,$lng){return [$lat===null||$lng===null?null:$lat,$lng];}
function user_line_ids($u){return $u['lines'];}
function _req_setting($key,$default){return $default;}
function _is_nobat_line($id){return false;}
function station_at_point($lat,$lng,$lineIds,$extra){return in_array(5,$lineIds??[5],true)?['line_id'=>5,'name'=>'Test station']:null;}
function _nearest_station($lat,$lng,$lineIds){return null;}
$src=file_get_contents(__DIR__.'/../lib/routes.php');
$a=strpos($src,'function _attendance_receipts_ready(): bool {');$b=strpos($src,'// Recover only an authenticated scoped legacy success',$a);
check($a!==false&&$b!==false,'receipt helper boundaries');eval(substr($src,$a,$b-$a));
$a=strpos($src,"route('POST', '/api/attendance',");$b=strpos($src,'// لیست تاکسیرانان حاضر',$a);
check($a!==false&&$b!==false,'route boundaries');eval(substr($src,$a,$b-$a));
$entry=$GLOBALS['routes']['/api/attendance'];$exit=$GLOBALS['routes']['/api/attendance/exit'];
$u=['id'=>7,'lines'=>[5,8]];$other=['id'=>8,'lines'=>[5]];$foreign=['id'=>9,'lines'=>[8]];
$base=['driver_id'=>42,'lat'=>36.1,'lng'=>59.5,'client_uuid'=>'driver_entry_uuid_001','time'=>'2026-12-21 08:00:00'];
function errorCode($f,$status){try{$f();}catch(RuntimeException $e){check($e->getCode()===$status,'unexpected error '.$e->getCode().' '.$e->getMessage());return;}throw new RuntimeException('expected failure '.$status);}
errorCode(fn()=>$entry([],array_replace($base,['lat'=>null]),$u),422);
errorCode(fn()=>$entry([],array_replace($base,['line_id'=>6]),$u),403);
$first=$entry([],$base,$u);
check($first['ok']&&$first['id']===1&&$first['line_id']===5,'entry line and receipt');
check($entry([],$base,$u)['duplicate']===true&&count(Db::$rows)===1,'lost entry ACK must replay original');
errorCode(fn()=>$entry([],$base,$other),409);
$leave=['driver_id'=>42,'attendance_id'=>1,'client_uuid'=>'driver_exit_uuid_001','time'=>'2026-12-21 09:00:00'];
errorCode(fn()=>$exit([],$leave,$foreign),403);
$closed=$exit([],$leave,$u);check($closed['id']===1&&Db::$rows[1]['exit_at']===$leave['time'],'exact exit');
$second=$entry([],array_replace($base,['client_uuid'=>'driver_entry_uuid_002','time'=>'2026-12-21 10:00:00']),$other);
check($second['id']===2,'new entry after exit');
check($entry([],$base,$u)['id']===1,'old entry replay after new session');
check($exit([],$leave,$u)['id']===1&&Db::$rows[2]['exit_at']===null,'lost old exit ACK cannot close new session');
check($exit([],array_replace($leave,['client_uuid'=>'driver_exit_uuid_002']),$other)['id']===1&&Db::$rows[2]['exit_at']===null,'delayed exact old exit cannot close new session');
errorCode(fn()=>$exit([],array_replace($leave,['attendance_id'=>2,'client_uuid'=>'driver_exit_uuid_003']),$other),409);
Db::$failReceipt=true;
try{$exit([],array_replace($leave,['attendance_id'=>2,'client_uuid'=>'driver_exit_uuid_004','time'=>'2026-12-21 11:00:00']),$other);throw new RuntimeException('receipt fail was ignored');}
catch(RuntimeException $e){check($e->getMessage()==='simulated receipt failure','unexpected receipt failure');}
check(Db::$rows[2]['exit_at']===null&&!Db::pdo()->inTransaction(),'receipt failure must roll back exit');
Db::$failReceipt=false;
check($exit([],array_replace($leave,['attendance_id'=>2,'client_uuid'=>'driver_exit_uuid_004','time'=>'2026-12-21 11:00:00']),$other)['id']===2,'retry after rollback succeeds');
errorCode(fn()=>$entry([],array_replace($base,['client_uuid'=>'driver_entry_uuid_003','time'=>'2026-12-21 10:30:00']),$u),409);
echo "PASS driver attendance: GPS/scope, atomic receipts, lost ACKs, delayed exit, rollback, duplicate entry\n";
