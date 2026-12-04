<?php
require __DIR__.'/../lib/Http.php';
foreach([['HTTP_AUTHORIZATION'=>'Bearer fixture'],['REDIRECT_HTTP_AUTHORIZATION'=>'Bearer fixture'],['HTTP_X_ACCESS_TOKEN'=>'fixture']] as $headers){
 $_SERVER=$headers;$_GET=[];
 if(Http::bearer()!=='fixture')throw new RuntimeException('image credential header unsupported');
}
$source=file_get_contents(__DIR__.'/../app/api/station-image.php');
if(!str_contains($source,'$raw=Http::bearer()')||!str_contains($source,'Jwt::verify')||!str_contains($source,'user_lines WHERE user_id=? AND line_id=?'))throw new RuntimeException('station authorization wiring missing');
echo "PASS station image: direct, redirected and alternate headers; line scope retained\n";
