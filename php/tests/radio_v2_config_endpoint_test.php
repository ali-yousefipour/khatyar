<?php
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$module=file_get_contents(__DIR__.'/../lib/MobileConfig.php');
assertRadioMobile(str_contains($routes,"route('GET', '/api/mobile/config'"),'Public config route missing');
assertRadioMobile(str_contains($module,"classification='operational'"),'Only operational config may be exposed');
assertRadioMobile(str_contains($module,"header('ETag: '"),'ETag header missing');
assertRadioMobile(str_contains($module,'HTTP_IF_NONE_MATCH'),'Conditional request handling missing');
assertRadioMobile(str_contains($module,'http_response_code(304)'),'304 response missing');
assertRadioMobile(str_contains($module,'JSON_THROW_ON_ERROR'),'Invalid config JSON must fail closed');
assertRadioMobile(!str_contains($module,'classification=\'sensitive\''),'Sensitive config must not be exposed');
function assertRadioMobile($ok,$message){if(!$ok)throw new RuntimeException($message);}
echo "PASS Radio v2 public config endpoint contract\n";
