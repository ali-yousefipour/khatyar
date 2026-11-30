<?php
declare(strict_types=1);
require_once __DIR__.'/../lib/Media.php';
function requireMedia(bool $ok,string $label): void {
 if(!$ok){fwrite(STDERR,"FAIL ".$label."\n");exit(1);}
}
if(!function_exists('imagecreatetruecolor')){fwrite(STDERR,"GD required\n");exit(1);}
$im=imagecreatetruecolor(400,300);
for($y=0;$y<300;$y++)for($x=0;$x<400;$x++)
 imagesetpixel($im,$x,$y,imagecolorallocate($im,($x*7+$y*5)%255,($x*29+$y*3)%255,($x*5+$y*11)%255));
ob_start();imagejpeg($im,null,75);$bytes=ob_get_clean();imagedestroy($im);
requireMedia(is_string($bytes)&&strlen($bytes)>1000,'fixture produced');
$value='data:image/jpeg;base64,'.base64_encode($bytes);
foreach(['mission_visits/start','mission_visits/finish','line_visits','reports'] as $type){
 $path=Media::saveBase64($value,$type,400,65);
 requireMedia(is_string($path)&&str_starts_with($path,'uploads/'.$type.'/'),'safe nested type '.$type);
 try{
  $target=Media::fullPath($path);
  requireMedia(is_file($target)&&filesize($target)<=120*1024,'atomic bounded file '.$type);
  requireMedia((getimagesize($target)[2]??null)===IMAGETYPE_JPEG,'JPEG output '.$type);
 }finally{Media::delete($path);}
}
foreach(['../secret','mission_visits/../secret','/tmp','a//b','a/.','a/../../b'] as $type)
 requireMedia(Media::saveBase64($value,$type,400,65)===null,'path traversal denied: '.$type);
requireMedia(Media::fullPath('uploads/../etc/passwd')===null,'relative traversal denied');
requireMedia(Media::fullPath('uploads/mission_visits/../../etc/passwd')===null,'nested traversal denied');
requireMedia(Media::fullPath('uploads/mission_visits\\evil.jpg')===null,'Windows path separator denied');
$escape=Media::baseDir().'/symlink_audit_'.bin2hex(random_bytes(5));
if(function_exists('symlink')&&@symlink(sys_get_temp_dir(),$escape)){
  try{
    requireMedia(Media::fullPath('uploads/'.basename($escape).'/outside.jpg')===null,'symlink escape denied');
  }finally{@unlink($escape);}
}
echo "PASS nested mission photo storage, 120 KiB JPEG ceiling and traversal rejection\n";
