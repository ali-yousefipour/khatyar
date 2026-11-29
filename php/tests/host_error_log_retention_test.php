<?php
require __DIR__.'/../tools/HostErrorLogRetention.php';
function check($v,$m){if(!$v)throw new RuntimeException($m);}
$root=sys_get_temp_dir().'/khatyar-log-test-'.bin2hex(random_bytes(8));
mkdir($root,0700);mkdir($root.'/web',0700);
$web=$root.'/web';$dir=$root.'/.khatyar-error-log-archive';
$log=$web.'/error_log';
$raw=str_repeat("PHP Warning test\n",20);file_put_contents($log,$raw);
$dry=HostErrorLogRetention::run($web,$root,false,64,30);
check($dry['ok']&&$dry['rotate_needed']&&!is_dir($dir)&&file_get_contents($log)===$raw,'dry run must not mutate');
$run=HostErrorLogRetention::run($web,$root,true,64,30);
check($run['ok']&&$run['rotated_bytes']===strlen($raw)&&$run['reclaimed_bytes']===0,'rotation preserves bytes: '.json_encode($run));
check(is_file($log)&&filesize($log)===0,'new active log');
$archives=glob($dir.'/*.archive');check(count($archives)===1&&file_get_contents($archives[0])===$raw,'full archive preserved');
check((fileperms($dir)&0777)===0700,'private archive permissions');
$old=$dir.'/error_log-20000101T000000Z-'.str_repeat('a',16).'.archive';
file_put_contents($old,'old');touch($old,time()-86400*31);
$unknown=$dir.'/unknown.archive';file_put_contents($unknown,'preserve');touch($unknown,time()-86400*99);
$fresh=$dir.'/error_log-20000101T000000Z-'.str_repeat('b',16).'.archive';file_put_contents($fresh,'recently written');
$again=HostErrorLogRetention::run($web,$root,true,64,30);
check($again['ok']&&$again['reclaimed_bytes']===3&&!file_exists($old)&&is_file($unknown)&&is_file($fresh),'expiry only known old inactive archive');
unlink($log);symlink($unknown,$log);
$bad=HostErrorLogRetention::run($web,$root,true,64,30);
check(!$bad['ok']&&is_link($log)&&is_file($unknown),'symlink rejected');
unlink($log);foreach(new FilesystemIterator($dir,FilesystemIterator::SKIP_DOTS) as $f)unlink($f->getPathname());rmdir($dir);rmdir($web);rmdir($root);
echo "PASS private error-log rotation, dry-run, verified preservation, expiry and symlink safety\n";
