<?php
declare(strict_types=1);
require __DIR__.'/../lib/Http.php';
$_SERVER['CONTENT_TYPE']='multipart/form-data; boundary=fixture';
$_SERVER['REQUEST_METHOD']='POST';
$_SERVER['REQUEST_URI']='/api/station-wizard-api.php?op=save';
$_POST=['payload_json'=>json_encode(['line_id'=>17,'station_id'=>2,'latitude'=>36.3,'longitude'=>59.6,'signs'=>[]])];
$_FILES=[];
$body=Http::body(false);
if(($body['line_id']??null)!==17||($body['station_id']??null)!==2||($body['signs']??null)!==[])
    throw new RuntimeException('Station multipart metadata lost');
$source=file_get_contents(__DIR__.'/../app/station-wizard-api.php');
if(!str_contains($source,'$b=Http::body(false);')||str_contains($source,"json_decode(file_get_contents('php://input')"))
    throw new RuntimeException('Station endpoint bypasses shared parser');
echo "PASS station metadata envelope and shared bounded parser wiring\n";
