<?php
// Exercise real Http reservation control flow with a deterministic fake store.
// Each scenario is a new PHP process because Http::json terminates the request.
class Db {
  public static $queries=0;
  public static function one($sql,$params=[]){
    self::$queries++;
    if ($GLOBALS['scenario']==='unavailable') throw new PDOException('db unavailable');
    if (self::$queries===1) return null;
    if ($GLOBALS['scenario']==='completed') return ['id'=>1,'status_code'=>200,'response_json'=>'{"ok":true,"receipt":7}'];
    return ['id'=>1,'status_code'=>102,'response_json'=>null];
  }
  public static function run($sql,$params=[]){
    if (strpos($sql,'INSERT INTO')===0){
      if ($GLOBALS['scenario']==='owner') return;
      $e=new PDOException('duplicate');$e->errorInfo=['23000',1062,'duplicate'];throw $e;
    }
    if ($GLOBALS['scenario']!=='owner') throw new RuntimeException('loser touched winner receipt');
  }
  public static function capacityResponse(Throwable $e){return false;}
}
require_once __DIR__.'/../lib/Http.php';
$scenario=$argv[1]??'';
if (!in_array($scenario,['race','completed','unavailable','owner'],true)) throw new RuntimeException('missing scenario');
$_SERVER['REQUEST_URI']='/api/my/checkin';
$_SERVER['REQUEST_METHOD']='POST';
ob_start();
register_shutdown_function(static function()use($scenario){
  $body=json_decode(ob_get_clean(),true);
  $expected=['race'=>409,'completed'=>200,'unavailable'=>503,'owner'=>200][$scenario];
  if (http_response_code()!==$expected || !is_array($body) ||
      ($scenario==='completed' && ($body['receipt']??null)!==7) ||
      ($scenario==='owner' && empty($body['executed'])) ||
      ($scenario!=='owner' && !empty($body['executed']))) {
    fwrite(STDERR,"FAIL $scenario\n");exit(1);
  }
  echo "PASS receipt $scenario\n";
});
Http::reserveClientRequest(['client_uuid'=>'receipt-test-1']);
if ($scenario!=='owner') throw new RuntimeException('duplicate or unavailable request executed');
Http::json(['ok'=>true,'executed'=>true]);
