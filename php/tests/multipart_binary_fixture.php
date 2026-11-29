<?php
require_once __DIR__.'/../lib/Http.php';
require_once __DIR__.'/../lib/Media.php';
$body=Http::body(false);
$v=$body['photo_data']??$body['photo']??$body['attachment_data']??null;
$method=new ReflectionMethod(Http::class,'payloadFingerprint');
$modern=$method->invoke(null,$body);
$legacy=$method->invoke(null,$body,true);
$out=['binary'=>$v instanceof KhatyarUploadedJpeg,'legacy'=>is_string($v)&&str_starts_with($v,'data:image/jpeg;base64,'),'size'=>$v instanceof KhatyarUploadedJpeg?(int)$v->file()['size']:0,'fingerprint'=>$modern,'legacy_fingerprint'=>$legacy];
if($v instanceof KhatyarUploadedJpeg){
  $rel=Media::saveBase64($v,'test_binary_upload');
  $out['persisted']=is_string($rel)&&is_file(Media::fullPath($rel))&&getimagesize(Media::fullPath($rel))[2]===IMAGETYPE_JPEG;
  if($rel)Media::delete($rel);
}
header('Content-Type: application/json');echo json_encode($out,JSON_THROW_ON_ERROR);
