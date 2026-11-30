<?php
/**
 * Temporary one-use PRODUCTION SMOKE fixture.
 * Deployed only under a random assets filename by image-host-smoke.sh.
 * Never writes a business row or accesses a real user's image.
 */
declare(strict_types=1);
ini_set('display_errors','0');
error_reporting(E_ALL);
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
if(time()>__IMAGE_SMOKE_EXPIRES__){
    @unlink(__FILE__);
    http_response_code(410);
    exit('expired');
}
if(!hash_equals('__IMAGE_SMOKE_TOKEN__',(string)($_SERVER['HTTP_X_KH_SMOKE_TOKEN']??''))){
    http_response_code(403);
    exit('forbidden');
}
require_once dirname(__DIR__,2).'/lib/Http.php';
require_once dirname(__DIR__,2).'/lib/Media.php';
function imageSmokeJson(int $status,array $response): never {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($response,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR);
    exit;
}
function imageSmokePath(string $rel): bool {
    return preg_match('~^uploads/smoke/[0-9]{4}/[0-9]{2}/[a-f0-9]{24}[.]jpg$~D',$rel)===1;
}
try{
    $action=(string)($_GET['action']??$_POST['action']??'');
    if($action==='info' && ($_SERVER['REQUEST_METHOD']??'')==='GET'){
        $root=dirname(__DIR__,2);
        $files=['lib/Http.php','lib/Media.php','lib/LineImageCompressor.php','app/.user.ini','app/.htaccess'];
        $digests=[];
        foreach($files as $rel){
            // Protected PHP libraries live two levels above the temporary
            // public /assets probe, but php/app/.user.ini is deployed to the
            // actual web root (one level above this probe).
            $file=in_array($rel,['app/.user.ini','app/.htaccess'],true) ? dirname(__DIR__).'/'.basename($rel) : $root.'/'.$rel;
            $digests[$rel]=is_file($file)?hash_file('sha256',$file):null;
        }
        imageSmokeJson(200,[
            'ok'=>true,'php'=>PHP_VERSION,'sha256'=>$digests,
            'ini'=>[
                'upload_max_filesize'=>ini_get('upload_max_filesize'),
                'post_max_size'=>ini_get('post_max_size'),
                'max_execution_time'=>ini_get('max_execution_time'),
                'max_input_time'=>ini_get('max_input_time'),
                // Sanitized handler information only; never expose php.ini paths,
                // credentials, loaded extensions or server environment variables.
                'sapi'=>PHP_SAPI,
                'user_ini_enabled'=>trim((string)ini_get('user_ini.filename'))!=='',
                'user_ini_cache_ttl'=>(int)ini_get('user_ini.cache_ttl')
            ]
        ]);
    }
    if($action==='upload' && ($_SERVER['REQUEST_METHOD']??'')==='POST'){
        $file=$_FILES['photo']??null;
        if(!is_array($file))imageSmokeJson(422,['ok'=>false,'error_code'=>'jpeg_missing']);
        $error=Http::jpegUploadError($file,32);
        if($error!==null)imageSmokeJson($error==='jpeg_size'?413:422,['ok'=>false,'error_code'=>$error]);
        $rel=Media::saveValidatedJpegUpload($file,'smoke');
        if(!is_string($rel)||!imageSmokePath($rel))imageSmokeJson(503,['ok'=>false,'error_code'=>'store_failed']);
        $full=Media::fullPath($rel);
        if(!$full||!is_file($full)||!is_array(@getimagesize($full))){
            if($rel)Media::delete($rel);
            imageSmokeJson(503,['ok'=>false,'error_code'=>'verification_failed']);
        }
        imageSmokeJson(200,[
            'ok'=>true,'path'=>$rel,'bytes'=>filesize($full),
            'stored_sha256'=>hash_file('sha256',$full)
        ]);
    }
    if($action==='read' && ($_SERVER['REQUEST_METHOD']??'')==='GET'){
        $rel=(string)($_GET['path']??'');
        if(!imageSmokePath($rel))imageSmokeJson(422,['ok'=>false,'error_code'=>'path_invalid']);
        // Authentication and exact path validation precede conditional 304.
        Media::serve($rel);
    }
    if($action==='cleanup' && ($_SERVER['REQUEST_METHOD']??'')==='POST'){
        $rel=(string)($_POST['path']??'');
        if(imageSmokePath($rel))Media::delete($rel);
        @unlink(__FILE__);
        imageSmokeJson(200,['ok'=>true,'cleaned'=>true]);
    }
    imageSmokeJson(405,['ok'=>false,'error_code'=>'unsupported_action']);
}catch(Throwable $e){
    error_log('kh_image_smoke_error '.get_class($e));
    imageSmokeJson(503,['ok'=>false,'error_code'=>'internal']);
}
