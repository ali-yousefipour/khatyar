<?php
// Runs after the retention fixtures, on the disposable CI MySQL database only.
if(PHP_SAPI!=='cli'||!getenv('LOG_RETENTION_TEST_DSN'))throw new RuntimeException('CI test database required');
$db->exec("DROP TABLE api_client_requests_v2");
$db->exec("CREATE TABLE api_client_requests_v2(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,request_hash CHAR(64) NOT NULL UNIQUE,client_uuid VARCHAR(191),method VARCHAR(10),path VARCHAR(191),status_code SMALLINT NOT NULL,response_json LONGTEXT,created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,completed_at DATETIME NULL) ENGINE=InnoDB");
function compactProbe($path,$body,$marker,$user=1,$status=200){
    $args=[PHP_BINARY,__DIR__.'/compact_telemetry_receipt_probe.php',json_encode(compact('path','body','marker','user','status'),JSON_THROW_ON_ERROR)];
    $p=proc_open($args,[1=>['pipe','w'],2=>['pipe','w']],$pipes);
    if(!is_resource($p))throw new RuntimeException('probe failed');
    $out=stream_get_contents($pipes[1]);$err=stream_get_contents($pipes[2]);
    fclose($pipes[1]);fclose($pipes[2]);
    check(proc_close($p)===0,'probe process failed: '.$err);
    return json_decode($out,true,512,JSON_THROW_ON_ERROR);
}
function compactUuid($ts,$suffix){return 'q_'.base_convert((string)($ts*1000),10,36).'_'.$suffix;}
$now=time();
$legacy=['client_uuid'=>compactUuid($now,'legacy'),'kind'=>'heartbeat','at'=>date('c',$now)];
check(compactProbe('/api/activity/telemetry',$legacy,'legacy')['marker']==='legacy','old writer before activation');
check(countRows($db,'api_client_requests_v2')===1,'legacy receipt persisted');
$migration=file_get_contents(__DIR__.'/../migrations/20261130_compact_telemetry_receipts.sql');
foreach(explode(';',$migration) as $statement){
    $statement=trim(preg_replace('/^--.*$/m','',$statement));
    if($statement==='')continue;
    if(str_starts_with($statement,'SELECT ')){$db->query($statement)->closeCursor();continue;}
    $db->exec($statement);
}
check((string)$db->query("SELECT value FROM app_settings WHERE ".chr(96)."key".chr(96)."='api_telemetry_receipts_v1_enabled'")->fetchColumn()==='true','migration activated');
check(compactProbe('/api/activity/telemetry',$legacy,'wrong')['marker']==='legacy','legacy replay preserved after activation');
$routes=['/api/locations'=>['pings'=>[['captured_at'=>date('c',$now),'lat'=>1,'lng'=>2]]],'/api/activity/telemetry'=>['kind'=>'heartbeat','at'=>date('c',$now)],'/api/activity/device-health'=>['captured_at'=>date('c',$now)],'/api/activity/vpn-status'=>['checked_at'=>date('c',$now)]];
$i=0;
foreach($routes as $path=>$body){
    $body['client_uuid']=compactUuid($now,'compact'.(++$i));
    check(compactProbe($path,$body,'first')['marker']==='first','compact first '.$path);
    check(compactProbe($path,$body,'wrong')['marker']==='first','compact replay '.$path);
    $changed=$body;$changed['extra']='changed';
    check(isset(compactProbe($path,$changed,'wrong')['error']),'different payload rejected '.$path);
    check(compactProbe($path,$body,'other',2)['marker']==='other','actor isolation '.$path);
}
check(countRows($db,'api_client_requests_v2')===1,'periodic receipts never added to generic ledger');
check(countRows($db,'api_telemetry_receipts_v1')===8,'one receipt per actor and request');
$business=['client_uuid'=>compactUuid($now,'business')];
check(compactProbe('/api/my/checkin',$business,'business')['marker']==='business','business first');
check(compactProbe('/api/my/checkin',$business,'wrong')['marker']==='business','business replay');
check(countRows($db,'api_client_requests_v2')===2,'business ledger preserved');
$unknown=['client_uuid'=>'legacy-format-uuid','kind'=>'heartbeat','at'=>date('c',$now)];
check(compactProbe('/api/activity/telemetry',$unknown,'unknown')['marker']==='unknown','unknown UUID compatibility');
check(countRows($db,'api_client_requests_v2')===3,'unknown format retains generic protection');
$failed=['client_uuid'=>compactUuid($now,'failed'),'kind'=>'gps_off','at'=>date('c',$now)];
compactProbe('/api/activity/telemetry',$failed,'failure',1,500);
check(isset(compactProbe('/api/activity/telemetry',$failed,'wrong')['error']),'uncertain compact mutation never replayed blindly');
$old=['client_uuid'=>compactUuid($now-32*86400,'old'),'kind'=>'gps_off','at'=>date('c',$now)];
check(!empty(compactProbe('/api/activity/telemetry',$old,'wrong')['expired']),'expired identity rejected before reserve');
$future=['client_uuid'=>compactUuid($now+7200,'future'),'kind'=>'heartbeat'];
check(isset(compactProbe('/api/activity/telemetry',$future,'wrong')['error']),'future UUID rejected');
$expired=hash('sha256','expired-fixture');
$s=$db->prepare("INSERT INTO api_telemetry_receipts_v1(request_hash,fingerprint,status_code,expires_at_epoch) VALUES(UNHEX(?),UNHEX(?),102,?)");
$s->execute([$expired,$expired,$now-1]);
// Directly exercise the real garbage collector using the same Db adapter.
$command=[PHP_BINARY,'-r','require '.var_export(__DIR__.'/compact_telemetry_receipt_probe.php',true).';'];
// The probe supports a dedicated pruning action below.
$result=compactProbe('/__test_prune',[], 'prune');
check(($result['pruned']??0)>=1,'indexed expiry removes expired rows');
check(countRows($db,'api_telemetry_receipts_v1')===9,'all fresh and uncertain receipts preserved');
check(countRows($db,'api_client_requests_v2')===3,'expiry never touches business ledger');
echo "PASS compact telemetry receipt migration, legacy compatibility, replay, conflict, actor isolation, expiry and business isolation\n";
