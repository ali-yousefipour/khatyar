<?php
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$admin=file_get_contents(__DIR__.'/../lib/MobileConfigAdmin.php');
$schema=file_get_contents(__DIR__.'/../migrations/20261225_radio_v2_config.sql');
foreach(["route('GET', '/api/admin/mobile-config'","route('POST', '/api/admin/mobile-config'","route('DELETE', '/api/admin/mobile-config/{key}'"] as $route)
  assertAdminConfig(str_contains($routes,$route),'Missing admin route '.$route);
assertAdminConfig(str_contains($admin,'empty($user[\'is_admin\'])'),'Admin role check missing');
assertAdminConfig(str_contains($admin,'mobile_config_audit'),'Audit writes missing');
assertAdminConfig(str_contains($admin,'FOR UPDATE'),'Config updates must lock rows');
assertAdminConfig(str_contains($admin,'changes_count')&&str_contains($admin,'publishes_count'),'Daily limits missing');
assertAdminConfig(str_contains($admin,"$"."classification==='sensitive'"),'Sensitive values must require Dual Approval');
assertAdminConfig(str_contains($schema,'mobile_config_admin_limits'),'Rate limit table missing');
assertAdminConfig(str_contains($schema,"action ENUM("),'Audit action missing');
function assertAdminConfig($ok,$message){if(!$ok)throw new RuntimeException($message);}
echo "PASS Radio v2 admin config CRUD contract\n";
