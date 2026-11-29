<?php
declare(strict_types=1);
function checkStats($ok,$label){if(!$ok)throw new RuntimeException($label);}
$root=sys_get_temp_dir().'/kh-stats-'.bin2hex(random_bytes(8));
mkdir($root,0700);mkdir($root.'/app');mkdir($root.'/lib');
copy(__DIR__.'/../app/public-stats.php',$root.'/app/public-stats.php');
file_put_contents($root.'/lib/Db.php', <<<'STUB'
<?php
class Db {
  static function pdo($retry=true){
    file_put_contents(__DIR__.'/../connections',"1\n",FILE_APPEND);
    if(is_file(__DIR__.'/../fail'))throw new RuntimeException('test failure');
    return new self();
  }
  static function releaseIdle(){}
  function prepare($sql){return $this;}
  function execute($args){file_put_contents(__DIR__.'/../metadata',"1\n",FILE_APPEND);}
  function fetchAll($mode){return ['drivers','lines','vehicles','users','reports'];}
  function closeCursor(){}
  function query($sql){return $this;}
  function fetchColumn(){return 42;}
}
STUB);
function runStats($root){
  $raw=shell_exec(escapeshellarg(PHP_BINARY).' '.escapeshellarg($root.'/app/public-stats.php').' 2>/dev/null');
  $v=json_decode((string)$raw,true);
  if(!is_array($v))throw new RuntimeException('invalid JSON');
  return $v;
}
function linesStats($file){return is_file($file)?count(file($file)):0;}
try{
  $first=runStats($root);
  checkStats($first['drivers']===42&&$first['reports']===42,'cold fetch');
  checkStats(runStats($root)===$first,'warm cache');
  checkStats(linesStats($root.'/connections')===1&&linesStats($root.'/metadata')===1,'single connection and metadata lookup');
  $file=$root.'/.runtime-public-stats/counts.json';
  $snap=json_decode(file_get_contents($file),true);$snap['at']=time()-130;file_put_contents($file,json_encode($snap));
  $lock=fopen($root.'/.runtime-public-stats/refresh.lock','c');flock($lock,LOCK_EX);
  checkStats(runStats($root)===$first&&linesStats($root.'/connections')===1,'contention serves stale without opening DB');
  flock($lock,LOCK_UN);fclose($lock);
  touch($root.'/fail');
  checkStats(runStats($root)===$first,'failure retains stale');
  checkStats(runStats($root)===$first&&linesStats($root.'/connections')===2,'failure cooldown');
  unlink($root.'/fail');unlink($root.'/.runtime-public-stats/refresh-failed');
  checkStats(runStats($root)===$first&&linesStats($root.'/connections')===3,'recovery refresh');
  echo "PASS public stats cold/warm, contention, failure cooldown, and recovery\n";
}finally{
  $it=new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root,FilesystemIterator::SKIP_DOTS),RecursiveIteratorIterator::CHILD_FIRST);
  foreach($it as $entry){if($entry->isDir())rmdir($entry->getPathname());else unlink($entry->getPathname());}
  rmdir($root);
}
