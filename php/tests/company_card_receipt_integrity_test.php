<?php
declare(strict_types=1);
// Exercise the production receipt verifier using isolated rows and real image bytes.
$source=file_get_contents(__DIR__.'/../lib/routes.php');
if(!is_string($source))throw new RuntimeException('Source unavailable');
$start=strpos($source,'function _company_card_receipt_owned(');
$end=$start!==false?strpos($source,"\nfunction _company_card_submit(",$start):false;
if($start===false||$end===false)throw new RuntimeException('Receipt helper missing');
$implementation=substr($source,$start,$end-$start);
if(str_contains($implementation,'route('))throw new RuntimeException('Invalid helper boundary');
eval($implementation);

final class Db {
    public static array $row=[];
    public static function one(string $sql,array $args=[]):?array {
        if(!str_contains($sql,'company_request_files'))throw new RuntimeException('Unexpected fixture query');
        if(str_contains($sql,'WHERE id=?')){
            if((int)$args[0]!==(int)(self::$row['id']??0)||(int)$args[1]!==(int)(self::$row['request_id']??0))return null;
        }else{
            if((int)$args[0]!==(int)(self::$row['request_id']??0)||(string)$args[1]!==(string)(self::$row['file_path']??''))return null;
        }
        return self::$row;
    }
}
function check(bool $result,string $message):void{
    if(!$result)throw new RuntimeException($message);
}
$folder=dirname(__DIR__).'/public/uploads/company_requests/'.date('Y/m');
if(!is_dir($folder)&&!mkdir($folder,0775,true)&&!is_dir($folder))throw new RuntimeException('Cannot create fixture folder');
$name='stage3_receipt_'.bin2hex(random_bytes(6)).'.jpg';
$path=$folder.'/'.$name;
$relative='uploads/company_requests/'.date('Y/m').'/'.$name;
try{
    if(!function_exists('imagecreatetruecolor'))throw new RuntimeException('GD extension required');
    $im=imagecreatetruecolor(200,150);
    $color=imagecolorallocate($im,125,175,215);
    imagefill($im,0,0,$color);
    if(!imagejpeg($im,$path,75))throw new RuntimeException('JPEG fixture failed');
    imagedestroy($im);
    Db::$row=['id'=>42,'request_id'=>17,'document_type'=>'card_to_card_receipt','file_path'=>$relative,'mime_type'=>'image/jpeg'];
    check(_company_card_receipt_owned(17,42,$relative)!==null,'Valid owned receipt rejected');
    check(_company_card_receipt_owned(17,0,$relative)!==null,'Valid owned receipt path rejected');
    check(_company_card_receipt_owned(18,42,$relative)===null,'Other request IDOR accepted');
    check(_company_card_receipt_owned(17,0,'')===null,'Missing payment receipt accepted');
    check(_company_card_receipt_owned(17,42,'uploads/company_requests/2026/01/foreign.jpg')===null,'Conflicting receipt id/path accepted');
    Db::$row['mime_type']='image/png';
    check(_company_card_receipt_owned(17,42,$relative)===null,'Forged declared MIME accepted');
    Db::$row['mime_type']='image/jpeg';
    Db::$row['file_path']='uploads/company_requests/2026/11/../../etc/passwd.jpg';
    check(_company_card_receipt_owned(17,42,'')===null,'Traversal in stored path accepted');
    Db::$row['file_path']=$relative;
    file_put_contents($path,'not an image');
    check(_company_card_receipt_owned(17,42,$relative)===null,'Fake JPEG bytes accepted');
    unlink($path);
    check(_company_card_receipt_owned(17,42,$relative)===null,'Missing file accepted by database-only receipt');
    echo "PASS: owned complete company receipt and absence/IDOR/path/MIME/forgery validation\n";
}finally{
    if(is_file($path))unlink($path);
}
