<?php
require_once __DIR__.'/../lib/MobileConfigValidator.php';
function assertRadioValidation($ok,$message){if(!$ok)throw new RuntimeException($message);}
$valid=MobileConfigValidator::validate([
 'radio.poll_interval_min_sec'=>30,'radio.poll_interval_max_sec'=>60,
 'radio.poll_resume_jitter_min_sec'=>30,'radio.poll_resume_jitter_max_sec'=>60,
 'protected_windows.attendance_hours'=>[7,9,13,14,17,21,23],
 'protected_windows.margin_minutes'=>15
]);
assertRadioValidation($valid['valid'],'Valid radio configuration rejected');
$validTelemetry=MobileConfigValidator::validate(['telemetry.enabled_types'=>['app','vpn','network'],'telemetry.max_summaries_per_upload'=>4]);
assertRadioValidation($validTelemetry['valid'],'Valid telemetry selection and upload batch size rejected');
$bad=MobileConfigValidator::validate(['telemetry.enabled_types'=>['app','unknown']]);
assertRadioValidation(!$bad['valid'],'Unknown telemetry category must be rejected');
$bad=MobileConfigValidator::validate(['telemetry.enabled_types'=>['app','app']]);
assertRadioValidation(!$bad['valid'],'Duplicate telemetry category must be rejected');
$bad=MobileConfigValidator::validate(['telemetry.max_summaries_per_upload'=>31]);
assertRadioValidation(!$bad['valid'],'Upload summary batch cap must be enforced');
$bad=MobileConfigValidator::validate(['radio.poll_interval_min_sec'=>61],['radio.poll_interval_max_sec'=>60]);
assertRadioValidation(!$bad['valid'],'Poll min/max dependency was not enforced');
$bad=MobileConfigValidator::validate(['telemetry.max_payload_kb'=>8]);
assertRadioValidation(!$bad['valid'],'Payload lower bound was not enforced');
$bad=MobileConfigValidator::validate(['protected_windows.attendance_hours'=>[7,7,24]]);
assertRadioValidation(!$bad['valid'],'Protected hour validation failed');
$bad=MobileConfigValidator::validate(['protected_windows.windows_computed'=>[]]);
assertRadioValidation(!$bad['valid'],'Computed windows must be read-only');
$bad=MobileConfigValidator::validate(['api.rate_limit_global_per_minute'=>null]);
assertRadioValidation(!$bad['valid'],'Rate limit requires measured baseline');
$bad=MobileConfigValidator::validate(['radio.feature.enabled'=>true]);
assertRadioValidation(!$bad['valid'],'Invariant feature flag must not be editable');
$bad=MobileConfigValidator::validate(['retention.cleanup_window_end'=>'02:00'],['retention.cleanup_window_start'=>'03:00']);
assertRadioValidation(!$bad['valid'],'Cleanup window dependency failed');
$windows=MobileConfigValidator::computeProtectedWindows([7,9,13,14,17,21,23],15);
assertRadioValidation(count($windows)===6,'Protected windows must merge consecutive attendance hours');
assertRadioValidation($windows[2]===['start'=>'12:45','end'=>'14:15'],'Protected window merge output mismatch');
echo "PASS Radio v2 validation, dependency and protected-window tests\n";
