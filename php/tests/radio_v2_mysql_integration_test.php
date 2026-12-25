<?php
declare(strict_types=1);

$dsn=getenv('RADIO_V2_TEST_DSN')?:'';
$user=getenv('RADIO_V2_TEST_USER')?:'root';
$pass=getenv('RADIO_V2_TEST_PASS')?:'';
if($dsn==='')throw new RuntimeException('RADIO_V2_TEST_DSN is required');
$pdo=new PDO($dsn,$user,$pass,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);
$root=dirname(__DIR__);
function runSqlFile(PDO $pdo,string $path): void {
  $sql=file_get_contents($path);
  if($sql===false)throw new RuntimeException('Cannot read '.$path);
  $sql=preg_replace('/^\\s*--.*$/m','',$sql);
  foreach(preg_split('/;\\s*(?:\\r?\\n|$)/',trim($sql)) as $statement){
    $statement=trim($statement);
    if($statement!=='')$pdo->exec($statement);
  }
}
function tableExists(PDO $pdo,string $table): bool {
  $q=$pdo->prepare('SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE() AND table_name=?');
  $q->execute([$table]);return (int)$q->fetchColumn()===1;
}
function expect(bool $ok,string $message): void {if(!$ok)throw new RuntimeException($message);}
$tables=['mobile_config_proposals','mobile_config_admin_limits','mobile_config_audit','mobile_config','admin_2fa'];
try{
  runSqlFile($pdo,$root.'/migrations/20261225_radio_v2_config.sql');
  foreach(['mobile_config','mobile_config_audit','mobile_config_admin_limits','mobile_config_proposals'] as $table)
    expect(tableExists($pdo,$table),'Migration did not create '.$table);
  $q=$pdo->query("SELECT config_value FROM mobile_config WHERE config_key='radio.poll_interval_min_sec'");
  expect((string)$q->fetchColumn()==='30','Seed default mismatch');
  $pdo->exec("UPDATE mobile_config SET config_value='45' WHERE config_key='radio.poll_interval_min_sec'");
  runSqlFile($pdo,$root.'/migrations/20261225_radio_v2_config.sql');
  $q=$pdo->query("SELECT config_value FROM mobile_config WHERE config_key='radio.poll_interval_min_sec'");
  expect((string)$q->fetchColumn()==='45','Reapplying migration overwrote an operator value');
  runSqlFile($pdo,$root.'/migrations/down/20261226_remove_admin_2fa.down.sql');
  expect(tableExists($pdo,'admin_2fa'),'Legacy rollback schema setup failed');
  runSqlFile($pdo,$root.'/migrations/20261226_remove_admin_2fa.sql');
  expect(!tableExists($pdo,'admin_2fa'),'Forward migration did not remove admin_2fa');
  runSqlFile($pdo,$root.'/migrations/down/20261225_radio_v2_config.down.sql');
  foreach(['mobile_config_proposals','mobile_config_admin_limits','mobile_config_audit','mobile_config'] as $table)
    expect(!tableExists($pdo,$table),'Rollback did not drop '.$table);
  echo "PASS Radio v2 MySQL migration, idempotency, 2FA cleanup and rollback integration\\n";
} finally {
  foreach($tables as $table)$pdo->exec('DROP TABLE IF EXISTS `'.$table.'`');
}
