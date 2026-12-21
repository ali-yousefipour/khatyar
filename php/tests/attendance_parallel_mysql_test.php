<?php
declare(strict_types=1);
// Only run against the disposable delivery-recovery MySQL service after its fixtures.
$dsn=getenv('DELIVERY_TEST_DSN');
if(PHP_SAPI!=='cli'||getenv('GITHUB_ACTIONS')!=='true'||
   $dsn!=='mysql:host=127.0.0.1;port=3306;dbname=delivery_test;charset=utf8mb4'){
    throw new RuntimeException('Isolated Actions database required');
}
$connect=static fn()=>new PDO($dsn,getenv('DELIVERY_TEST_USER'),getenv('DELIVERY_TEST_PASS'),[
    PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false
]);
if(($argv[1]??'')==='worker'){
    $insertSql="INSERT INTO attendance_action_receipts(user_id,action_name,client_uuid,attendance_id,response_json)
        VALUES(7,'checkin',?,93,JSON_OBJECT('ok',true,'id',93)) ON DUPLICATE KEY UPDATE attendance_id=attendance_id";
    $lookupSql="SELECT r.attendance_id FROM attendance_action_receipts r JOIN staff_attendance a
        ON a.user_id=r.user_id AND a.id=r.attendance_id
        WHERE r.user_id=7 AND r.action_name='checkin' AND r.client_uuid=?";
    $pdo=$connect();
    $write=$pdo->prepare($insertSql);
    $read=$pdo->prepare($lookupSql);
    echo "READY\n";flush();
    if(trim((string)fgets(STDIN))!=='GO')exit(2);
    $times=[];
    for($i=0;$i<50;$i++){
        $start=hrtime(true);
        $key='audit_replay_'.$i;
        $write->execute([$key]);
        if($i===24){
            // Simulate loss of the connection after commit and before reading the receipt.
            unset($write,$read,$pdo);
            $pdo=$connect();
            $write=$pdo->prepare($insertSql);
            $read=$pdo->prepare($lookupSql);
        }
        $read->execute([$key]);
        if((int)$read->fetchColumn()!==93)throw new RuntimeException('Lost receipt');
        $read->closeCursor();
        $times[]=(hrtime(true)-$start)/1e6;
    }
    echo json_encode($times,JSON_THROW_ON_ERROR)."\n";
    exit;
}
$admin=$connect();
$admin->exec("DELETE FROM attendance_action_receipts WHERE user_id=7 AND action_name='checkin' AND LEFT(client_uuid,13)='audit_replay_'");
$workers=[];
try{
    for($i=0;$i<24;$i++){
        $proc=proc_open([PHP_BINARY,__FILE__,'worker'],[['pipe','r'],['pipe','w'],STDERR],$pipes);
        if(!is_resource($proc))throw new RuntimeException('Worker launch failed');
        $workers[]=[$proc,$pipes];
    }
    foreach($workers as [,$pipes]){
        stream_set_timeout($pipes[1],30);
        if(trim((string)fgets($pipes[1]))!=='READY')throw new RuntimeException('Connection handshake failed');
    }
    $start=hrtime(true);
    foreach($workers as [,$pipes]){fwrite($pipes[0],"GO\n");fclose($pipes[0]);}
    $all=[];
    foreach($workers as [$proc,$pipes]){
        $batch=json_decode((string)fgets($pipes[1]),true,512,JSON_THROW_ON_ERROR);
        fclose($pipes[1]);
        if(proc_close($proc)!==0||count($batch)!==50)throw new RuntimeException('Incomplete batch');
        array_push($all,...$batch);
    }
    sort($all);
    $count=$admin->query("SELECT COUNT(*) FROM attendance_action_receipts WHERE user_id=7 AND action_name='checkin' AND LEFT(client_uuid,13)='audit_replay_'")->fetchColumn();
    if((int)$count!==50||count($all)!==1200)throw new RuntimeException('Replayed operations did not converge');
    printf("PASS AUD-24 MySQL workers=24 attempts=1200 unique=50 reconnects=24 p95_ms=%.2f elapsed_ms=%.2f\n",$all[1139],(hrtime(true)-$start)/1e6);
}finally{
    foreach($workers as [$proc,$pipes]){
        foreach($pipes as $pipe)if(is_resource($pipe))fclose($pipe);
        if(is_resource($proc)){proc_terminate($proc);proc_close($proc);}
    }
}
