<?php
require __DIR__.'/../lib/Media.php';
function check($v,$message){if(!$v)throw new RuntimeException($message);}
$root=sys_get_temp_dir().'/retention-test-'.bin2hex(random_bytes(8));
mkdir($root.'/reports/2026/01',0700,true);
$rel='uploads/reports/2026/01/'.str_repeat('a',24).'.jpg';
$file=$root.'/'.substr($rel,8);
file_put_contents($file,'sample');touch($file,time()-86400*90);
check(MediaRetention::inspect($root,$rel,time()-86400*30)['state']==='file','old generated file');
check(MediaRetention::inspect($root,$rel,time()-86400*100)['state']==='recent','newer than cutoff');
touch($file,time());
check(MediaRetention::inspect($root,$rel,time()-86400*30)['state']==='recent','migrated file mtime remains protected by default');
check(MediaRetention::inspect($root,$rel,null)['state']==='file','database-age maintenance can ignore transfer mtime');
$runMethod=new ReflectionMethod(MediaRetention::class,'run');
check($runMethod->getParameters()[6]->getDefaultValue()===true,'retention age must default to the database record');
check(MediaRetention::inspect($root,'uploads/users/2026/01/'.str_repeat('a',24).'.jpg')['state']==='unsafe','profile protected');
check(MediaRetention::inspect($root,'uploads/reports/../secret.jpg')['state']==='unsafe','traversal rejected');
$link='uploads/reports/2026/01/'.str_repeat('b',24).'.jpg';
symlink($file,$root.'/'.substr($link,8));
check(MediaRetention::inspect($root,$link)['state']==='unsafe','symlink rejected');
unlink($root.'/'.substr($link,8));unlink($file);
check(MediaRetention::inspect($root,$rel)['state']==='missing','missing idempotent');
rmdir($root.'/reports/2026/01');rmdir($root.'/reports/2026');rmdir($root.'/reports');rmdir($root);
echo "PASS retention path safety, age, symlinks and idempotence\n";
