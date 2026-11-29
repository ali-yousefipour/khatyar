<?php
// Read-only operator entry point. Never expose inventory or row cursors via HTTP.
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require_once __DIR__.'/../lib/Db.php';
require_once __DIR__.'/../lib/Media.php';
try{
  $mode=$argv[1]??'';
  if(!in_array($mode,['schema','page'],true)||($mode==='page'&&($argc<4||$argc>6))||($mode==='schema'&&$argc!==2)){
    fwrite(STDERR,"Usage: php legacy_image_audit.php schema | page TABLE COLUMN [CURSOR|-] [LIMIT]\n");exit(2);
  }
  $db=Db::pdo(false);
  $db->exec("SET SESSION innodb_lock_wait_timeout=3");
  $db->exec("SET SESSION lock_wait_timeout=3");
  $server=(string)$db->query("SELECT VERSION()")->fetchColumn();
  if(stripos($server,'MariaDB')!==false)$db->exec("SET SESSION max_statement_time=5");
  else if($db->query("SHOW VARIABLES LIKE 'max_execution_time'")->fetch(PDO::FETCH_ASSOC))$db->exec("SET SESSION max_execution_time=5000");
  if($mode==='schema'){
    $tables=$db->query("SELECT TABLE_NAME,ENGINE,DATA_LENGTH,INDEX_LENGTH,DATA_FREE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME")->fetchAll(PDO::FETCH_ASSOC);
    $cols=$db->query("SELECT c.TABLE_NAME,c.COLUMN_NAME,c.DATA_TYPE,c.COLUMN_KEY FROM information_schema.COLUMNS c JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME WHERE c.TABLE_SCHEMA=DATABASE() AND t.TABLE_TYPE='BASE TABLE' AND c.DATA_TYPE IN ('json','text','tinytext','mediumtext','longtext','varchar','blob','tinyblob','mediumblob','longblob','binary','varbinary') ORDER BY c.TABLE_NAME,c.ORDINAL_POSITION")->fetchAll(PDO::FETCH_ASSOC);
    $out=['ok'=>true,'php_version'=>PHP_VERSION,'db_version'=>$server,'gd_available'=>function_exists('imagecreatefromstring'),'table_statistics_approximate'=>true,'physical_space_reclaimed'=>null,'tables'=>$tables,'columns'=>$cols];
  }else{
    $cursor=$argv[4]??'-';
    $out=LegacyImageMigration::auditColumnPage($db,$argv[2],$argv[3],$cursor==='-'?null:$cursor,(int)($argv[5]??10));
  }
  echo json_encode($out,JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR).PHP_EOL;
  exit($out['ok']?0:1);
}catch(Throwable $e){
  fwrite(STDERR,json_encode(['ok'=>false,'type'=>get_class($e),'driver_code'=>$e instanceof PDOException?(int)($e->errorInfo[1]??0):null]).PHP_EOL);
  exit(1);
}
