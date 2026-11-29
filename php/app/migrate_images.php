<?php
// The historical script performed unbounded reads and unconditional UPDATEs.
// Keep a CLI entry point, but delegate to the same bounded CAS engine as the admin API.
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require_once __DIR__.'/../lib/Db.php';
require_once __DIR__.'/../lib/Media.php';
try{
  $options=getopt('', ['apply','backup-verified','section:','limit:','cursors:','help'], $rest);
  if(isset($options['help'])||$rest!==$argc){
    fwrite(STDERR,"Usage: php migrate_images.php [--section=reports] [--limit=10] [--cursors='{}'] [--apply --backup-verified]\n");
    exit(isset($options['help'])?0:2);
  }
  $apply=array_key_exists('apply',$options);
  $section=$options['section']??null;
  // Explicit operator attestation is not a substitute for actually verifying a restore.
  if($apply&&(!array_key_exists('backup-verified',$options)||!is_string($section)||$section==='')){
    fwrite(STDERR,"Apply requires an independently verified backup and a single explicit section.\n");exit(2);
  }
  $cursors=json_decode($options['cursors']??'{}',true,8,JSON_THROW_ON_ERROR);
  if(!is_array($cursors))throw new InvalidArgumentException('invalid_cursors');
  foreach($cursors as $key=>$value){
    if(!is_string($key)||!preg_match('/^[a-z_]+$/D',$key)||($value!=='done'&&(!is_int($value)||$value<0)))throw new InvalidArgumentException('invalid_cursors');
  }
  $db=Db::pdo(false);
  $db->exec("SET SESSION innodb_lock_wait_timeout=3");
  $db->exec("SET SESSION lock_wait_timeout=3");
  $server=(string)$db->query("SELECT VERSION()")->fetchColumn();
  if(stripos($server,'MariaDB')!==false)$db->exec("SET SESSION max_statement_time=5");
  elseif($db->query("SHOW VARIABLES LIKE 'max_execution_time'")->fetch(PDO::FETCH_ASSOC))$db->exec("SET SESSION max_execution_time=5000");
  if($section==='form_answers'){
    require_once __DIR__.'/../lib/FormAnswerMedia.php';
    if(($cursors['form_answers']??null)==='done')$result=['ok'=>true,'dry_run'=>!$apply,'more'=>false,'cursors'=>$cursors,'migrated'=>0];
    else {
      $result=FormAnswerMedia::migrate($db,dirname(__DIR__),$apply,(int)($cursors['form_answers']??0),(int)($options['limit']??5));
      $cursors['form_answers']=$result['more']||!$result['ok']?$result['cursor']:'done';
      $result['cursors']=$cursors;
    }
  }else $result=LegacyImageMigration::run($db,Media::baseDir(),$apply,$cursors,(int)($options['limit']??10),$section);
  echo json_encode($result,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR).PHP_EOL;
  exit($result['ok']?0:1);
}catch(Throwable $e){
  fwrite(STDERR,json_encode(['ok'=>false,'type'=>get_class($e),'driver_code'=>$e instanceof PDOException?(int)($e->errorInfo[1]??0):null]).PHP_EOL);
  exit(1);
}
