<?php
// CLI-only maintenance entry point. No public HTTP endpoint.
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require_once __DIR__.'/../lib/Db.php';
require_once __DIR__.'/../lib/DatabaseLogRetention.php';
$options=getopt('', ['apply','table:','batch:','rounds:','help'],$rest);
if(isset($options['help'])||$rest!==$argc){
    fwrite(STDERR,"Usage: php database_log_retention.php [--apply] [--table=location_pings] [--batch=500] [--rounds=4]\n");
    exit(isset($options['help'])?0:2);
}
try{
    $apply=array_key_exists('apply',$options);
    $db=Db::pdo(false);
    $result=DatabaseLogRetention::run($db,$apply,(int)($options['batch']??500),(int)($options['rounds']??4),$options['table']??null);
    echo json_encode($result,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES).PHP_EOL;
    exit($result['ok']?0:1);
}catch(Throwable $e){
    fwrite(STDERR,json_encode(['ok'=>false,'type'=>get_class($e),'driver_code'=>$e instanceof PDOException?(int)($e->errorInfo[1]??0):null]).PHP_EOL);
    exit(1);
}
