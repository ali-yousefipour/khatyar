<?php
/** Bounded retention for raw logs only. Business and unresolved replay receipts are excluded. */
final class DatabaseLogRetention {
    private const POLICIES = [
        'location_pings' => ['captured_at',30,'1=1'],
        'vpn_events' => ['created_at',30,'1=1'],
        'station_exits' => ['exited_at',30,'1=1'],
        'user_activity' => ['at',30,'1=1'],
        'sms_log' => ['created_at',30,'1=1'],
        'mobile_error_logs' => ['created_at',30,'1=1'],
        'system_health_logs' => ['created_at',30,'1=1'],
        'system_health_checks' => ['checked_at',30,'1=1'],
        'attendance_reject_logs' => ['created_at',30,'1=1'],
        'attendance_recalculate_logs' => ['created_at',30,'1=1'],
        'shift_assignment_audit' => ['created_at',30,'1=1'],
        'bale_message_log' => ['created_at',30,'1=1'],
        'backup_log' => ['created_at',30,'1=1'],
        'report_audit' => ['created_at',30,'1=1'],
        'report_audit_logs' => ['created_at',30,'1=1'],
        'offline_sync_audit' => ['created_at',30,'1=1'],
        'login_ip_attempts' => ['created_at',30,'1=1'],
        'school_service_import_logs' => ['created_at',30,'1=1'],
        'mobile_activity_daily_summaries' => ['summary_date',30,'1=1'],
        'user_activity_daily_summaries' => ['local_date',30,'1=1'],
        'mobile_device_health' => ['captured_at',7,"NOT EXISTS (SELECT 1 FROM mobile_device_health_latest l WHERE l.user_id=mobile_device_health.user_id AND l.device_key=mobile_device_health.device_key AND l.health_id=mobile_device_health.id)"],
        'activity_logs' => ['created_at',30,"(event='api_action' AND (CASE WHEN JSON_VALID(meta) THEN JSON_UNQUOTE(JSON_EXTRACT(meta,'$.route')) END IN ('/api/activity/telemetry','/api/activity/device-health','/api/locations','/api/activity/vpn-status','/api/admin/roles','/api/admin/permissions','/api/admin/mobile-config/proposals','/api/admin/mobile-config/publish','/api/admin/mobile-config/rollback') OR CASE WHEN JSON_VALID(meta) THEN JSON_UNQUOTE(JSON_EXTRACT(meta,'$.route')) END LIKE '/api/admin/users/%' OR CASE WHEN JSON_VALID(meta) THEN JSON_UNQUOTE(JSON_EXTRACT(meta,'$.route')) END LIKE '/api/users/%/role' OR CASE WHEN JSON_VALID(meta) THEN JSON_UNQUOTE(JSON_EXTRACT(meta,'$.route')) END LIKE '/api/users/%/permissions')) OR (event IN ('online','offline','gps_on','gps_off','internet_off','internet_on','heartbeat','session_start','session_end','app_foreground','app_background') AND CASE WHEN JSON_VALID(meta) THEN JSON_UNQUOTE(JSON_EXTRACT(meta,'$.offline')) END='true')"],
        'notifications' => ['created_at',30,"CASE WHEN JSON_VALID(data) THEN JSON_UNQUOTE(JSON_EXTRACT(data,'$.type')) END IN ('station_exit','station_enter','vpn_on','gps_off','internet_off','attendance_checkin','attendance_checkout','daily_report')"],
        // Only successful, time-bearing periodic receipts may expire.
        'api_client_requests_v2' => ['created_at',31,"BINARY method=BINARY 'POST' AND BINARY path IN ('/api/locations','/api/activity/telemetry','/api/activity/device-health','/api/activity/vpn-status') AND client_uuid REGEXP '^q_[0-9a-z]{7,11}_[0-9a-z]{1,16}$' AND BINARY client_uuid=BINARY LOWER(client_uuid) AND BINARY LEFT(client_uuid,2)=BINARY 'q_' AND CAST(CONV(SUBSTRING_INDEX(SUBSTRING(client_uuid,3),'_',1),36,10) AS UNSIGNED) BETWEEN 1 AND UNIX_TIMESTAMP(DATE_SUB(NOW(),INTERVAL 31 DAY))*1000-1 AND status_code BETWEEN 200 AND 299 AND completed_at < DATE_SUB(NOW(),INTERVAL 31 DAY)"],
        'offline_sync_logs' => ['created_at',31,"BINARY source_path IN ('/locations','/api/locations') AND client_uuid REGEXP '^q_[0-9a-z]{7,11}_[0-9a-z]{1,16}$' AND BINARY client_uuid=BINARY LOWER(client_uuid) AND BINARY LEFT(client_uuid,2)=BINARY 'q_' AND CAST(CONV(SUBSTRING_INDEX(SUBSTRING(client_uuid,3),'_',1),36,10) AS UNSIGNED) BETWEEN 1 AND UNIX_TIMESTAMP(DATE_SUB(NOW(),INTERVAL 31 DAY))*1000-1 AND status IN ('processed','duplicate') AND processed_at < DATE_SUB(NOW(),INTERVAL 31 DAY) AND NOT EXISTS (SELECT 1 FROM offline_sync_audit a WHERE a.offline_sync_id=offline_sync_logs.id)"],
    ];
    private static function policies(PDO $db): array {
        $policies=self::POLICIES;
        $GLOBALS['KHATYAR_RETENTION_BATCH_LIMIT']=2000;$GLOBALS['KHATYAR_RETENTION_ROUND_LIMIT']=20;$GLOBALS['KHATYAR_RETENTION_BUDGET_SEC']=18;
        $keys=['location_pings'=>'retention.location_pings_days','vpn_events'=>'retention.vpn_events_days','station_exits'=>'retention.station_exits_days','user_activity'=>'retention.user_activity_days','mobile_activity_daily_summaries'=>'retention.daily_summary_days','user_activity_daily_summaries'=>'retention.daily_summary_days','mobile_device_health'=>'retention.mobile_device_health_days','activity_logs'=>'retention.activity_logs_days','notifications'=>'retention.default_days'];
        try{
            foreach(self::rows($db,"SELECT config_key,config_value FROM mobile_config WHERE config_key LIKE 'retention.%'") as $row){
                $key=(string)$row['config_key'];$value=json_decode((string)$row['config_value'],true);
                if($key==='retention.batch_size'&&is_int($value))$GLOBALS['KHATYAR_RETENTION_BATCH_LIMIT']=max(100,min(2000,$value));
                if($key==='retention.max_rounds'&&is_int($value))$GLOBALS['KHATYAR_RETENTION_ROUND_LIMIT']=max(1,min(20,$value));
                if($key==='retention.execution_budget_sec'&&is_int($value))$GLOBALS['KHATYAR_RETENTION_BUDGET_SEC']=max(5,min(18,$value));
                foreach($keys as $table=>$configKey)if($key===$configKey&&is_int($value)&&$value>=1&&$value<=365)$policies[$table][1]=$value;
            }
        }catch(Throwable $e){/* A not-yet-migrated installation keeps the reviewed defaults. */}
        return $policies;
    }
    /** Verify the existing isolated-restore manifest, database identity and dump digest. */
    public static function verifyBackup(PDO $db,string $manifestPath,?int $now=null): array {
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

    /** Read-only metadata; no full-table counts, BLOB reads or DDL. */
    public static function inventory(PDO $db): array {
        $tables=self::rows($db,"SELECT TABLE_NAME table_name,ENGINE engine,COALESCE(TABLE_ROWS,0) estimated_rows,COALESCE(DATA_LENGTH,0) data_bytes,COALESCE(INDEX_LENGTH,0) index_bytes,COALESCE(DATA_FREE,0) reported_free_bytes FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' ORDER BY COALESCE(DATA_LENGTH,0)+COALESCE(INDEX_LENGTH,0) DESC");
        $totals=['table_count'=>count($tables),'allocated_bytes'=>0,'data_bytes'=>0,'index_bytes'=>0];
        $policies=self::policies($db);
        foreach($tables as &$t){
            foreach(['estimated_rows','data_bytes','index_bytes','reported_free_bytes'] as $k)$t[$k]=(int)$t[$k];
            $t['allocated_bytes']=$t['data_bytes']+$t['index_bytes'];
            foreach(['allocated_bytes','data_bytes','index_bytes'] as $k)$totals[$k]+=$t[$k];
            $t['retention_policy']=isset($policies[$t['table_name']])?$policies[$t['table_name']][1]:null;
        }
        unset($t);
        $indexes=self::rows($db,"SELECT TABLE_NAME table_name,INDEX_NAME index_name,NON_UNIQUE non_unique,SEQ_IN_INDEX seq_in_index,COLUMN_NAME column_name,SUB_PART sub_part,INDEX_TYPE index_type,COLLATION collation FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() ORDER BY TABLE_NAME,INDEX_NAME,SEQ_IN_INDEX");
        $target=array_fill_keys(array_keys($policies),true);
        $indexes=array_values(array_filter($indexes,static fn($i)=>isset($target[$i['table_name']])));
        return ['ok'=>true,'approximate'=>true,'physical_space_reclaimed'=>null,'totals'=>$totals,'tables'=>$tables,'retention_indexes'=>$indexes];
    }
    private static function rows(PDO $db,string $sql,array $args=[]): array {
        $s=$db->prepare($sql); $s->execute($args); return $s->fetchAll(PDO::FETCH_ASSOC);
    }
    private static function scalar(PDO $db,string $sql,array $args=[]){
        $s=$db->prepare($sql); $s->execute($args); return $s->fetchColumn();
    }
    private static function hasIncomingForeignKeys(PDO $db,string $table): bool {
        return self::scalar($db,"SELECT 1 FROM information_schema.REFERENTIAL_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME=? LIMIT 1",[$table])!==false;
    }
    private static function validate(PDO $db,string $table,string $date): void {
        $engine=self::scalar($db,"SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table]);
        if(strtolower((string)$engine)!=='innodb')throw new RuntimeException('missing_or_nontransactional_table');
        $pk=self::rows($db,"SELECT COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME='PRIMARY' ORDER BY SEQ_IN_INDEX",[$table]);
        if($table==='mobile_activity_daily_summaries'){
            if(array_column($pk,'COLUMN_NAME')!==['user_id','summary_date'])throw new RuntimeException('unsupported_primary_key');
            $dateType=self::scalar($db,"SELECT DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?",[$table,$date]);
            if(!in_array($dateType,['date','datetime','timestamp'],true))throw new RuntimeException('unsupported_columns');
            if(self::hasIncomingForeignKeys($db,$table))throw new RuntimeException('referenced_table');
            if(self::scalar($db,"SELECT COUNT(*) FROM information_schema.TRIGGERS WHERE EVENT_OBJECT_SCHEMA=DATABASE() AND EVENT_OBJECT_TABLE=? AND EVENT_MANIPULATION='DELETE'",[$table])>0)throw new RuntimeException('delete_trigger_present');
            return;
        }
        if(array_column($pk,'COLUMN_NAME')!==['id'])throw new RuntimeException('unsupported_primary_key');
        $cols=self::rows($db,"SELECT COLUMN_NAME,DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table]);
        $types=array_column($cols,'DATA_TYPE','COLUMN_NAME');
        if(!in_array($types['id']??'', ['bigint','int','mediumint','smallint'],true)||!in_array($types[$date]??'', ['datetime','timestamp','date'],true))throw new RuntimeException('unsupported_columns');
        if(self::hasIncomingForeignKeys($db,$table))throw new RuntimeException('referenced_table');
        if(self::scalar($db,"SELECT COUNT(*) FROM information_schema.TRIGGERS WHERE EVENT_OBJECT_SCHEMA=DATABASE() AND EVENT_OBJECT_TABLE=? AND EVENT_MANIPULATION='DELETE'",[$table])>0)throw new RuntimeException('delete_trigger_present');
        if($table==='mobile_device_health'){
            $columns=self::rows($db,"SELECT COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='mobile_device_health_latest' AND INDEX_NAME='PRIMARY' ORDER BY SEQ_IN_INDEX");
            if(array_column($columns,'COLUMN_NAME')!==['user_id','device_key'])throw new RuntimeException('latest_device_key_missing');
        }
    }
    /** Preview never writes. Each committed batch advances a durable cursor;
     * no unbounded date scan, OFFSET, cascades, TRUNCATE or table rebuilding. */
    public static function run(PDO $db,bool $apply=false,int $batch=500,int $rounds=4,?string $only=null,bool $receiptGuardVerified=false,bool $backupVerified=false):array {
        if($db->inTransaction())throw new RuntimeException('transaction_already_active');
        $policies=self::policies($db);
        if($only!==null&&!isset($policies[$only]))throw new InvalidArgumentException('unknown_policy');
        $batch=max(1,min(2000,$batch,(int)($GLOBALS['KHATYAR_RETENTION_BATCH_LIMIT']??2000))); $rounds=max(1,min(20,$rounds,(int)($GLOBALS['KHATYAR_RETENTION_ROUND_LIMIT']??20)));
        $result=['ok'=>true,'mode'=>$apply?'apply':'preview','tables'=>[],'deleted_rows'=>0,'physical_space_reclaimed'=>null];
        $lock='khatyar.retention.v2';
        if((int)self::scalar($db,'SELECT GET_LOCK(?,0)',[$lock])!==1)return ['ok'=>false,'error'=>'maintenance_busy','deleted_rows'=>0];
        $started=microtime(true);$runId=null;
        $hasAudit=false;
        try{$hasAudit=(int)self::scalar($db,"SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='database_log_retention_runs'")>0;if($hasAudit){$s=$db->prepare("INSERT INTO database_log_retention_runs(started_at,status,table_name,backup_verified,runner) VALUES(NOW(),'running',?,?,?)");$s->execute([$only,$backupVerified?1:0,PHP_SAPI==='cli'?'cli':'http']);$runId=(int)$db->lastInsertId();}}catch(Throwable $e){$runId=null;}
        if($apply&&(!$hasAudit||!$runId)){self::scalar($db,'SELECT RELEASE_LOCK(?)',[$lock]);return ['ok'=>false,'error'=>'retention_audit_required','deleted_rows'=>0];}
        try{
            $db->exec('SET SESSION innodb_lock_wait_timeout=3');
            $db->exec('SET SESSION lock_wait_timeout=3');
            $version=(string)self::scalar($db,'SELECT VERSION()');
            if(stripos($version,'MariaDB')!==false)$db->exec('SET SESSION max_statement_time=5');
            else $db->exec('SET SESSION max_execution_time=5000');
            $engine=self::scalar($db,"SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='app_settings'");
            if(strtolower((string)$engine)!=='innodb')throw new RuntimeException('transactional_cursor_store_required');
            $deadline=microtime(true)+(int)($GLOBALS['KHATYAR_RETENTION_BUDGET_SEC']??18);
            $keyColumn=chr(96).'key'.chr(96);
            foreach($policies as $table=>[$date,$days,$extra]){
                if($only!==null&&$only!==$table)continue;
                if((int)self::scalar($db,"SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table])===0){$result['tables'][$table]=['days'=>$days,'skipped'=>'not_installed'];continue;}
                if(in_array($table,['api_client_requests_v2','offline_sync_logs'],true)&&!$receiptGuardVerified){
                    $result['tables'][$table]=['skipped'=>'deployed_expiry_guard_not_verified'];
                    continue;
                }
                $item=['days'=>$days,'scanned'=>0,'eligible'=>0,'deleted'=>0,'sweep_complete'=>false];
                try{
                    self::validate($db,$table,$date);
                    if(in_array($table,['mobile_activity_daily_summaries','user_activity_daily_summaries'],true)){
                        $legacy=$table==='mobile_activity_daily_summaries';$dateColumn=$legacy?'summary_date':'local_date';
                        $cutoff=(string)self::scalar($db,"SELECT DATE_SUB(CURRENT_DATE,INTERVAL $days DAY)");
                        for($i=0;$i<$rounds&&microtime(true)<$deadline;$i++){
                            $index=$legacy?' FORCE INDEX (idx_mobile_daily_summary_date)':'';
                            $page=self::rows($db,"SELECT user_id,$dateColumn FROM $table$index WHERE $dateColumn<? ORDER BY $dateColumn,user_id LIMIT ".$batch,[$cutoff]);
                            $count=count($page);$removed=0;
                            if($apply&&$count){$db->beginTransaction();try{$s=$db->prepare("DELETE FROM $table WHERE $dateColumn<? ORDER BY $dateColumn,user_id LIMIT ".$batch);$s->execute([$cutoff]);$removed=$s->rowCount();$db->commit();}catch(Throwable $e){if($db->inTransaction())$db->rollBack();throw $e;}}
                            $item['scanned']+=$count;$item['eligible']+=$count;$item['deleted']+=$removed;$result['deleted_rows']+=$removed;
                            if($count<$batch){$item['sweep_complete']=true;break;}
                            if(!$apply)break;
                        }
                        $result['tables'][$table]=$item;continue;
                    }
                    $key='db_log_retention_cursor_v1_'.$table;
                    $raw=self::scalar($db,"SELECT value FROM app_settings WHERE $keyColumn=?",[$key]);
                    $cursor=$raw===false?0:json_decode((string)$raw,true);
                    if(!is_int($cursor)||$cursor<0)throw new RuntimeException('invalid_cursor');
                    $cutoff=(string)self::scalar($db,"SELECT DATE_SUB(NOW(),INTERVAL $days DAY)");
                    $predicate="($date < ? AND ($extra))";
                    if($table==='user_activity')$predicate="($predicate OR (kind='heartbeat' AND at < DATE_SUB(NOW(),INTERVAL 7 DAY)))";
                    for($i=0;$i<$rounds && microtime(true)<$deadline;$i++){
                        if($apply)$db->beginTransaction();
                        $page=self::rows($db,"SELECT id, $predicate AS eligible FROM $table FORCE INDEX (PRIMARY) WHERE id>? ORDER BY id LIMIT $batch",[$cutoff,$cursor]);
                        $ids=[]; foreach($page as $r){if((int)$r['eligible']===1)$ids[]=(int)$r['id'];}
                        $next=count($page)<$batch?0:(int)$page[count($page)-1]['id'];
                        $removed=0;
                        if($apply){
                            if($ids){
                                $marks=implode(',',array_fill(0,count($ids),'?'));
                                $s=$db->prepare("DELETE FROM $table WHERE id IN ($marks) AND $predicate");
                                $s->execute(array_merge($ids,[$cutoff])); $removed=$s->rowCount();
                            }
                            $s=$db->prepare("INSERT INTO app_settings($keyColumn,value) VALUES(?,?) ON DUPLICATE KEY UPDATE value=VALUES(value)");
                            $s->execute([$key,json_encode($next,JSON_THROW_ON_ERROR)]);
                            $db->commit();
                        }
                        $item['scanned']+=count($page);$item['eligible']+=count($ids);$item['deleted']+=$removed;$result['deleted_rows']+=$removed;
                        $cursor=$next;
                        if($next===0){$item['sweep_complete']=true;break;}
                    }
                }catch(Throwable $e){
                    if($db->inTransaction())$db->rollBack();
                    $item['error']=$e instanceof PDOException?'database_error':(in_array($e->getMessage(),['missing_or_nontransactional_table','unsupported_primary_key','unsupported_columns','referenced_table','delete_trigger_present','latest_device_key_missing','invalid_cursor'],true)?$e->getMessage():'retention_error');
                    if($e instanceof PDOException)$item['driver_code']=(int)($e->errorInfo[1]??0);
                    $result['ok']=false;
                }
                $result['tables'][$table]=$item;
            }
            if(microtime(true)>=$deadline)$result['time_budget_reached']=true;
            return $result;
        }finally{
            if(empty($result['ok'])){try{require_once __DIR__.'/RadioV2Metrics.php';RadioV2Metrics::increment('retention_sweep_error_total');}catch(Throwable $ignored){}}
            if($runId){
                try{$duration=max(0,(int)round((microtime(true)-$started)*1000));$status=!empty($result['ok'])?'success':'failed';$error=!empty($result['ok'])?null:(string)($result['error']??'retention_error');self::scalar($db,'UPDATE database_log_retention_runs SET finished_at=NOW(),status=?,deleted_rows=?,duration_ms=?,error_code=? WHERE id=?',[$status,(int)($result['deleted_rows']??0),$duration,$error,$runId]);}catch(Throwable $ignored){}
            }
            self::scalar($db,'SELECT RELEASE_LOCK(?)',[$lock]);
        }
    }
}
