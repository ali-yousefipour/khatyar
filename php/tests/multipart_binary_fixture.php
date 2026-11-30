<?php
require_once __DIR__.'/../lib/Http.php';
require_once __DIR__.'/../lib/Media.php';
$body=Http::body(false);
if(parse_url($_SERVER['REQUEST_URI']??'',PHP_URL_PATH)==='/api/my/presence-check'){
  $paths=[];
  try{
    foreach(['selfie','vehicles_photo'] as $field){
      if(($body[$field]??'')!=='data:image/jpeg;base64,')throw new RuntimeException('invalid contract');
      $path=Media::saveValidatedJpegUpload($_FILES[$field],'test_binary_upload');
      if(!$path||!is_file(Media::fullPath($path)))throw new RuntimeException('image not saved');
      $paths[]=$path;
    }
    header('Content-Type: application/json');echo json_encode(['ok'=>true,'count'=>count($paths),'uuid'=>$body['client_uuid']??null]);
  }finally{foreach($paths as $path)Media::delete($path);}
  return;
}
$v=$body['photo_data']??$body['photo']??$body['attachment_data']??$body['attachments'][0]['data']??$body['file_base64']??null;
$method=new ReflectionMethod(Http::class,'payloadFingerprint');
$modern=$method->invoke(null,$body);
$legacy=$method->invoke(null,$body,true);
$out=['binary'=>$v instanceof KhatyarUploadedJpeg,'legacy'=>is_string($v)&&str_starts_with($v,'data:image/jpeg;base64,'),'size'=>$v instanceof KhatyarUploadedJpeg?(int)$v->file()['size']:0,'fingerprint'=>$modern,'legacy_fingerprint'=>$legacy];
if($v instanceof KhatyarUploadedJpeg){
  $originalHash=hash_file('sha256',$v->file()['tmp_name']);
  $rel=Media::saveBase64($v,'test_binary_upload');
  $out['persisted']=is_string($rel)&&is_file(Media::fullPath($rel))&&getimagesize(Media::fullPath($rel))[2]===IMAGETYPE_JPEG;
  $out['stored_sha256']=$out['persisted']?hash_file('sha256',Media::fullPath($rel)):null;
  $out['same_bytes']=$out['persisted']&&$out['stored_sha256']===$originalHash;
  if($rel)Media::delete($rel);
}
header('Content-Type: application/json');echo json_encode($out,JSON_THROW_ON_ERROR);
