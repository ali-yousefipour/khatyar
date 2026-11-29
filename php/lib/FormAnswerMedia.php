<?php
require_once __DIR__.'/Media.php';

/**
 * Private, content-addressed storage for image values in custom form answers.
 * Only schema-authorized file/image/signature values may be transformed.
 * The JSON walker changes string token spans, not object keys or other values.
 */
final class FormAnswerMedia {
  private const PREFIX='khform:v1:';
  private const MAX_JSON=18874368;
  private const TYPES=[IMAGETYPE_JPEG=>'jpg',IMAGETYPE_PNG=>'png',IMAGETYPE_WEBP=>'webp',IMAGETYPE_GIF=>'gif'];

  public static function isReference($value): bool {
    return is_string($value)&&preg_match('~^khform:v1:[a-f0-9]{64}\.(?:jpg|png|webp|gif)$~D',$value)===1;
  }
  private static function directory(string $root,bool $create): ?string {
    $base=realpath($root);
    if(!$base||!is_dir($base)||is_link($root))return null;
    $dir=$base;
    foreach(['private','form-answer-media'] as $part){
      $dir.='/'.$part;
      if(is_link($dir))return null;
      if(!is_dir($dir)&&(!$create||(!@mkdir($dir,0700)&&!is_dir($dir))))return null;
      if(realpath($dir)!==$dir)return null;
    }
    return $dir;
  }
  private static function verified(string $path,string $hash,int $size): bool {
    clearstatcache(true,$path);
    return !is_link($path)&&is_file($path)&&realpath($path)===$path&&filesize($path)===$size&&hash_equals($hash,(string)hash_file('sha256',$path));
  }
  private static function store(string $root,string $bytes,string $ext,bool $apply): array {
    $hash=hash('sha256',$bytes);$name=$hash.'.'.$ext;
    if(!$apply)return [self::PREFIX.$name,0];
    $dir=self::directory($root,true);
    if(!$dir)throw new RuntimeException('form_media_storage_unavailable');
    $file=$dir.'/'.$name;
    if(file_exists($file)||is_link($file)){
      if(!self::verified($file,$hash,strlen($bytes)))throw new RuntimeException('form_media_conflict');
      return [self::PREFIX.$name,0];
    }
    $tmp=$dir.'/.tmp-'.bin2hex(random_bytes(16));$fp=@fopen($tmp,'xb');
    if(!$fp)throw new RuntimeException('form_media_write_failed');
    try{
      $offset=0;$length=strlen($bytes);
      while($offset<$length){
        $n=fwrite($fp,substr($bytes,$offset));
        if(!$n)throw new RuntimeException('form_media_write_failed');
        $offset+=$n;
      }
      if(!fflush($fp)||(function_exists('fsync')&&!fsync($fp)))throw new RuntimeException('form_media_write_failed');
      fclose($fp);$fp=null;
      if(!@chmod($tmp,0600)||!self::verified($tmp,$hash,$length))throw new RuntimeException('form_media_verify_failed');
      // Hard link is atomic and cannot overwrite another writer's destination.
      if(!@link($tmp,$file)){
        if(!self::verified($file,$hash,$length))throw new RuntimeException('form_media_publish_failed');
        return [self::PREFIX.$name,0];
      }
      if(!self::verified($file,$hash,$length))throw new RuntimeException('form_media_verify_failed');
      return [self::PREFIX.$name,$length];
    }finally{if(is_resource($fp))fclose($fp);if(is_file($tmp)&&!is_link($tmp))@unlink($tmp);}
  }
  private static function load(string $root,string $reference): string {
    if(!self::isReference($reference))throw new RuntimeException('invalid_form_media_reference');
    $dir=self::directory($root,false);
    if(!$dir)throw new RuntimeException('form_media_missing');
    $name=substr($reference,strlen(self::PREFIX));$file=$dir.'/'.$name;$hash=substr($name,0,64);
    if(is_link($file)||!is_file($file)||realpath($file)!==$file)throw new RuntimeException('form_media_missing');
    $size=filesize($file);
    if($size<1||$size>Media::MAX_IMAGE_BYTES||!self::verified($file,$hash,$size))throw new RuntimeException('form_media_corrupt');
    $raw=file_get_contents($file,false,null,0,Media::MAX_IMAGE_BYTES+1);
    if(!is_string($raw)||!hash_equals($hash,hash('sha256',$raw)))throw new RuntimeException('form_media_corrupt');
    $ext=pathinfo($name,PATHINFO_EXTENSION);
    $mime=$ext==='jpg'?'jpeg':$ext;
    return 'data:image/'.$mime.';base64,'.base64_encode($raw);
  }

