<?php
/** Optional additive indexes. Called only by the authenticated deployment installer.
 * Never issue DDL on API traffic; never downgrade to a blocking COPY operation.
 */
final class OperationalQueryIndexes {
  public const TARGETS=[
    ['attendances','idx_att_line_created_driver',['line_id','created_at','driver_id']],
    ['notifications','idx_notifications_user_read',['user_id','is_read']],
    ['notifications','idx_notifications_user_created',['user_id','created_at']],
    ['notices','idx_notices_user_created',['user_id','created_at']],
    ['checklist_submissions','idx_checklist_user_created',['user_id','created_at']],
    ['message_recipients','idx_mr_user_read',['user_id','read_at']],
    ['bills','idx_bills_driver_lookup',['driver_id']],
    ['bills','idx_bills_national_lookup',['national_id']],
  ];
  private static function indexes(PDO $pdo,string $table): array {
    $stmt=$pdo->prepare("SELECT INDEX_NAME,SEQ_IN_INDEX,COLUMN_NAME,SUB_PART,INDEX_TYPE
      FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? ORDER BY INDEX_NAME,SEQ_IN_INDEX");
    $stmt->execute([$table]);$out=[];
    foreach($stmt->fetchAll(PDO::FETCH_ASSOC) as $r){
      $out[$r['INDEX_NAME']][(int)$r['SEQ_IN_INDEX']-1]=$r['SUB_PART']===null&&$r['INDEX_TYPE']==='BTREE'?$r['COLUMN_NAME']:null;
    }
    return $out;
  }
  public static function hasPrefix(array $indexes,array $columns): bool {
    foreach($indexes as $prefix){
      foreach($columns as $i=>$col)if(($prefix[$i]??null)!==$col)continue 2;
      return true;
    }
    return false;
  }
  public static function install(PDO $pdo,int $budget=2): array {
    if($pdo->inTransaction())throw new LogicException('Index migration must run outside a transaction');
    $budget=max(0,min(2,$budget));
    $out=[];
    $old=(int)$pdo->query('SELECT @@SESSION.lock_wait_timeout')->fetchColumn();
    $pdo->exec('SET SESSION lock_wait_timeout=3');
    try{
      foreach(self::TARGETS as [$table,$name,$cols]){
        $indexes=self::indexes($pdo,$table);
        if(self::hasPrefix($indexes,$cols)){$out[$name]='present';continue;}
        if(isset($indexes[$name])){$out[$name]='deferred_name_conflict';continue;}
        $q=$pdo->prepare("SELECT ENGINE,TABLE_ROWS,DATA_LENGTH,INDEX_LENGTH FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?");
        $q->execute([$table]);$t=$q->fetch(PDO::FETCH_ASSOC);
        if(!$t||strtoupper((string)$t['ENGINE'])!=='INNODB'){$out[$name]='deferred_engine';continue;}
        // Shared host: large builds require a separately reviewed maintenance window.
        if($t['TABLE_ROWS']===null||(int)$t['TABLE_ROWS']>250000||(int)$t['DATA_LENGTH']+(int)$t['INDEX_LENGTH']>67108864){$out[$name]='deferred_size';continue;}
        if($budget===0){$out[$name]='deferred_budget';continue;}
        $cap=(int)$pdo->query('SELECT @@GLOBAL.max_user_connections')->fetchColumn();
        $active=(int)$pdo->query("SELECT COUNT(*) FROM information_schema.PROCESSLIST WHERE USER=SUBSTRING_INDEX(CURRENT_USER(),'@',1)")->fetchColumn();
        if($active>max(1,min(10,$cap>0?(int)floor($cap/2):10))){$out[$name]='deferred_capacity';continue;}
        $budget--;
        try{
          $pdo->exec("ALTER TABLE `$table` ADD INDEX `$name` (".implode(',',array_map(static fn($c)=>"`$c`",$cols))."), ALGORITHM=INPLACE, LOCK=NONE");
          $out[$name]=self::hasPrefix(self::indexes($pdo,$table),$cols)?'created_verified':'verification_failed';
        }catch(PDOException $e){
          $out[$name]='deferred_mysql_'.(int)($e->errorInfo[1]??0);
        }
      }
    }finally{$pdo->exec('SET SESSION lock_wait_timeout='.$old);}
    return $out;
  }
}
