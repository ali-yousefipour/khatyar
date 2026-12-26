<?php
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$module=file_get_contents(__DIR__.'/../lib/MobileConfig.php');
assertRadioMobile(str_contains($routes,"route('GET', '/api/mobile/config'") && str_contains($routes,"return MobileConfig::publicPayload();"),'Config route missing');
assertRadioMobile(str_contains($routes,"route('GET', '/api/mobile/config', static function(\$p,\$b,\$u)"),'Config endpoint route missing');
assertRadioMobile(str_contains($routes,"route('GET', '/api/admin/mobile-config'"),'Canonical admin config route missing');
assertRadioMobile(str_contains($module,"classification='operational'"),'Operational config allowlist is missing');
assertRadioMobile(str_contains($module,"'protected_windows.attendance_hours'"),'Client-safe protected window policy must be exposed');
assertRadioMobile(str_contains($module,"'radio.feature.enabled'"),'Invariant feature gate must be readable by the client');
assertRadioMobile(str_contains($module,'schema_version')&&str_contains($module,'config_version')&&str_contains($module,'minimum_client_schema_version'),'Config version contract incomplete');
assertRadioMobile(str_contains($module,"NOT LIKE 'retention.%'")&&str_contains($module,"NOT LIKE 'api.rate_limit_%'"),'Server-only settings must not be exposed');
assertRadioMobile(str_contains($module,"header('ETag: '"),'ETag header missing');
assertRadioMobile(str_contains($module,'HTTP_IF_NONE_MATCH'),'Conditional request handling missing');
assertRadioMobile(str_contains($module,'Http::notModified($etag)'),'304 response must terminate through the HTTP responder');
assertRadioMobile(str_contains($module,"config_key='config.minimum_client_schema_version'"),'Minimum client schema must be returned without exposing sensitive config');
assertRadioMobile(str_contains($module,'JSON_THROW_ON_ERROR'),'Invalid config JSON must fail closed');
assertRadioMobile(str_contains($module,"config_key NOT LIKE 'retention.%'")&&str_contains($module,"config_key NOT LIKE 'api.rate_limit_%'"),'Server-only sensitive config must remain private');
function assertRadioMobile($ok,$message){if(!$ok)throw new RuntimeException($message);}
echo "PASS Radio v2 public config endpoint contract\n";
