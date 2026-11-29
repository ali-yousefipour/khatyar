<?php
// Run each scenario in a separate PHP process: Http::json exits.
class Db {
  public static $queries=0;
  public static $hash=null;
  public static $fingerprint=null;
  public static function exec($sql,$params=[]){if($GLOBALS['scenario']!=='domain_recovery'||strpos($sql,'UPDATE api_client_requests_v2 SET status_code=102')!==0)throw new RuntimeException('unexpected CAS');return 1;}
  public static function one($sql,$params=[]){
    self::$queries++;
    $scenario=$GLOBALS['scenario'];
    if($scenario==='unavailable')throw new PDOException('db unavailable');
    if($scenario==='legacy'&&self::$queries===2)return ['id'=>1];
    if($scenario==='domain_recovery'&&self::$queries===1){
      self::$hash=$params[0];
      $fp=hash('sha256',json_encode([['client_uuid'=>'receipt-test-1','value'=>7],[],[]],JSON_THROW_ON_ERROR|JSON_PRESERVE_ZERO_FRACTION));
      return ['id'=>1,'status_code'=>503,'created_at'=>date('Y-m-d H:i:s',time()-5),'response_json'=>json_encode(['fingerprint'=>$fp])];
    }
    if(self::$queries<=2)return null;
    if($params[0]!==self::$hash)throw new RuntimeException('wrong receipt hash');
    $receipt=['fingerprint'=>$scenario==='mismatch'?str_repeat('0',64):self::$fingerprint];
    if($scenario==='completed')$receipt['result']=['ok'=>true,'receipt'=>7];
    return ['id'=>1,'status_code'=>$scenario==='completed'?200:102,'response_json'=>json_encode($receipt)];
  }
  public static function run($sql,$params=[]){
    if(strpos($sql,'INSERT INTO')===0){
      [$hash,$uuid,$method,$path,$receipt]=$params;
      $expected=hash('sha256',json_encode(['scoped-v1','user:'.$GLOBALS['uid'],$uuid,$method,$path],JSON_THROW_ON_ERROR));
      if($hash!==$expected)throw new RuntimeException('request not scoped to authenticated owner');
      self::$hash=$hash;
      self::$fingerprint=json_decode($receipt,true)['fingerprint'];
      if($GLOBALS['scenario']==='owner')return;
      $e=new PDOException('duplicate');$e->errorInfo=['23000',1062,'duplicate'];throw $e;
    }
    if(!in_array($GLOBALS['scenario'],['owner','domain_recovery'],true))throw new RuntimeException('loser touched winner receipt');
    if(strpos($sql,'UPDATE')!==0||$params[2]!==self::$hash)throw new RuntimeException('wrong completion');
  }
  public static function capacityResponse(Throwable $e){return false;}
}
function _attendance_receipts_ready():bool{return true;}
require_once __DIR__.'/../lib/Http.php';
$scenario=$argv[1]??'';
$uid=(int)($argv[2]??41);
if(!in_array($scenario,['race','completed','unavailable','owner','legacy','mismatch','anonymous','domain_recovery'],true))throw new RuntimeException('missing scenario');
$_SERVER['REQUEST_URI']=$scenario==='legacy'?'/api/my/reports':'/api/my/checkin';
$_SERVER['REQUEST_METHOD']='POST';
ob_start();
register_shutdown_function(static function()use($scenario){
  $body=json_decode(ob_get_clean(),true);
  $expected=['race'=>409,'completed'=>200,'unavailable'=>503,'owner'=>200,'legacy'=>409,'mismatch'=>409,'anonymous'=>200,'domain_recovery'=>200][$scenario];
  if(http_response_code()!==$expected||!is_array($body)||
    ($scenario==='completed'&&($body['receipt']??null)!==7)||
    (in_array($scenario,['owner','anonymous','domain_recovery'],true)&&empty($body['executed']))||
    (!in_array($scenario,['owner','anonymous','domain_recovery'],true)&&!empty($body['executed']))||
    ($scenario==='anonymous'&&Db::$queries!==0)){
      fwrite(STDERR,"FAIL $scenario\n");exit(1);
  }
  echo "PASS scoped receipt $scenario\n";
  if($scenario==='owner'&&$GLOBALS['uid']===41){
    foreach([['owner',42],['legacy',41],['mismatch',41],['anonymous',41],['domain_recovery',41]] as [$case,$id]){
      passthru(escapeshellarg(PHP_BINARY).' '.escapeshellarg(__FILE__).' '.escapeshellarg($case).' '.(int)$id,$exit);
      if($exit!==0)exit($exit);
    }
  }
});
Http::reserveClientRequest(['client_uuid'=>'receipt-test-1','value'=>7],$scenario==='anonymous'?null:['id'=>$uid]);
if(!in_array($scenario,['owner','anonymous','domain_recovery'],true))throw new RuntimeException('duplicate or unavailable request executed');
Http::json(['ok'=>true,'executed'=>true]);
