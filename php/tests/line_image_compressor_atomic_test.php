<?php
declare(strict_types=1);
require_once __DIR__ . '/../lib/LineImageCompressor.php';
if (!extension_loaded('gd')) {fwrite(STDERR,"GD is required\n"); exit(1);}
function imageAssert(bool $condition, string $message): void {
    if (!$condition) {fwrite(STDERR, "FAIL: ".$message."\n"); exit(1);}
}
$dir = sys_get_temp_dir().'/kh-image-atomic-'.bin2hex(random_bytes(6));
imageAssert(mkdir($dir,0700), 'temporary directory');
$dest=$dir.'/asset.jpg';
try {
    imageAssert(file_put_contents($dest,'existing image marker')!==false,'create initial file');
    imageAssert(LineImageCompressor::fromBinary('not an image',$dest)===false,'reject invalid file');
    imageAssert(file_get_contents($dest)==='existing image marker','never overwrite on rejection');
    $im=imagecreatetruecolor(900,600);
    imageAssert($im!==false,'create image');
    for($y=0;$y<600;$y++){
        for($x=0;$x<900;$x++){
            $c=imagecolorallocate($im,($x*73+$y*9)%256,($x*19+$y*97)%256,($x*3+$y*31)%256);
            imagesetpixel($im,$x,$y,$c);
        }
    }
    ob_start();imagejpeg($im,null,95);$raw=ob_get_clean();imagedestroy($im);
    imageAssert(is_string($raw)&&strlen($raw)>120*1024,'source exceeds 120 KiB');
    imageAssert(LineImageCompressor::fromBinary($raw,$dest),'atomically compress and replace');
    imageAssert(($size=filesize($dest))>0&&$size<=120*1024,'stored JPEG under 120 KiB');
    imageAssert((getimagesize($dest)[2]??null)===IMAGETYPE_JPEG,'valid JPEG stored');
    imageAssert(count(glob($dir.'/*.partial'))===0,'no partial files remain');
    $hash=hash_file('sha256',$dest);
    imageAssert(strlen($hash)===64,'final SHA256 verifiable');
    imageAssert(!LineImageCompressor::fromBinary(str_repeat('x',20*1024*1024+1),$dest),'reject oversized decode');
    imageAssert(hash_equals($hash,hash_file('sha256',$dest)),'failed retry retains complete previous JPEG');
    // Exercise every Android camera orientation. The output must be upright
    // JPEG pixels with the dimensions transformed before EXIF is discarded.
    $portrait=imagecreatetruecolor(150,250);
    for($y=0;$y<250;$y++)for($x=0;$x<150;$x++)
        imagesetpixel($portrait,$x,$y,imagecolorallocate($portrait,($x*73+$y*9)%255,($x*11+$y*17)%255,($x*19+$y*7)%255));
    ob_start();imagejpeg($portrait,null,70);$plain=ob_get_clean();imagedestroy($portrait);
    imageAssert(is_string($plain)&&str_starts_with($plain,"\xFF\xD8"),'valid portrait sample');
    foreach(range(1,8) as $orientation){
        $exif="Exif\x00\x00"."II"."\x2A\x00".pack('V',8)
              .pack('v',1).pack('v',0x0112).pack('v',3).pack('V',1).pack('v',$orientation)."\x00\x00".pack('V',0);
        $raw=substr($plain,0,2)."\xFF\xE1".pack('n',strlen($exif)+2).$exif.substr($plain,2);
        $target=$dir.'/orientation_'.$orientation.'.jpg';
        imageAssert(LineImageCompressor::fromBinary($raw,$target),'normalize EXIF orientation '.$orientation);
        $shape=getimagesize($target);
        $rotated=in_array($orientation,[5,6,7,8],true);
        imageAssert((int)$shape[0]===($rotated?250:150)&&(int)$shape[1]===($rotated?150:250),
                    'image rotated or mirrored to expected dimensions '.$orientation);
        imageAssert(filesize($target)<=120*1024,'oriented compressed JPG ceiling '.$orientation);
        imageAssert(strpos(file_get_contents($target),"Exif\x00\x00")===false,'EXIF stripped after rotation '.$orientation);
    }
    echo "PASS: atomic JPEG compression, EXIF orientation, metadata, 120 KiB ceiling, clean rollback\n";
} finally {
    foreach(glob($dir.'/*')?:[] as $name)@unlink($name);
    @rmdir($dir);
}
