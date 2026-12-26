<?php
declare(strict_types=1);

$dsn=getenv('RADIO_V2_TEST_DSN')?:'';
$user=getenv('RADIO_V2_TEST_USER')?:'root';
$pass=getenv('RADIO_V2_TEST_PASS')?:'';
if($dsn==='')throw new RuntimeException('RADIO_V2_TEST_DSN is required');
$pdo=new PDO($dsn,$user,$pass,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_DEFAULT_FETCH_MODE=>PDO::FETCH_ASSOC]);

final class HttpTestException extends RuntimeException {
  public function __construct(string $message,public int $status){parent::__construct($message);}
}
final class Http {
  public static function error(string $message,int $status=400): never {throw new HttpTestException($message,$status);}
}
final class Db {
  private static PDO $connection;
  public static function connect(PDO $pdo): void {self::$connection=$pdo;}
  public static function pdo(): PDO {return self::$connection;}
  public static function all(string $sql,array $params=[]): array {
    $q=self::pdo()->prepare($sql);$q->execute($params);return $q->fetchAll();
  }
  public static function one(string $sql,array $params=[]): ?array {
    $q=self::pdo()->prepare($sql);$q->execute($params);$row=$q->fetch();return $row===false?null:$row;
  }
  public static function run(string $sql,array $params=[]): PDOStatement {
    $q=self::pdo()->prepare($sql);$q->execute($params);return $q;
  }
}
Db::connect($pdo);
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
function expectHttp(callable $fn,int $status,string $message): void {
  try{$fn();}catch(HttpTestException $e){expect($e->status===$status,$message.' (wrong HTTP status)');return;}
  throw new RuntimeException($message.' (request unexpectedly succeeded)');
}
$tables=['notifications','push_tokens','users','roles','mobile_activity_daily_summaries','user_activity_daily_summaries','radio_v2_metrics_minute','database_log_retention_runs','mobile_config_proposals','mobile_config_admin_limits','mobile_config_audit','mobile_config'];
try{
  runSqlFile($pdo,$root.'/migrations/20261225_radio_v2_config.sql');
  runSqlFile($pdo,$root.'/migrations/20261226_radio_v2_pipeline.sql');
  runSqlFile($pdo,$root.'/migrations/20261227_mobile_config_legal_review_reference.sql');
  runSqlFile($pdo,$root.'/migrations/20261228_radio_v2_data_policy.sql');
  runSqlFile($pdo,$root.'/migrations/20261229_radio_v2_summary_identity.sql');
  runSqlFile($pdo,$root.'/migrations/20261229_radio_telemetry_controls.sql');
  foreach(['mobile_config','mobile_config_audit','mobile_config_admin_limits','mobile_config_proposals'] as $table)
    expect(tableExists($pdo,$table),'Migration did not create '.$table);
  $q=$pdo->query("SELECT config_value FROM mobile_config WHERE config_key='radio.poll_interval_min_sec'");
  $seedPoll=(string)$q->fetchColumn();$q->closeCursor();expect($seedPoll==='30','Seed default mismatch');
  $pdo->exec("UPDATE mobile_config SET config_value='45' WHERE config_key='radio.poll_interval_min_sec'");
  runSqlFile($pdo,$root.'/migrations/20261225_radio_v2_config.sql');
  $q=$pdo->query("SELECT config_value FROM mobile_config WHERE config_key='radio.poll_interval_min_sec'");
  $updatedPoll=(string)$q->fetchColumn();$q->closeCursor();expect($updatedPoll==='45','Reapplying migration overwrote an operator value');
  $pdo->exec("UPDATE mobile_config SET config_value='5' WHERE config_key='telemetry.max_summaries_per_upload'");
  runSqlFile($pdo,$root.'/migrations/20261229_radio_telemetry_controls.sql');
  $q=$pdo->query("SELECT config_value FROM mobile_config WHERE config_key='telemetry.max_summaries_per_upload'");$telemetryLimit=(string)$q->fetchColumn();$q->closeCursor();expect($telemetryLimit==='5','Telemetry control seed overwrote an operator value');
  runSqlFile($pdo,$root.'/migrations/down/20261229_radio_telemetry_controls.down.sql');
  $q=$pdo->query("SELECT config_value FROM mobile_config WHERE config_key='telemetry.max_summaries_per_upload'");$rollbackLimit=(string)$q->fetchColumn();$q->closeCursor();expect($rollbackLimit==='5','Telemetry control rollback must preserve administrator values');

  $pdo->exec('CREATE TABLE roles(id BIGINT UNSIGNED PRIMARY KEY,is_admin TINYINT NOT NULL) ENGINE=InnoDB');
  $pdo->exec('CREATE TABLE users(id BIGINT UNSIGNED PRIMARY KEY,role_id BIGINT UNSIGNED NOT NULL,is_active TINYINT NOT NULL) ENGINE=InnoDB');
  $pdo->exec('CREATE TABLE notifications(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NOT NULL,title VARCHAR(255) NOT NULL,body TEXT NOT NULL,data JSON NULL) ENGINE=InnoDB');
  $pdo->exec('CREATE TABLE push_tokens(id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,user_id BIGINT UNSIGNED NOT NULL,token VARCHAR(255) NULL) ENGINE=InnoDB');
  $pdo->exec('INSERT INTO roles(id,is_admin) VALUES(1,1),(2,0)');
  $pdo->exec('INSERT INTO users(id,role_id,is_active) VALUES(1,1,1),(2,1,1),(3,2,1)');
  require_once $root.'/lib/MobileConfigValidator.php';
  require_once $root.'/lib/MobileConfigAdmin.php';
  require_once $root.'/lib/MobileConfig.php';
  $publicConfig=MobileConfig::publicPayload();
  expect($publicConfig['minimum_client_schema_version']===1,'Sensitive minimum client schema metadata was not exposed');
  expect(!array_key_exists('retention.default_days',$publicConfig['config'])&&!array_key_exists('retention.daily_summary_days',$publicConfig['config'])&&!array_key_exists('receipt.audit_days',$publicConfig['config']),'Server retention or receipt config leaked to mobile clients');
  expect($publicConfig['config']['radio.feature.enabled']===false,'Radio feature gate must remain off');
  expect($publicConfig['config']['protected_windows.attendance_hours']===[7,9,13,14,17,21,23],'Client-safe protected schedule missing');
  expect($publicConfig['config']['telemetry.enabled_types']===['app','vpn','gps','network','session'],'Allowed daily telemetry types were not exposed to the client');
  expect((int)$publicConfig['config']['telemetry.max_summaries_per_upload']===5,'Daily telemetry upload batch setting missing from mobile config');
  expect((int)$publicConfig['config']['telemetry.pending_retention_days']===7,'Sensitive client-side pending retention setting is not explicitly exposed');
  expect(is_array($publicConfig['config']['telemetry.upload_windows']??null),'Daily upload windows are not exposed to the client');

  Db::run("UPDATE mobile_config SET config_value='[\"app\"]' WHERE config_key='telemetry.enabled_types'");

  require_once $root.'/lib/RadioV2Metrics.php';
  require_once $root.'/lib/DailyTelemetry.php';
  $now=(int)(microtime(true)*1000);$today=(new DateTimeImmutable('now',new DateTimeZone('Asia/Tehran')))->format('Y-m-d');$device='test-device-88';$from=$now-60000;$to=$now-1000;
  $toIso=(new DateTimeImmutable('@'.intdiv($to,1000)))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d\TH:i:sP');
  $fromIso=(new DateTimeImmutable('@'.intdiv($from,1000)))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d\TH:i:sP');
  $duration=intdiv($to,1000)-intdiv($from,1000);
  $daily=['local_date'=>$today,'summary_date'=>$today,'device_id'=>$device,'timezone'=>'Asia/Tehran','revision'=>1,'summary_id'=>'88:'.$device.':'.$today,'schema_version'=>1,'intervals'=>[['kind'=>'app_active','type'=>'app_foreground','start_ms'=>$from,'end_ms'=>$to,'start_at'=>$fromIso,'end_at'=>$toIso,'duration_seconds'=>$duration,'confidence'=>'observed'],['kind'=>'internet','type'=>'network_online','start_ms'=>$from,'end_ms'=>$to,'start_at'=>$fromIso,'end_at'=>$toIso,'duration_seconds'=>$duration,'confidence'=>'observed']],'summary'=>['app_foreground_seconds'=>$duration,'network_online_seconds'=>$duration],'transitions'=>['app_active'=>2,'internet'=>2],'protected_window_skips'=>2];
  $auth=['id'=>88,'device_id'=>$device,'device_type'=>'android'];
  expectHttp(fn()=>DailyTelemetry::ingest(['id'=>88,'device_id'=>'different-device','device_type'=>'android'],$daily),403,'Daily summary must match the authenticated device');
  $accepted=DailyTelemetry::ingest($auth,$daily);
  expect($accepted['ok']===true&&$accepted['revision']===1,'Daily summary insert failed');
  $stored=Db::one('SELECT device_id,local_date,revision,interval_count,payload_hash FROM user_activity_daily_summaries WHERE user_id=88 AND device_id=? AND local_date=?',[$device,$today]);
  $storedPayload=json_decode((string)Db::one('SELECT summary_json FROM user_activity_daily_summaries WHERE user_id=88 AND device_id=? AND local_date=?',[$device,$today])['summary_json'],true);
  expect($stored['interval_count']===1&&count($storedPayload['intervals'])===1&&$storedPayload['intervals'][0]['kind']==='app_active','Server must remove categories disabled by current telemetry policy');
  expect(!array_key_exists('network_online_seconds',$storedPayload['summary'])&&!array_key_exists('internet',$storedPayload['transitions']),'Server must strip disabled summary metrics and transition counters');
  expect($stored&&$stored['device_id']===$device&&(int)$stored['interval_count']===1,'Device-scoped summary schema was not written');
  $same=DailyTelemetry::ingest($auth,$daily);
  expect($same['idempotent']===true,'Repeated daily summary must be idempotent');
  $daily['revision']=2;$daily['intervals'][0]['end_ms']=$now;$daily['intervals'][0]['end_at']=(new DateTimeImmutable('@'.intdiv($now,1000)))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d\TH:i:sP');$daily['intervals'][0]['duration_seconds']=intdiv($now,1000)-intdiv($from,1000);$daily['summary']['app_foreground_seconds']=$daily['intervals'][0]['duration_seconds'];
  $updated=DailyTelemetry::ingest($auth,$daily);
  expect($updated['revision']===2&&!$updated['stale'],'Higher summary revision did not replace prior data');
  $daily['revision']=1;
  $stale=DailyTelemetry::ingest($auth,$daily);
  expect($stale['stale']===true,'Older summary revision must not overwrite data');
  expect((int)Db::one("SELECT metric_value FROM radio_v2_metrics_minute WHERE metric_name='protected_window_skip_total'")['metric_value']===4,'Protected window telemetry aggregation failed');

  $admin1=['id'=>1,'is_admin'=>1];$admin2=['id'=>2,'is_admin'=>1];
  expectHttp(fn()=>MobileConfigAdmin::draft($admin1,['key'=>'receipt.audit_days','value'=>365,'reason'=>'Legal gate test']),422,'365-day receipt audit requires legal review reference');
  $draft=MobileConfigAdmin::draft($admin1,['key'=>'protected_windows.margin_minutes','value'=>20,'reason'=>'Integration test change']);
  $proposalId=(int)$draft['id'];
  expect($draft['status']==='draft','Sensitive proposal was not created');
  $validation=MobileConfigAdmin::validateProposal($admin2,['id'=>$proposalId]);
  expect($validation['valid']===true,'Valid sensitive proposal failed validation');
  expectHttp(fn()=>MobileConfigAdmin::approve($admin1,['id'=>$proposalId]),403,'Proposer must not approve own proposal');
  MobileConfigAdmin::approve($admin2,['id'=>$proposalId],['reason'=>'Independent review']);
  expectHttp(fn()=>MobileConfigAdmin::publishProposal($admin1,['id'=>$proposalId]),403,'Proposer must not publish the proposal');
  $published=MobileConfigAdmin::publishProposal($admin2,['id'=>$proposalId]);
  expect($published['status']==='published'&&$published['version']===2,'Approved proposal did not publish');
  $value=Db::one("SELECT config_value FROM mobile_config WHERE config_key='protected_windows.margin_minutes'");
  expect((int)json_decode($value['config_value'],true)===20,'Published sensitive value mismatch');
  $rolled=MobileConfigAdmin::rollbackProposal($admin1,['id'=>$proposalId],['reason'=>'Integration rollback']);
  expect($rolled['status']==='rolled_back'&&$rolled['version']===3,'Sensitive rollback failed');
  $value=Db::one("SELECT config_value FROM mobile_config WHERE config_key='protected_windows.margin_minutes'");
  expect((int)json_decode($value['config_value'],true)===15,'Rollback did not restore prior value');

  $draft2=MobileConfigAdmin::draft($admin1,['key'=>'receipt.audit_days','value'=>365,'reason'=>'Legal review reference integration test','legal_review_reference'=>'LEGAL-REVIEW-123']);
  MobileConfigAdmin::reject($admin2,['id'=>(int)$draft2['id']],['reason'=>'Rejected by integration test']);
  $proposalRows=MobileConfigAdmin::proposals($admin1)['items'];
  expect(count($proposalRows)===2&&$proposalRows[0]['status']==='rejected','Reject lifecycle failed');
  expect($proposalRows[0]['legal_review_reference']==='LEGAL-REVIEW-123','Legal review reference was not persisted');

  $saved=MobileConfigAdmin::save($admin1,['key'=>'radio.poll_interval_min_sec','value'=>50,'expected_version'=>1,'reason'=>'Operational integration update']);
  expect($saved['published']===true&&$saved['version']===2,'Operational config update failed');
  $removed=MobileConfigAdmin::remove($admin1,['key'=>'radio.poll_trigger_debounce_sec'],['expected_version'=>1,'reason'=>'Operational integration delete']);
  expect($removed['deleted']===true,'Operational config delete failed');

  $limits1=Db::one('SELECT changes_count,publishes_count FROM mobile_config_admin_limits WHERE actor_id=1 AND limit_day=CURRENT_DATE');
  $limits2=Db::one('SELECT changes_count,publishes_count FROM mobile_config_admin_limits WHERE actor_id=2 AND limit_day=CURRENT_DATE');
  expect((int)$limits1['changes_count']===4&&(int)$limits1['publishes_count']===2,'Proposer/direct-change rate limits were counted incorrectly');
  expect((int)$limits2['changes_count']===0&&(int)$limits2['publishes_count']===1,'Sensitive publication must not double-count changes');
  expect((int)Db::one('SELECT COUNT(*) AS n FROM notifications')['n']===6,'Sensitive lifecycle notifications were not persisted');
  $audit=MobileConfigAdmin::audit($admin1)['items'];
  $actions=array_column($audit,'action');
  foreach(['create','approve','publish','rollback','reject','delete'] as $action)
    expect(in_array($action,$actions,true),'Missing audit action '.$action);


  Db::run("UPDATE mobile_config_admin_limits SET changes_count=10 WHERE actor_id=1 AND limit_day=CURRENT_DATE");
  expectHttp(fn()=>MobileConfigAdmin::save($admin1,['key'=>'radio.poll_interval_max_sec','value'=>70,'expected_version'=>1,'reason'=>'Change limit boundary']),429,'Daily change limit must reject the 11th change');

  $limitDraft=MobileConfigAdmin::draft($admin2,['key'=>'protected_windows.margin_minutes','value'=>25,'reason'=>'Publish limit boundary']);
  MobileConfigAdmin::approve($admin1,['id'=>(int)$limitDraft['id']],['reason'=>'Independent review']);
  Db::run("UPDATE mobile_config_admin_limits SET publishes_count=5 WHERE actor_id=1 AND limit_day=CURRENT_DATE");
  expectHttp(fn()=>MobileConfigAdmin::publishProposal($admin1,['id'=>(int)$limitDraft['id']]),429,'Daily publish limit must reject the 6th publication');

  runSqlFile($pdo,$root.'/migrations/down/20261229_radio_v2_summary_identity.down.sql');
  runSqlFile($pdo,$root.'/migrations/down/20261227_mobile_config_legal_review_reference.down.sql');
  runSqlFile($pdo,$root.'/migrations/down/20261226_radio_v2_pipeline.down.sql');
  runSqlFile($pdo,$root.'/migrations/down/20261225_radio_v2_config.down.sql');
  foreach(['mobile_config_proposals','mobile_config_admin_limits','mobile_config_audit','mobile_config'] as $table)
    expect(!tableExists($pdo,$table),'Rollback did not drop '.$table);
  echo "PASS Radio v2 MySQL migration, Dual Approval lifecycle, notifications, rate limits and rollback integration\n";
} finally {
  foreach($tables as $table)$pdo->exec('DROP TABLE IF EXISTS `'.$table.'`');
}
