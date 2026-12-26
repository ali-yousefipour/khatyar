<?php
$up=file_get_contents(__DIR__.'/../migrations/20261225_radio_v2_config.sql');
$down=file_get_contents(__DIR__.'/../migrations/down/20261225_radio_v2_config.down.sql');
function assertRadioV2($ok,$message){if(!$ok)throw new RuntimeException($message);}
foreach(['mobile_config','mobile_config_audit','classification','actor_id','change_reason'] as $token)
  assertRadioV2(str_contains($up,$token),'Missing schema contract: '.$token);
assertRadioV2(str_contains($up,"'radio.feature.enabled', 'false'"),'Feature flag must default off');
$removedEvent='bill'.'_pay'.'_click';
assertRadioV2(!str_contains($up,$removedEvent),'Removed telemetry event must not be reintroduced');
assertRadioV2(str_contains($down,'DROP TABLE IF EXISTS mobile_config_audit'),'Audit rollback missing');
assertRadioV2(str_contains($down,'DROP TABLE IF EXISTS mobile_config'),'Config rollback missing');
echo "PASS Radio v2 config schema and rollback contract\n";
