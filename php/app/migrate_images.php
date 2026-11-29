<?php
// The historical script performed unbounded reads and unconditional UPDATEs.
// Keep a CLI entry point, but delegate to the same bounded CAS engine as the admin API.
if(PHP_SAPI!=='cli'){http_response_code(404);exit;}
require_once __DIR__.'/../lib/Db.php';
require_once __DIR__.'/../lib/Media.php';
// CLI-only backup gate for destructive image migrations. The operator must
// restore a full private backup on a separate empty database server first.
function khatyarVerifiedMigrationBackup(PDO $db,string $manifestPath,?int $now=null): array {
  $now=$now??time();
  $path=realpath($manifestPath);
  if(!$path||!is_file($path)||is_link($manifestPath)||filesize($path)>65536)throw new RuntimeException('backup_manifest_unavailable');
  $private=static function($p){$mode=fileperms($p);return $mode!==false&&($mode&0077)===0;};
  if(!$private($path)||!$private(dirname($path)))throw new RuntimeException('backup_manifest_not_private');
  $m=json_decode((string)file_get_contents($path),true,16,JSON_THROW_ON_ERROR);
  if(!is_array($m)||($m['format']??null)!=='khatyar-mysql-verified-backup-v1'||($m['restore_verified']??null)!==true||
     !is_int($m['verified_at_epoch']??null)||$m['verified_at_epoch']>$now+60||$m['verified_at_epoch']<$now-86400||
     !is_int($m['backup_bytes']??null)||$m['backup_bytes']<1||
     !is_int($m['base_table_count']??null)||$m['base_table_count']<1||
     !is_int($m['rows_verified']??null)||$m['rows_verified']<0)throw new RuntimeException('backup_manifest_invalid_or_stale');
  foreach(['source_identity_sha256','restore_identity_sha256','backup_sha256'] as $k)
    if(!is_string($m[$k]??null)||!preg_match('/^[a-f0-9]{64}$/D',$m[$k]))throw new RuntimeException('backup_manifest_invalid');
  $identity=(string)$db->query("SELECT CONCAT_WS(':',@@hostname,@@port,@@server_id,DATABASE())")->fetchColumn();
  if(!hash_equals($m['source_identity_sha256'],hash('sha256',$identity))||hash_equals($m['source_identity_sha256'],$m['restore_identity_sha256']))
    throw new RuntimeException('backup_database_identity_mismatch');
  $name=$m['backup_file']??'';
  if(!is_string($name)||!preg_match('/^khatyar-[0-9]{8}T[0-9]{6}Z-[a-f0-9]{8}\.sql\.gz$/D',$name))throw new RuntimeException('backup_filename_invalid');
  $dump=dirname($path).'/'.$name;
  if(is_link($dump)||!is_file($dump)||!$private($dump)||filesize($dump)!==$m['backup_bytes']||!hash_equals($m['backup_sha256'],(string)hash_file('sha256',$dump)))
    throw new RuntimeException('backup_integrity_mismatch');
  return ['restore_verified'=>true,'verified_at_epoch'=>$m['verified_at_epoch'],'backup_sha256'=>$m['backup_sha256'],'rows_verified'=>$m['rows_verified']];
}

try{
  $options=getopt('', ['apply','backup-verified','backup-manifest:','section:','limit:','cursors:','help'], $rest);
  if(isset($options['help'])||$rest!==$argc){
    fwrite(STDERR,"Usage: php migrate_images.php [--section=reports] [--limit=10] [--cursors='{}'] [--apply --backup-verified --backup-manifest=/private/verified.json]\n");
    exit(isset($options['help'])?0:2);
  }
  $apply=array_key_exists('apply',$options);
  $section=$options['section']??null;
  // Explicit operator attestation is not a substitute for actually verifying a restore.
  if($apply&&(!array_key_exists('backup-verified',$options)||!is_string($options['backup-manifest']??null)||!is_string($section)||$section==='')){
    fwrite(STDERR,"Apply requires an independently verified backup and a single explicit section.\n");exit(2);
  }
  $cursors=json_decode($options['cursors']??'{}',true,8,JSON_THROW_ON_ERROR);
  if(!is_array($cursors))throw new InvalidArgumentException('invalid_cursors');
  foreach($cursors as $key=>$value){
    if(!is_string($key)||!preg_match('/^[a-z_]+$/D',$key)||($value!=='done'&&(!is_int($value)||$value<0)))throw new InvalidArgumentException('invalid_cursors');
  }
  $db=Db::pdo(false);
  $backup=$apply?khatyarVerifiedMigrationBackup($db,$options['backup-manifest']):null;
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
  if($backup)$result['backup']=$backup;
  echo json_encode($result,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR).PHP_EOL;
  exit($result['ok']?0:1);
}catch(Throwable $e){
  fwrite(STDERR,json_encode(['ok'=>false,'type'=>get_class($e),'driver_code'=>$e instanceof PDOException?(int)($e->errorInfo[1]??0):null]).PHP_EOL);
  exit(1);
}
