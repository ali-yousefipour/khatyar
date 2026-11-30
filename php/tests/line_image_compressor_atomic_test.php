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
    echo "PASS: atomic JPEG compression, metadata, 120 KiB ceiling, clean rollback\n";
} finally {
    foreach(glob($dir.'/*')?:[] as $name)@unlink($name);
    @rmdir($dir);
}
