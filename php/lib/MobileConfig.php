<?php
final class MobileConfig {
  public static function publicPayload(): ?array {
    $rows=Db::all("SELECT config_key,config_value,version,updated_at
      FROM mobile_config
      WHERE classification='operational'
      ORDER BY config_key ASC");
    $config=[];
    $versions=[];
    $updatedAt=null;
    foreach($rows as $row){
      $key=(string)($row['config_key']??'');
      if($key===''||!preg_match('/^[a-z][a-z0-9_.-]{1,99}$/D',$key))continue;
      $raw=$row['config_value']??null;
      $value=is_string($raw)?json_decode($raw,true):$raw;
      if(json_last_error()!==JSON_ERROR_NONE)throw new RuntimeException('Invalid mobile config JSON for '.$key);
      $config[$key]=$value;
      $versions[$key]=(int)($row['version']??1);
      $stamp=(string)($row['updated_at']??'');
      if($stamp!==''&&($updatedAt===null||$stamp>$updatedAt))$updatedAt=$stamp;
    }
    $canonical=json_encode(['config'=>$config,'versions'=>$versions],JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
    $etag='"'.hash('sha256',$canonical).'"';
    header('ETag: '.$etag);
    header('Cache-Control: public, max-age=60, must-revalidate');
    header('Vary: Accept-Encoding');
    $clientTag=trim((string)($_SERVER['HTTP_IF_NONE_MATCH']??''));
    if($clientTag!==''&&in_array($etag,array_map('trim',explode(',',$clientTag)),true)){
      http_response_code(304);
      return null;
    }
    return ['version'=>substr($etag,1,-1),'updated_at'=>$updatedAt,'config'=>$config];
  }
}
