<?php
$workflow=file_get_contents(__DIR__.'/../../.github/workflows/deploy-php.yml');
$begin=strpos($workflow,'cat > "/tmp/${INSTALLER_NAME}" <<PHP');
if($begin===false)throw new RuntimeException('Installer heredoc missing');
$begin=strpos($workflow,"\n",$begin)+1;
$end=strpos($workflow,"\n          PHP",$begin);
if($end===false)throw new RuntimeException('Installer delimiter missing');
$src=substr($workflow,$begin,$end-$begin);
$src=preg_replace('/^ {10}/m','',$src);
$src=str_replace(['\\$', '${ROUTES_TOKEN}'],['$', 'fixture-token'],$src);
function check($ok,$message){if(!$ok)throw new RuntimeException($message);}
function clean($path){
  if(is_dir($path)&&!is_link($path)){foreach(scandir($path) as $name)if($name!=='.'&&$name!=='..')clean($path.'/'.$name);rmdir($path);}
  elseif(file_exists($path))unlink($path);
}
function fixture($src,$fail){
  $root=sys_get_temp_dir().'/kh-rollback-'.bin2hex(random_bytes(8));
  mkdir($root.'/web/assets',0700,true);mkdir($root.'/lib',0700,true);
  try{
    $old=['Db.php'=>'old db','Http.php'=>'old http'];
    $new=['Db.php'=>'new db','Jwt.php'=>'new jwt','Http.php'=>'new http'];
    foreach($old as $file=>$bytes)file_put_contents($root.'/lib/'.$file,$bytes);
    $manifest=[];
    foreach($new as $file=>$bytes){file_put_contents($root.'/web/assets/.attendance-deploy-'.$file,$bytes);$manifest[$file]=hash('sha256',$bytes);}
    if($fail){
      $needle="if (!rename(\$item['tmp'],\$item['dst']))";
      check(str_contains($src,$needle),'Failure injection anchor');
      $src=str_replace($needle,"if (\$canonical==='Http.php') throw new RuntimeException('fixture publish failure');\n".$needle,$src);
    }
    $script=$root.'/web/assets/installer.php';
    file_put_contents($script,$src);
    $runner=$root.'/run.php';
    file_put_contents($runner,'<?php $_POST='.var_export(['token'=>'fixture-token','manifest'=>json_encode($manifest)],true).';require '.var_export($script,true).';');
    exec(escapeshellarg(PHP_BINARY).' '.escapeshellarg($runner).' 2>'.escapeshellarg($root.'/stderr.log'),$out,$exit);
    $response=json_decode(implode("\n",$out),true);
    check(is_array($response),'Installer returned JSON: '.file_get_contents($root.'/stderr.log'));
    if($fail){
      check($response['ok']===false&&$response['rollback_failed']===[],'Rollback success reported');
      foreach($old as $file=>$bytes)check(file_get_contents($root.'/lib/'.$file)===$bytes,'Prior version restored '.$file);
      check(!file_exists($root.'/lib/Jwt.php'),'Newly introduced file removed on rollback');
    }else{
      check($response['ok']===true,'Complete install');
      foreach($new as $file=>$bytes)check(file_get_contents($root.'/lib/'.$file)===$bytes,'Verified published bytes '.$file);
    }
    check(!glob($root.'/lib/.khatyar-*'),'No abandoned temporary or rollback files');
  }finally{clean($root);}
}
fixture($src,false);
fixture($src,true);
echo "PASS protected PHP preflight, atomic file replacement and injected mid-publish rollback\n";
