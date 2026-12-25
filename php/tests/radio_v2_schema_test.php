<?php
$up=file_get_contents(__DIR__.'/../migrations/20261225_radio_v2_config.sql');
$down=file_get_contents(__DIR__.'/../migrations/down/20261225_radio_v2_config.down.sql');
function assertRadioV2($ok,$message){if(!$ok)throw new RuntimeException($message);}
foreach(['mobile_config','mobile_config_audit','classification','actor_id','change_reason'] as $token)
  assertRadioV2(str_contains($up,$token),'Missing schema contract: '.$token);
assertRadioV2(str_contains($up,"'radio.feature.enabled', 'false'"),'Feature flag must default off');
assertRadioV2(!preg_match('/admin_2fa|backup_codes|secret_ciphertext/i',$up),'2FA schema must be absent');
assertRadioV2(!str_contains($up,'bill_pay_click'),'Removed telemetry event must not be reintroduced');
assertRadioV2(str_contains($down,'DROP TABLE IF EXISTS mobile_config_audit'),'Audit rollback missing');
assertRadioV2(str_contains($down,'DROP TABLE IF EXISTS mobile_config'),'Config rollback missing');
assertRadioV2(!str_contains($down,'admin_2fa'),'2FA rollback reference must be absent');
echo "PASS Radio v2 config schema and rollback contract\n";

$remove2fa=file_get_contents(__DIR__.'/../migrations/20261226_remove_admin_2fa.sql');
$restore2fa=file_get_contents(__DIR__.'/../migrations/down/20261226_remove_admin_2fa.down.sql');
assertRadioV2(str_contains($remove2fa,'DROP TABLE IF EXISTS admin_2fa'),'Forward 2FA cleanup migration missing');
assertRadioV2(str_contains($restore2fa,'CREATE TABLE IF NOT EXISTS admin_2fa'),'2FA cleanup rollback schema missing');
