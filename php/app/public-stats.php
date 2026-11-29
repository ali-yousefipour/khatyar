<?php
/**
 * Public aggregate counts for the marketing page.
 * No identities, individual records or private operational details are returned.
 */
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: public, max-age=120');
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
  header('Allow: GET'); http_response_code(405); echo '{"error":"Method Not Allowed"}'; exit;
}
// Cache in the private application root (outside the public app directory).
// One nonblocking lock protects cold-cache refreshes even without APCu.
$stats=['drivers'=>null,'lines'=>null,'vehicles'=>null,'users'=>null,'reports'=>null];
$cacheDir=dirname(__DIR__).'/.runtime-public-stats';
if(!is_dir($cacheDir))@mkdir($cacheDir,0700);
if(is_link($cacheDir)) { echo json_encode($stats,JSON_UNESCAPED_UNICODE);exit; }
$cacheFile=$cacheDir.'/counts.json';
$readCache=static function()use($cacheFile,$stats){
  if(!is_file($cacheFile)||is_link($cacheFile)||@filesize($cacheFile)>2048)return null;
  $data=json_decode((string)@file_get_contents($cacheFile),true);
  if(!is_array($data)||!is_int($data['at']??null)||!is_array($data['counts']??null))return null;
  if(array_keys($data['counts'])!==array_keys($stats))return null;
  foreach($data['counts'] as $value)if($value!==null&&(!is_int($value)||$value<0))return null;
  return $data;
};
$cached=$readCache();
if($cached&&time()-$cached['at']<=120&&$cached['at']<=time()){
  echo json_encode($cached['counts'],JSON_UNESCAPED_UNICODE);exit;
}
$lock=null;
if(is_dir($cacheDir)&&!is_link($cacheDir)&&!is_link($cacheDir.'/refresh.lock'))
  $lock=@fopen($cacheDir.'/refresh.lock','c');
if(!$lock||!@flock($lock,LOCK_EX|LOCK_NB)){
  if(is_resource($lock))fclose($lock);
  // Public marketing counts are optional: never fan out DB reads on lock contention.
  header('Cache-Control: public, max-age=15');
  echo json_encode($cached&&time()-$cached['at']<=86400?$cached['counts']:$stats,JSON_UNESCAPED_UNICODE);exit;
}
$cached=$readCache();
if($cached&&time()-$cached['at']<=120&&$cached['at']<=time()){
  flock($lock,LOCK_UN);fclose($lock);
  echo json_encode($cached['counts'],JSON_UNESCAPED_UNICODE);exit;
}
// Brief server-side failure cooldown, including clients bypassing HTTP caches.
$failureFile=$cacheDir.'/refresh-failed';
if(is_file($failureFile)&&!is_link($failureFile)&&time()-(int)@filemtime($failureFile)<15){
  flock($lock,LOCK_UN);fclose($lock);
  header('Cache-Control: public, max-age=15');
  echo json_encode($cached&&time()-$cached['at']<=86400?$cached['counts']:$stats,JSON_UNESCAPED_UNICODE);exit;
}
try {
  require_once __DIR__.'/../lib/Db.php';
  $pdo=Db::pdo(false);
  // All identifiers below are static, allowlisted and not user-controlled.
  // Legacy installations may use different table names, so check before selecting.
  $candidates=[
    'drivers'=>['drivers','taxi_drivers','taxi_drivers_registry'],
    'lines'=>['lines','taxi_lines'],
    'vehicles'=>['vehicles','taxi_vehicles'],
    'users'=>['users'],
    'reports'=>['reports','inspection_reports']
  ];
  $names=array_values(array_unique(array_merge(...array_values($candidates))));
  $marks=implode(',',array_fill(0,count($names),'?'));
  $stmt=$pdo->prepare("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' AND TABLE_NAME IN ($marks)");
  $stmt->execute($names);
  $existing=array_fill_keys($stmt->fetchAll(PDO::FETCH_COLUMN),true);
  $stmt->closeCursor();
  foreach ($candidates as $key=>$names) {
    foreach($names as $table) {
      if(!isset($existing[$table]))continue;
      try {
        $value=$pdo->query('SELECT COUNT(*) FROM `'.$table.'`')->fetchColumn();
        $stats[$key]=max(0,(int)$value);
        break;
      } catch(Throwable $ignored){ /* Keep unavailable counts unreported. */ }
    }
  }
} catch(Throwable $e) {
  error_log('public_stats_failed: '.get_class($e));
}
// A failed refresh never destroys a usable previous snapshot.
unset($stmt,$pdo);
if(class_exists('Db',false))Db::releaseIdle();
if(count(array_filter($stats,static fn($value)=>$value!==null))>0){
  if(is_file($failureFile)&&!is_link($failureFile))@unlink($failureFile);
  $tmp=@tempnam($cacheDir,'counts-');
  if(is_string($tmp)){
    @chmod($tmp,0600);
    if(@file_put_contents($tmp,json_encode(['at'=>time(),'counts'=>$stats]))!==false)@rename($tmp,$cacheFile);
    if(is_file($tmp))@unlink($tmp);
  }
}else{
  if(!is_link($failureFile))@touch($failureFile);
  header('Cache-Control: public, max-age=15');
  if($cached&&time()-$cached['at']<=86400)$stats=$cached['counts'];
}
flock($lock,LOCK_UN);fclose($lock);
echo json_encode($stats,JSON_UNESCAPED_UNICODE);