  private static function schemaKeys(array $schema): array {
    $keys=[];$labels=[];$used=[];
    foreach($schema as $f){
      if(!is_array($f))continue;
      $key=(string)($f['key']??'');$label=(string)($f['label']??'');$type=(string)($f['type']??'');
      if($key!==''){$used[$key]=true;if(in_array($type,['file','image','signature'],true))$keys[$key]=$type;}
      if($label!==''){$labels[$label][]=$type;}
    }
    foreach($labels as $label=>$types)if(!isset($used[$label])&&count($types)===1&&in_array($types[0],['file','image','signature'],true))$keys[$label]=$types[0];
    return $keys;
  }
  private static function space(string $json,int &$i): void {$i+=strspn($json," \t\r\n",$i);}
  private static function readString(string $json,int &$i): array {
    $start=$i++;
    while($i<strlen($json)){
      $i+=strcspn($json,'"\\',$i);
      if(!isset($json[$i]))break;
      if($json[$i]==='"'){
        $i++;
        return [$start,$i,json_decode(substr($json,$start,$i-$start),true,64,JSON_THROW_ON_ERROR)];
      }
      $i+=2;
    }
    throw new RuntimeException('invalid_form_json');
  }
  /** Validated JSON token traversal; no numeric conversion or key reserialization. */
  private static function rewrite(string $json,array $keys,callable $transform): string {
    if(strlen($json)>self::MAX_JSON)throw new RuntimeException('form_json_too_large');
    $decoded=json_decode($json,false,64,JSON_THROW_ON_ERROR|JSON_BIGINT_AS_STRING);
    if(is_array($decoded)&&!$decoded)return $json;
    if(!is_object($decoded)&&!is_array($decoded))throw new RuntimeException('form_answers_not_container');
    unset($decoded);
    $i=0;$edits=[];
    $walk=static function(?string $type,int $depth)use(&$walk,&$i,$json,$keys,$transform,&$edits):void{
      self::space($json,$i);
      $ch=$json[$i]??'';
      if($ch==='{'){
        $i++;self::space($json,$i);
        if($json[$i]==='}'){$i++;return;}
        while(true){
          self::space($json,$i);[,, $key]=self::readString($json,$i);
          self::space($json,$i);$i++;
          $walk($depth===0?($keys[$key]??null):$type,$depth+1);
          self::space($json,$i);if($json[$i++]==='}')return;
        }
      }
      if($ch==='['){
        $i++;self::space($json,$i);
        if($json[$i]===']'){$i++;return;}
        $index=0;while(true){$walk($depth===0?($keys[$index]??null):$type,$depth+1);$index++;self::space($json,$i);if($json[$i++]===']')return;}
      }
      if($ch==='"'){
        [$start,$end,$value]=self::readString($json,$i);
        $next=$transform($value,$type);
        if($next!==$value)$edits[]=[$start,$end,json_encode($next,JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR)];
        return;
      }
      $i+=strcspn($json,",]} \t\r\n",$i);
    };
    $walk(null,0);
    foreach(array_reverse($edits) as [$start,$end,$token])$json=substr_replace($json,$token,$start,$end-$start);
    return $json;
  }

