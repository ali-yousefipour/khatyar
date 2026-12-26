<?php
declare(strict_types=1);

/**
 * Rotate only the known web-root PHP error_log. Preserve the full log in a
 * private sibling directory, and expire only archives created by this class.
 * Never truncate an open log, inspect user media, or expose log contents.
 */
final class HostErrorLogRetention {
    private const ARCHIVE_PATTERN = '/^error_log-([0-9]{8}T[0-9]{6}Z)-[a-f0-9]{16}\.archive$/D';
    public static function run(string $webRoot, string $privateRoot, bool $apply=false, int $threshold=67108864, int $retentionDays=30): array {
        $out=['ok'=>false,'dry_run'=>!$apply,'active_bytes'=>0,'active_age_days'=>null,'active_after_bytes'=>null,'rotate_needed'=>false,'rotate_reason'=>null,'rotated_bytes'=>0,'archive_bytes'=>0,'archive_count'=>0,'expired_archives'=>0,'reclaimed_bytes'=>0,'tail_summary'=>[],'errors'=>[]];
        $lock=null;
        try {
            $web=realpath($webRoot);$home=realpath($privateRoot);
            if(!$web||!$home||$web===$home) throw new RuntimeException('invalid_roots');
            $homePrefix=rtrim($home,"/\\").DIRECTORY_SEPARATOR;
            if(!str_starts_with($web,$homePrefix)) throw new RuntimeException('invalid_roots');
            if($threshold<1||$retentionDays<1)throw new RuntimeException('invalid_policy');
            $dir=$homePrefix.'.khatyar-error-log-archive';
            $active=$web.DIRECTORY_SEPARATOR.'error_log';
            if(is_link($dir)||is_link($active))throw new RuntimeException('symlink_rejected');
            if(file_exists($dir)&&(!is_dir($dir)||realpath($dir)!==$dir))throw new RuntimeException('archive_not_private');
            if($apply){
                if(!is_dir($dir)&&!@mkdir($dir,0700))throw new RuntimeException('archive_create_failed');
                if(!@chmod($dir,0700))throw new RuntimeException('archive_permissions_failed');
                $protection=$dir.DIRECTORY_SEPARATOR.'.htaccess';
                if(is_link($protection))throw new RuntimeException('archive_protection_symlink');
                if(!is_file($protection)&&@file_put_contents($protection,"Require all denied\n",LOCK_EX)===false)throw new RuntimeException('archive_protection_failed');
                $lockPath=$dir.DIRECTORY_SEPARATOR.'.rotation.lock';
                if(is_link($lockPath))throw new RuntimeException('lock_symlink');
                $lock=@fopen($lockPath,'c+b');
                if(!$lock||!flock($lock,LOCK_EX|LOCK_NB))throw new RuntimeException('rotation_busy');
            }
            clearstatcache(true,$active);
            if(file_exists($active)){
                if(!is_file($active)||is_link($active))throw new RuntimeException('invalid_active_log');
                $st=@stat($active);
                if(!$st||$st['nlink']!==1)throw new RuntimeException('active_stat_failed');
                $out['active_bytes']=(int)$st['size'];
                $ageLimit=time()-$retentionDays*86400;
                $out['active_age_days']=max(0,(int)floor((time()-(int)$st['mtime'])/86400));
                $sizeExpired=$st['size']>=$threshold;$ageExpired=$st['mtime']<$ageLimit;
                $out['rotate_needed']=$sizeExpired||$ageExpired;
                $out['rotate_reason']=$sizeExpired&&$ageExpired?'size_and_age':($sizeExpired?'size':($ageExpired?'age':null));
                $out['tail_summary']=self::tail($active,(int)$st['size']);
                if($apply&&$out['rotate_needed']){
                    // Test PHP can create a replacement with identical owner/group.
                    $probe=$web.DIRECTORY_SEPARATOR.'.error-log-probe-'.bin2hex(random_bytes(8));
                    $fp=@fopen($probe,'x+b');
                    if(!$fp)throw new RuntimeException('replacement_create_failed');
                    fclose($fp);
                    $probeStat=@stat($probe);
                    @unlink($probe);
                    if(!$probeStat||$probeStat['uid']!==$st['uid']||$probeStat['gid']!==$st['gid'])throw new RuntimeException('replacement_owner_mismatch');
                    $archive=$dir.DIRECTORY_SEPARATOR.'error_log-'.gmdate('Ymd\THis\Z').'-'.bin2hex(random_bytes(8)).'.archive';
                    $dirStat=@stat($dir);
                    if(!$dirStat||$dirStat['dev']!==$st['dev'])throw new RuntimeException('cross_device_rotation_refused');
                    clearstatcache(true,$active);
                    $current=@lstat($active);
                    if(!$current||is_link($active)||$current['ino']!==$st['ino']||$current['dev']!==$st['dev'])throw new RuntimeException('log_changed_before_rotation');
                    if(!@rename($active,$archive))throw new RuntimeException('archive_rename_failed');
                    // Exclusive creation avoids overwriting a log automatically recreated by PHP.
                    $new=@fopen($active,'x+b');
                    if($new){fclose($new);@chmod($active,$st['mode']&0777);}
                    clearstatcache(true,$active);
                    $newStat=@lstat($active);
                    if(!$newStat||is_link($active)||!is_file($active)||$newStat['ino']===$st['ino']||$newStat['uid']!==$st['uid']||$newStat['gid']!==$st['gid']||!is_writable($active)){
                        if(!file_exists($active)&&!is_link($active))@rename($archive,$active);
                        throw new RuntimeException('replacement_verification_failed_archive_preserved');
                    }
                    @chmod($archive,0600);
                    clearstatcache(true,$archive);
                    $out['rotated_bytes']=(int)filesize($archive);
                    $out['active_after_bytes']=(int)$newStat['size'];
                }
            }
            if(is_dir($dir)){
                $cut=time()-$retentionDays*86400;
                foreach(new FilesystemIterator($dir,FilesystemIterator::SKIP_DOTS) as $f){
                    if($f->isLink()||!$f->isFile()||!preg_match(self::ARCHIVE_PATTERN,$f->getFilename(),$m))continue;
                    $date=DateTimeImmutable::createFromFormat('!Ymd\THis\Z',$m[1],new DateTimeZone('UTC'));
                    if(!$date||$date->format('Ymd\THis\Z')!==$m[1])continue;
                    $size=$f->getSize();$out['archive_bytes']+=$size;$out['archive_count']++;
                    // Protect recently rotated logs and old descriptors still being written to.
                    if($date->getTimestamp()>=$cut||$f->getMTime()>=$cut)continue;
                    $out['expired_archives']++;
                    if(!$apply)continue;
                    $path=$f->getPathname();clearstatcache(true,$path);$st=@lstat($path);
                    if(!$st||is_link($path)||$st['nlink']!==1||$st['mtime']>=$cut||$st['size']!==$size||!@unlink($path)){
                        $out['errors'][]='archive_expiry_failed';continue;
                    }
                    clearstatcache(true,$path);
                    if(file_exists($path)){$out['errors'][]='archive_expiry_verification_failed';continue;}
                    $out['reclaimed_bytes']+=$size;$out['archive_count']--;$out['archive_bytes']-=$size;
                }
            }
            if($out['active_after_bytes']===null)$out['active_after_bytes']=$out['active_bytes'];
            $out['ok']=!$out['errors'];
        }catch(Throwable $e){
            $out['errors'][]=$e instanceof RuntimeException&&preg_match('/^[a-z_]+$/D',$e->getMessage())?$e->getMessage():get_class($e);
        }finally{if(is_resource($lock)){flock($lock,LOCK_UN);fclose($lock);}}
        return $out;
    }
    private static function tail(string $path,int $size): array {
        $fp=@fopen($path,'rb');if(!$fp)return ['available'=>false];
        try{
            $length=min(1048576,max(0,$size));
            if($length===0)return ['available'=>true,'sample_bytes'=>0,'lines'=>0];
            if(fseek($fp,-$length,SEEK_END)!==0)return ['available'=>false];
            $raw=stream_get_contents($fp,$length);
            if($raw===false)return ['available'=>false];
            $counts=['database_capacity'=>0,'slow_sql'=>0,'missing_media_class'=>0,'fatal'=>0,'warning'=>0,'deprecated'=>0,'api_audit'=>0,'other'=>0];
            $lines=0;
            foreach(explode("\n",$raw) as $line){
                if(trim($line)==='')continue;$lines++;
                if(preg_match('/max_user_connections|too many connections|db connection capacity/i',$line))$k='database_capacity';
                elseif(str_contains($line,'slow_sql'))$k='slow_sql';
                elseif(preg_match('/Class.*Media.*not found/i',$line))$k='missing_media_class';
                elseif(preg_match('/fatal error|uncaught/i',$line))$k='fatal';
                elseif(str_contains($line,'kh_api_audit_v1'))$k='api_audit';
                elseif(preg_match('/deprecated/i',$line))$k='deprecated';
                elseif(preg_match('/warning/i',$line))$k='warning';
                else $k='other';
                $counts[$k]++;
            }
            return ['available'=>true,'sample_bytes'=>strlen($raw),'lines'=>$lines,'categories'=>$counts];
        }finally{fclose($fp);}
    }
}
