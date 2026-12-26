<?php
// CLI-only maintenance entry point. No public HTTP endpoint.
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require_once __DIR__.'/../lib/Db.php';
require_once __DIR__.'/../lib/DatabaseLogRetention.php';
$options=getopt('', ['apply','inventory','backup-manifest:','table:','batch:','rounds:','live-http:','live-router:','live-routes:','help'],$rest);
if(isset($options['help'])||$rest!==$argc){
    fwrite(STDERR,"Usage: php database_log_retention.php [--inventory | --apply --backup-manifest=/private/verified.json] [--table=location_pings] [--batch=500] [--rounds=4] [--live-http=/private/lib/Http.php --live-router=/web/index.php --live-routes=/private/lib/routes.php]\n");
    exit(isset($options['help'])?0:2);
}
try{
    $apply=array_key_exists('apply',$options);
    if($apply&&(!isset($options['backup-manifest'])||!is_string($options['backup-manifest'])))throw new RuntimeException('verified_backup_required');
    if($apply&&isset($options['inventory']))throw new InvalidArgumentException('inventory_is_read_only');
    $db=Db::pdo(false);
    if(isset($options['inventory'])){echo json_encode(DatabaseLogRetention::inventory($db),JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES).PHP_EOL;exit(0);}
    $backup=$apply?DatabaseLogRetention::verifyBackup($db,$options['backup-manifest']):null;
    $guard=false;
    if(isset($options['live-http'])&&isset($options['live-router'])&&isset($options['live-routes'])){
        $pairs=[[$options['live-http'],__DIR__.'/../lib/Http.php'],[$options['live-router'],__DIR__.'/../app/index.php'],[$options['live-routes'],__DIR__.'/../lib/routes.php']];
        $guard=true;
        foreach($pairs as [$live,$expected]){
            if(!is_string($live)||!is_file($live)||!is_file($expected)||!hash_equals((string)hash_file('sha256',$expected),(string)hash_file('sha256',$live))){$guard=false;break;}
        }
    }
    if(in_array($options['table']??null,['api_client_requests_v2','offline_sync_logs'],true)&&!$guard)throw new RuntimeException('deployed_expiry_guard_not_verified');
    $result=DatabaseLogRetention::run($db,$apply,(int)($options['batch']??500),(int)($options['rounds']??4),$options['table']??null,$guard,$backup!==null);
    if($backup!==null)$result['backup_verified_at']=$backup['verified_at_epoch'];
    echo json_encode($result,JSON_THROW_ON_ERROR|JSON_UNESCAPED_SLASHES).PHP_EOL;
    exit($result['ok']?0:1);
}catch(Throwable $e){
    fwrite(STDERR,json_encode(['ok'=>false,'type'=>get_class($e),'error'=>preg_match('/^[a-z_]+$/D',$e->getMessage())?$e->getMessage():'operation_failed','driver_code'=>$e instanceof PDOException?(int)($e->errorInfo[1]??0):null]).PHP_EOL);
    exit(1);
}