  /** Image recognition is based on decoded bytes, not the claimed data URI MIME. */
  private static function image(string $value,?string $type): ?array {
    if($type===null)return null;
    if(strlen($value)<32){if(strncasecmp($value,'data:image/',11)===0)throw new InvalidArgumentException('invalid_form_image');return null;}
    $data=$value;$claimed=false;
    if(strncasecmp($value,'data:',5)===0){
      if(!preg_match('~^data:image/[a-z0-9.+-]+;base64,~i',$value,$m))return null;
      $claimed=true;$data=substr($value,strlen($m[0]));
    }elseif(!preg_match('~^[A-Za-z0-9+/=\r\n]+$~D',$value))return null;
    $raw=base64_decode($data,true);
    if(!is_string($raw)||strlen($raw)>Media::MAX_IMAGE_BYTES){
      if($claimed)throw new InvalidArgumentException('invalid_form_image');return null;
    }
    $dim=@getimagesizefromstring($raw);
    if(!$dim||!isset(self::TYPES[$dim[2]])){
      if($claimed)throw new InvalidArgumentException('invalid_form_image');return null;
    }
    if($dim[0]<1||$dim[1]<1||$dim[0]*$dim[1]>16000000||!function_exists('imagecreatefromstring'))throw new RuntimeException('form_image_validation_unavailable');
    $im=@imagecreatefromstring($raw);
    if(!$im)throw new InvalidArgumentException('invalid_form_image');
    imagedestroy($im);
    return [$raw,self::TYPES[$dim[2]],strlen($data)];
  }
  public static function externalize(string $root,string $json,array $schema,bool $apply,bool $incoming=false,array $settings=[]): array {
    $stats=['images'=>0,'source_bytes'=>0,'base64_bytes'=>0,'file_bytes_written'=>0];
    $keys=self::schemaKeys($schema);
    $next=self::rewrite($json,$keys,static function(string $value,?string $type)use($root,$apply,$incoming,$settings,&$stats):string{
      if(str_starts_with($value,self::PREFIX)){
        if($incoming)throw new InvalidArgumentException('client_media_reference_forbidden');
        return $value;
      }
      if($incoming&&$type===null&&strncasecmp($value,'data:image/',11)===0)throw new InvalidArgumentException('unapproved_form_image_field');
      $image=self::image($value,$type);
      if(!$image)return $value;
      [$raw,$ext,$base64Bytes]=$image;
      // Preserve signatures and transparency/animation exactly. Ordinary photos
      // use the existing bounded JPEG policy; when it declines, preserve bytes.
      if($type!=='signature'){
        $jpg=LegacyImageMigration::jpeg($value,max(240,min(4096,(int)($settings['image_max_width']??1024))),max(240,min(4096,(int)($settings['image_max_height']??1920))),max(10,min(95,(int)($settings['image_quality']??45))),max(1,min(3145728,(int)($settings['image_max_bytes']??3145728)?:3145728)));
        if($jpg!==null){$raw=$jpg;$ext='jpg';}
      }
      [$reference,$written]=self::store($root,$raw,$ext,$apply);
      $stats['images']++;$stats['source_bytes']+=strlen($value);$stats['base64_bytes']+=$base64Bytes;$stats['file_bytes_written']+=$written;
      return $reference;
    });
    return ['json'=>$next]+$stats;
  }
  public static function hydrate(string $root,string $json,array $schema): string {
    return self::rewrite($json,self::schemaKeys($schema),static function(string $value,?string $type)use($root):string{
      return $type!==null&&self::isReference($value)?self::load($root,$value):$value;
    });
  }
  public static function settings(PDO $db): array {
    $out=[];
    $st=$db->query("SELECT `key`,value FROM app_settings WHERE `key` IN ('image_max_width','image_max_height','image_quality','image_max_bytes')");
    foreach($st->fetchAll(PDO::FETCH_ASSOC) as $r){$v=json_decode($r['value'],true);if(is_numeric($v))$out[$r['key']]=(int)$v;}
    return $out;
  }
  /** Bounded form_answers migration, exact source and schema CAS, no long transaction. */
  public static function migrate(PDO $db,string $root,bool $apply=false,int $after=0,int $limit=5): array {
    $limit=max(1,min(10,$limit));$deadline=microtime(true)+10;$lock=false;
    $out=['ok'=>true,'dry_run'=>!$apply,'cursor'=>$after,'more'=>false,'scanned'=>0,'migrated'=>0,'eligible'=>0,'images'=>0,'base64_bytes'=>0,'source_bytes_cleared'=>0,'file_bytes_written'=>0,'issues'=>[]];
    try{
      $lock=(int)$db->query("SELECT GET_LOCK('khatyar.retention.v2',0)")->fetchColumn()===1;
      if(!$lock)throw new RuntimeException('maintenance_busy');
      $settings=self::settings($db);
      $st=$db->prepare("SELECT id,form_id,OCTET_LENGTH(answers) AS n FROM form_submissions WHERE id>? ORDER BY id LIMIT ".($limit+1));
      $st->execute([max(0,$after)]);$rows=$st->fetchAll(PDO::FETCH_ASSOC);$out['more']=count($rows)>$limit;
      $read=$db->prepare("SELECT fs.answers,cf.`schema` AS form_schema FROM form_submissions fs JOIN custom_forms cf ON cf.id=fs.form_id WHERE fs.id=? AND fs.form_id=? AND OCTET_LENGTH(fs.answers)<=18874368");
      $write=$db->prepare("UPDATE form_submissions SET answers=? WHERE id=? AND form_id=? AND SHA2(BINARY answers,256)=? AND EXISTS(SELECT 1 FROM custom_forms cf WHERE cf.id=? AND SHA2(BINARY cf.`schema`,256)=?)");
      foreach(array_slice($rows,0,$limit) as $row){
        if(microtime(true)>$deadline){$out['more']=true;break;}
        $id=(int)$row['id'];$formId=(int)$row['form_id'];$out['cursor']=$id;$out['scanned']++;
        if((int)$row['n']>self::MAX_JSON){$out['issues'][]=['id'=>$id,'reason'=>'oversize'];continue;}
        try{
          $read->execute([$id,$formId]);$r=$read->fetch(PDO::FETCH_ASSOC);$read->closeCursor();
          if(!$r||!is_string($r['answers'])||!is_string($r['form_schema'])){$out['issues'][]=['id'=>$id,'reason'=>'schema_or_row_unavailable'];continue;}
          $schema=json_decode($r['form_schema'],true,64,JSON_THROW_ON_ERROR);
          if(!is_array($schema)){$out['issues'][]=['id'=>$id,'reason'=>'invalid_schema'];continue;}
          $result=self::externalize($root,$r['answers'],$schema,$apply,false,$settings);
          if(!$result['images'])continue;
          $out['eligible']++;$out['images']+=$result['images'];$out['base64_bytes']+=$result['base64_bytes'];$out['file_bytes_written']+=$result['file_bytes_written'];
          if(!$apply)continue;
          $write->execute([$result['json'],$id,$formId,hash('sha256',$r['answers']),$formId,hash('sha256',$r['form_schema'])]);
          if($write->rowCount()!==1){$out['issues'][]=['id'=>$id,'reason'=>'concurrent_change'];continue;}
          $out['migrated']++;$out['source_bytes_cleared']+=$result['source_bytes'];
        }catch(PDOException $e){throw $e;}
        catch(Throwable $e){$out['issues'][]=['id'=>$id,'reason'=>$e instanceof InvalidArgumentException?'invalid_image':'preserved_after_error'];}
      }
    }catch(Throwable $e){$out['ok']=false;$out['error']=$e instanceof PDOException?'database_error':($e->getMessage()==='maintenance_busy'?'maintenance_busy':'migration_error');}
    finally{if($lock){try{$db->query("SELECT RELEASE_LOCK('khatyar.retention.v2')");}catch(Throwable $ignored){}}}
    return $out;
  }
}
