<?php
$up=file_get_contents(__DIR__.'/../migrations/20261225_radio_v2_config_2fa.sql');
$down=file_get_contents(__DIR__.'/../migrations/down/20261225_radio_v2_config_2fa.down.sql');
function assertRadioV2($ok,$message){if(!$ok)throw new RuntimeException($message);}
foreach(['mobile_config','mobile_config_audit','admin_2fa','secret_ciphertext','backup_codes_json','verified_at'] as $token)
  assertRadioV2(str_contains($up,$token),'Missing schema contract: '.$token);
assertRadioV2(str_contains($up,"'radio.feature.enabled', 'false'"),'Feature flag must default off');
assertRadioV2(!str_contains($up,'bill_pay_click'),'Removed telemetry event must not be reintroduced');
assertRadioV2(str_contains($down,'DROP TABLE IF EXISTS admin_2fa'),'2FA rollback missing');
assertRadioV2(str_contains($down,'DROP TABLE IF EXISTS mobile_config_audit'),'Audit rollback missing');
assertRadioV2(str_contains($down,'DROP TABLE IF EXISTS mobile_config'),'Config rollback missing');
echo "PASS Radio v2 config/2FA schema and rollback contract\n";
