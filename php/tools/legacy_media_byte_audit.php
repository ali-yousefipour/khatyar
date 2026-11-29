<?php
/** Read-only resumable image-content audit. Checkpoint contains only schema
 * identifiers, keyset cursors and counters; no actual rows/images are logged.
 * Each page is limited by primary-key count AND bytes read into PHP. */
final class LegacyMediaByteAudit {
  private const KEYS=['rows_scanned','nonempty_rows','cell_bytes','images','base64_images','base64_bytes','image_source_bytes','binary_images','json_images','unverified','oversize_rows','changed_rows'];
  private const MAX_CELL=18874368;
  private const PAGE_BYTES=8388608;
  private static function q(string $n):string{
    if(!preg_match('/^[A-Za-z0-9_]+$/D',$n))throw new RuntimeException('invalid_identifier');
    return chr(96).$n.chr(96);
  }
  private static function rows(PDO $db,string $sql,array $args=[]):array{
    $st=$db->prepare($sql);$st->execute($args);return $st->fetchAll(PDO::FETCH_ASSOC);
  }
  public static function catalog(PDO $db):array{
    $meta=self::rows($db,"SELECT c.TABLE_NAME,c.COLUMN_NAME,c.DATA_TYPE,c.COLUMN_KEY FROM information_schema.COLUMNS c JOIN information_schema.TABLES t ON t.TABLE_SCHEMA=c.TABLE_SCHEMA AND t.TABLE_NAME=c.TABLE_NAME WHERE c.TABLE_SCHEMA=DATABASE() AND t.TABLE_TYPE='BASE TABLE' ORDER BY c.TABLE_NAME,c.ORDINAL_POSITION");
    $pk=[];$out=[];
    foreach($meta as $r)if($r['COLUMN_KEY']==='PRI')$pk[$r['TABLE_NAME']][]=$r;
    $first=['reports.attachment_data','notices.attachment_data','messages.attachment_data','checklist_submissions.photo_data','official_visits.photo_data','presence_checks.selfie','presence_checks.vehicles_photo','covert_selfies.photo_data','users.photo','form_submissions.answers','user_commitments.signature','offline_sync_logs.payload','api_client_requests_v2.response_json'];
    foreach($meta as $r){
      $t=$r['TABLE_NAME'];$c=$r['COLUMN_NAME'];$type=$r['DATA_TYPE'];$key=$t.'.'.$c;
      if(!preg_match('/^[A-Za-z0-9_]+$/D',$t)||!preg_match('/^[A-Za-z0-9_]+$/D',$c))continue;
      $rank=array_search($key,$first,true);
      $large=in_array($type,['json','text','mediumtext','longtext','tinytext','blob','tinyblob','mediumblob','longblob'],true);
      $named=in_array($type,['varchar','char','binary','varbinary'],true)&&preg_match('/(?:image|photo|selfie|signature|attachment|payload|answers|base64|picture|document)/i',$c)&&!preg_match('/(?:_path|_url|_name|_id|_type|_mime|_hash)$/i',$c);
      if($rank===false&&!$large&&!$named)continue;
      if($rank!==false&&!$large&&!$named&&!in_array($type,['varchar','char','binary','varbinary'],true))continue;
      $keys=$pk[$t]??[];
      $id=count($keys)===1&&in_array($keys[0]['DATA_TYPE'],['tinyint','smallint','mediumint','int','bigint'],true)&&preg_match('/^[A-Za-z0-9_]+$/D',$keys[0]['COLUMN_NAME'])?$keys[0]['COLUMN_NAME']:null;
      $out[$key]=['table'=>$t,'column'=>$c,'type'=>$type,'pk'=>$id,'rank'=>$rank===false?100:$rank];
    }
    uasort($out,fn($a,$b)=>[$a['rank'],$a['table'],$a['column']]<=>[$b['rank'],$b['table'],$b['column']]);
    return $out;
  }
  private static function initial(array $column):array {
    return ['cursor'=>null,'high'=>null,'started'=>false,'complete'=>false,'unsupported'=>$column['pk']===null]+array_fill_keys(self::KEYS,0);
  }
  /** Read one finite prefix; nonempty data only. Match original length on
   * the second read so changed or oversized cells are counted as unresolved. */
  public static function page(PDO $db,array $column,array $s,float $deadline,int $maxRows=250):array{
    if($s['complete']||$s['unsupported'])return $s;
    $t=self::q($column['table']);$id=self::q($column['pk']);$c=self::q($column['column']);
    if(!$s['started']){
      $r=self::rows($db,"SELECT $id AS hi FROM $t ORDER BY $id DESC LIMIT 1");
      $s['started']=true;
      if(!$r){$s['complete']=true;return $s;}
      $s['high']=(string)$r[0]['hi'];
    }
    $where="$id<=?";$args=[$s['high']];
    if($s['cursor']!==null){$where.=" AND $id>?";$args[]=$s['cursor'];}
    $maxRows=max(1,min(500,$maxRows));
    $rows=self::rows($db,"SELECT $id AS rid,COALESCE(OCTET_LENGTH($c),0) AS n FROM $t WHERE $where ORDER BY $id LIMIT ".($maxRows+1),$args);
    if(!$rows){$s['complete']=true;return $s;}
    $selected=[];$read=[];$bytes=0;
    foreach(array_slice($rows,0,$maxRows) as $row){
      if(microtime(true)>$deadline)break;
      $n=(int)$row['n'];$rid=(string)$row['rid'];
      if($n>=32&&$n<=self::MAX_CELL){
        if($read&&(count($read)>=30||$bytes+$n>self::PAGE_BYTES))break;
        $read[$rid]=$n;$bytes+=$n;
      }
      $selected[]=$row;
    }
    $values=[];
    if($read){
      $terms=[];$params=[];
      foreach($read as $rid=>$n){$terms[]="($id=? AND OCTET_LENGTH($c)=?)";array_push($params,(string)$rid,$n);}
      foreach(self::rows($db,"SELECT $id AS rid,$c AS payload FROM $t WHERE ".implode(' OR ',$terms),$params) as $row)$values[(string)$row['rid']]=$row['payload'];
    }
    $processed=0;
    foreach($selected as $row){
      if(microtime(true)>$deadline)break;
      $rid=(string)$row['rid'];$n=(int)$row['n'];
      $s['cursor']=$rid;$s['rows_scanned']++;$s['cell_bytes']+=$n;$processed++;
      if($n)$s['nonempty_rows']++;
      if($n>self::MAX_CELL){$s['oversize_rows']++;continue;}
      if($n<32)continue;
      $value=$values[$rid]??null;
      if(!is_string($value)||strlen($value)!==$n){$s['changed_rows']++;continue;}
      $stats=LegacyImageMigration::auditValue($value);
      foreach($stats as $k=>$v)if(in_array($k,self::KEYS,true))$s[$k]+=$v;
    }
    if($processed===count($rows))$s['complete']=true;
    return $s;
  }
  public static function run(PDO $db,string $privateRoot,int $seconds=12,int $maxPages=8):array{
    $root=realpath($privateRoot);
    if(!$root||!is_dir($root)||is_link($privateRoot))throw new RuntimeException('audit_private_root');
    $dir=$root.'/legacy-media-byte-audit';
    if(is_link($dir)||(!is_dir($dir)&&!@mkdir($dir,0700))||realpath($dir)!==$dir)throw new RuntimeException('audit_private_directory');
    if(!@chmod($dir,0700))throw new RuntimeException('audit_directory_permissions');
    $lockPath=$dir.'/scan.lock';
    if(is_link($lockPath))throw new RuntimeException('audit_lock_symlink');
    $lock=fopen($lockPath,'c');
    if(!$lock)throw new RuntimeException('audit_lock_unavailable');
    @chmod($lockPath,0600);
    if(!flock($lock,LOCK_EX|LOCK_NB)){fclose($lock);return ['ok'=>false,'error'=>'audit_busy'];}
    try{
      $deadline=microtime(true)+max(2,min(15,$seconds));
      $catalog=self::catalog($db);
      $fingerprint=hash('sha256',json_encode($catalog,JSON_THROW_ON_ERROR));
      $file=$dir.'/checkpoint.json';
      if(is_link($file))throw new RuntimeException('audit_checkpoint_symlink');
      $state=is_file($file)?json_decode((string)file_get_contents($file),true,32,JSON_THROW_ON_ERROR):null;
      if(!is_array($state)||($state['version']??null)!==1||($state['catalog_hash']??null)!==$fingerprint){
        $state=['version'=>1,'scan_id'=>bin2hex(random_bytes(8)),'started_at'=>gmdate('c'),'catalog_hash'=>$fingerprint,'next'=>0,'columns'=>[]];
        foreach($catalog as $k=>$col)$state['columns'][$k]=self::initial($col);
      }
      $names=array_keys($catalog);$count=count($names);$pages=0;$errors=[];
      // Finish the high-priority known media columns first, round-robin
      // within that group so an old large log cannot starve other sections.
      $primary=array_values(array_filter($names,fn($k)=>$catalog[$k]['rank']<11&&!$state['columns'][$k]['complete']&&!$state['columns'][$k]['unsupported']));
      $active=$primary?:array_values(array_filter($names,fn($k)=>!$state['columns'][$k]['complete']&&!$state['columns'][$k]['unsupported']));
      $visited=[];
      while($active&&$pages<max(1,min(15,$maxPages))&&microtime(true)<$deadline-0.5){
        $i=$state['next']%count($active);$key=$active[$i];$state['next']++;$pages++;
        if(isset($visited[$key])&&count($visited)>=count($active))break;
        $visited[$key]=true;
        try{$state['columns'][$key]=self::page($db,$catalog[$key],$state['columns'][$key],$deadline);}
        catch(Throwable $e){$errors[]=['column'=>$key,'type'=>get_class($e),'driver_code'=>$e instanceof PDOException?(int)($e->errorInfo[1]??0):null];break;}
      }
      $state['updated_at']=gmdate('c');
      $tmp=$dir.'/.checkpoint-'.bin2hex(random_bytes(8));$fp=fopen($tmp,'xb');
      if(!$fp)throw new RuntimeException('audit_checkpoint_create');
      try{
        $json=json_encode($state,JSON_THROW_ON_ERROR);$n=fwrite($fp,$json);
        if($n!==strlen($json)||!fflush($fp)||(function_exists('fsync')&&!fsync($fp)))throw new RuntimeException('audit_checkpoint_write');
        fclose($fp);$fp=null;
        if(!chmod($tmp,0600)||!rename($tmp,$file))throw new RuntimeException('audit_checkpoint_publish');
      }finally{if(is_resource($fp))fclose($fp);if(is_file($tmp))@unlink($tmp);}
      $totals=array_fill_keys(self::KEYS,0);$done=0;$unsupported=0;$details=[];
      foreach($state['columns'] as $k=>$s){
        foreach(self::KEYS as $f)$totals[$f]+=$s[$f];
        if($s['complete'])$done++;
        if($s['unsupported'])$unsupported++;
        if($s['started']||$s['unsupported']){
          $detail=['column'=>$k,'complete'=>$s['complete'],'unsupported'=>$s['unsupported']];
          foreach(self::KEYS as $f)$detail[$f]=$s[$f];
          $details[]=$detail;
        }
      }
      usort($details,fn($a,$b)=>$b['base64_bytes']<=>$a['base64_bytes']);
      return ['ok'=>!$errors,'scan_id'=>$state['scan_id'],'started_at'=>$state['started_at'],'updated_at'=>$state['updated_at'],'scope'=>'all text/blob/json and image-named scalar columns; single integer PK required','live_scan_not_snapshot'=>true,'column_count'=>$count,'complete_columns'=>$done,'unsupported_columns'=>$unsupported,'scan_complete'=>$done===$count,'supported_scan_complete'=>$done+$unsupported===$count,'unresolved_rows'=>$totals['oversize_rows']+$totals['changed_rows']+$totals['unverified'],'pages_this_run'=>$pages,'totals'=>$totals,'columns'=>array_slice($details,0,80),'errors'=>$errors];
    }finally{flock($lock,LOCK_UN);fclose($lock);}
  }
}
