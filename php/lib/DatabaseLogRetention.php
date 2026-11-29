<?php
/** Bounded retention for raw logs only. No business records or replay receipts. */
final class DatabaseLogRetention {
    private const POLICIES = [
        'location_pings' => ['captured_at',30,'1=1'],
        'vpn_events' => ['created_at',30,'1=1'],
        'station_exits' => ['exited_at',30,'1=1'],
        'user_activity' => ['at',30,'1=1'],
        'mobile_device_health' => ['captured_at',7,"NOT EXISTS (SELECT 1 FROM mobile_device_health_latest l WHERE l.user_id=mobile_device_health.user_id AND l.device_key=mobile_device_health.device_key AND l.health_id=mobile_device_health.id)"],
        'activity_logs' => ['created_at',30,"(event='api_action' AND CASE WHEN JSON_VALID(meta) THEN JSON_UNQUOTE(JSON_EXTRACT(meta,'$.route')) END IN ('/api/activity/telemetry','/api/activity/device-health','/api/locations','/api/activity/vpn-status')) OR (event IN ('online','offline','gps_on','gps_off','internet_off','internet_on','heartbeat','session_start','session_end','app_foreground','app_background','bill_pay_click') AND CASE WHEN JSON_VALID(meta) THEN JSON_UNQUOTE(JSON_EXTRACT(meta,'$.offline')) END='true')"],
        // Only generated, time-bearing routine identities can be expired.
        // Older/unknown UUID formats and business operations remain protected.
        'api_client_requests_v2' => ['created_at',31,"BINARY method=BINARY 'POST' AND BINARY path IN ('/api/locations','/api/activity/telemetry','/api/activity/device-health','/api/activity/vpn-status') AND client_uuid REGEXP '^q_[0-9a-z]{7,11}_[0-9a-z]{1,16}
        'offline_sync_logs' => ['created_at',31,"BINARY source_path IN ('/locations','/api/locations') AND client_uuid REGEXP '^q_[0-9a-z]{7,11}_[0-9a-z]{1,16} AND status IN ('processed','duplicate') AND processed_at < DATE_SUB(NOW(),INTERVAL 31 DAY) AND NOT EXISTS (SELECT 1 FROM offline_sync_audit a WHERE a.offline_sync_id=offline_sync_logs.id)"],
    ];
    private static function rows(PDO $db,string $sql,array $args=[]): array {
        $s=$db->prepare($sql); $s->execute($args); return $s->fetchAll(PDO::FETCH_ASSOC);
    }
    private static function scalar(PDO $db,string $sql,array $args=[]){
        $s=$db->prepare($sql); $s->execute($args); return $s->fetchColumn();
    }
    private static function validate(PDO $db,string $table,string $date): void {
        $engine=self::scalar($db,"SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table]);
        if(strtolower((string)$engine)!=='innodb')throw new RuntimeException('missing_or_nontransactional_table');
        $pk=self::rows($db,"SELECT COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME='PRIMARY' ORDER BY SEQ_IN_INDEX",[$table]);
        if(array_column($pk,'COLUMN_NAME')!==['id'])throw new RuntimeException('unsupported_primary_key');
        $cols=self::rows($db,"SELECT COLUMN_NAME,DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table]);
        $types=array_column($cols,'DATA_TYPE','COLUMN_NAME');
        if(!in_array($types['id']??'', ['bigint','int','mediumint','smallint'],true)||!in_array($types[$date]??'', ['datetime','timestamp','date'],true))throw new RuntimeException('unsupported_columns');
        if(self::scalar($db,"SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE WHERE REFERENCED_TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME=?",[$table])>0)throw new RuntimeException('referenced_table');
        if(self::scalar($db,"SELECT COUNT(*) FROM information_schema.TRIGGERS WHERE EVENT_OBJECT_SCHEMA=DATABASE() AND EVENT_OBJECT_TABLE=? AND EVENT_MANIPULATION='DELETE'",[$table])>0)throw new RuntimeException('delete_trigger_present');
        if($table==='mobile_device_health'){
            $columns=self::rows($db,"SELECT COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='mobile_device_health_latest' AND INDEX_NAME='PRIMARY' ORDER BY SEQ_IN_INDEX");
            if(array_column($columns,'COLUMN_NAME')!==['user_id','device_key'])throw new RuntimeException('latest_device_key_missing');
        }
    }
    /** Preview never writes. Each committed batch advances a durable cursor;
     * no unbounded date scan, OFFSET, cascades, TRUNCATE or table rebuilding. */
    public static function run(PDO $db,bool $apply=false,int $batch=500,int $rounds=4,?string $only=null,bool $receiptGuardVerified=false):array {
        if($db->inTransaction())throw new RuntimeException('transaction_already_active');
        if($only!==null&&!isset(self::POLICIES[$only]))throw new InvalidArgumentException('unknown_policy');
        $batch=max(1,min(2000,$batch)); $rounds=max(1,min(20,$rounds));
        $result=['ok'=>true,'mode'=>$apply?'apply':'preview','tables'=>[],'deleted_rows'=>0,'physical_space_reclaimed'=>null];
        $lock='khatyar.retention.v2';
        if((int)self::scalar($db,'SELECT GET_LOCK(?,0)',[$lock])!==1)return ['ok'=>false,'error'=>'maintenance_busy','deleted_rows'=>0];
        try{
            $db->exec('SET SESSION innodb_lock_wait_timeout=3');
            $db->exec('SET SESSION lock_wait_timeout=3');
            $version=(string)self::scalar($db,'SELECT VERSION()');
            if(stripos($version,'MariaDB')!==false)$db->exec('SET SESSION max_statement_time=5');
            else $db->exec('SET SESSION max_execution_time=5000');
            $engine=self::scalar($db,"SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='app_settings'");
            if(strtolower((string)$engine)!=='innodb')throw new RuntimeException('transactional_cursor_store_required');
            $deadline=microtime(true)+18;
            $keyColumn=chr(96).'key'.chr(96);
            foreach(self::POLICIES as $table=>[$date,$days,$extra]){
                if($only!==null&&$only!==$table)continue;
                if(in_array($table,['api_client_requests_v2','offline_sync_logs'],true)&&!$receiptGuardVerified){
                    $result['tables'][$table]=['skipped'=>'deployed_expiry_guard_not_verified'];
                    continue;
                }
                $item=['days'=>$days,'scanned'=>0,'eligible'=>0,'deleted'=>0,'sweep_complete'=>false];
                try{
                    self::validate($db,$table,$date);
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
        }finally{self::scalar($db,'SELECT RELEASE_LOCK(?)',[$lock]);}
    }
}
 AND CAST(CONV(SUBSTRING_INDEX(SUBSTRING(client_uuid,3),'_',1),36,10) AS UNSIGNED) BETWEEN 1 AND UNIX_TIMESTAMP(DATE_SUB(NOW(),INTERVAL 31 DAY))*1000-1 AND status_code BETWEEN 200 AND 299 AND completed_at < DATE_SUB(NOW(),INTERVAL 31 DAY)"],
    ];
    private static function rows(PDO $db,string $sql,array $args=[]): array {
        $s=$db->prepare($sql); $s->execute($args); return $s->fetchAll(PDO::FETCH_ASSOC);
    }
    private static function scalar(PDO $db,string $sql,array $args=[]){
        $s=$db->prepare($sql); $s->execute($args); return $s->fetchColumn();
    }
    private static function validate(PDO $db,string $table,string $date): void {
        $engine=self::scalar($db,"SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table]);
        if(strtolower((string)$engine)!=='innodb')throw new RuntimeException('missing_or_nontransactional_table');
        $pk=self::rows($db,"SELECT COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME='PRIMARY' ORDER BY SEQ_IN_INDEX",[$table]);
        if(array_column($pk,'COLUMN_NAME')!==['id'])throw new RuntimeException('unsupported_primary_key');
        $cols=self::rows($db,"SELECT COLUMN_NAME,DATA_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?",[$table]);
        $types=array_column($cols,'DATA_TYPE','COLUMN_NAME');
        if(!in_array($types['id']??'', ['bigint','int','mediumint','smallint'],true)||!in_array($types[$date]??'', ['datetime','timestamp','date'],true))throw new RuntimeException('unsupported_columns');
        if(self::scalar($db,"SELECT COUNT(*) FROM information_schema.KEY_COLUMN_USAGE WHERE REFERENCED_TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME=?",[$table])>0)throw new RuntimeException('referenced_table');
        if(self::scalar($db,"SELECT COUNT(*) FROM information_schema.TRIGGERS WHERE EVENT_OBJECT_SCHEMA=DATABASE() AND EVENT_OBJECT_TABLE=? AND EVENT_MANIPULATION='DELETE'",[$table])>0)throw new RuntimeException('delete_trigger_present');
        if($table==='mobile_device_health'){
            $columns=self::rows($db,"SELECT COLUMN_NAME FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='mobile_device_health_latest' AND INDEX_NAME='PRIMARY' ORDER BY SEQ_IN_INDEX");
            if(array_column($columns,'COLUMN_NAME')!==['user_id','device_key'])throw new RuntimeException('latest_device_key_missing');
        }
    }
    /** Preview never writes. Each committed batch advances a durable cursor;
     * no unbounded date scan, OFFSET, cascades, TRUNCATE or table rebuilding. */
    public static function run(PDO $db,bool $apply=false,int $batch=500,int $rounds=4,?string $only=null):array {
        if($db->inTransaction())throw new RuntimeException('transaction_already_active');
        if($only!==null&&!isset(self::POLICIES[$only]))throw new InvalidArgumentException('unknown_policy');
        $batch=max(1,min(2000,$batch)); $rounds=max(1,min(20,$rounds));
        $result=['ok'=>true,'mode'=>$apply?'apply':'preview','tables'=>[],'deleted_rows'=>0,'physical_space_reclaimed'=>null];
        $lock='khatyar.retention.v2';
        if((int)self::scalar($db,'SELECT GET_LOCK(?,0)',[$lock])!==1)return ['ok'=>false,'error'=>'maintenance_busy','deleted_rows'=>0];
        try{
            $db->exec('SET SESSION innodb_lock_wait_timeout=3');
            $db->exec('SET SESSION lock_wait_timeout=3');
            $version=(string)self::scalar($db,'SELECT VERSION()');
            if(stripos($version,'MariaDB')!==false)$db->exec('SET SESSION max_statement_time=5');
            else $db->exec('SET SESSION max_execution_time=5000');
            $engine=self::scalar($db,"SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='app_settings'");
            if(strtolower((string)$engine)!=='innodb')throw new RuntimeException('transactional_cursor_store_required');
            $deadline=microtime(true)+18;
            $keyColumn=chr(96).'key'.chr(96);
            foreach(self::POLICIES as $table=>[$date,$days,$extra]){
                if($only!==null&&$only!==$table)continue;
                $item=['days'=>$days,'scanned'=>0,'eligible'=>0,'deleted'=>0,'sweep_complete'=>false];
                try{
                    self::validate($db,$table,$date);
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
        }finally{self::scalar($db,'SELECT RELEASE_LOCK(?)',[$lock]);}
    }
}
