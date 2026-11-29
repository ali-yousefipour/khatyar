<?php
// Child process for actual Http::json/exit behavior, against CI's test DB.
if(PHP_SAPI!=='cli'||!getenv('LOG_RETENTION_TEST_DSN'))exit(2);
require_once __DIR__.'/../lib/Http.php';
final class Db {
  private static ?PDO $pdo=null;
  private static function pdo(): PDO {
    return self::$pdo??=new PDO(getenv('LOG_RETENTION_TEST_DSN'),getenv('LOG_RETENTION_TEST_USER'),getenv('LOG_RETENTION_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
  }
  public static function run($sql,$params=[]){$s=self::pdo()->prepare($sql);$s->execute($params);return $s;}
  public static function one($sql,$params=[]){return self::run($sql,$params)->fetch()?:null;}
  public static function exec($sql,$params=[]){return self::run($sql,$params)->rowCount();}
}
$case=json_decode($argv[1],true,512,JSON_THROW_ON_ERROR);
$_SERVER['REQUEST_URI']=$case['path'];$_SERVER['REQUEST_METHOD']='POST';$_GET=[];$_FILES=[];
if($case['path']==='/__test_prune')Http::json(['pruned'=>Http::pruneCompactTelemetryReceipts()]);
$body=$case['body'];
$policy=Http::telemetryExpiry($case['path'],$body);
if($policy['invalid'])Http::error('invalid',422);
if($policy['response']!==null)Http::json($policy['response']);
Http::reserveClientRequest($body,['id'=>$case['user']??1]);
Http::json(['marker'=>$case['marker']],$case['status']??200);
