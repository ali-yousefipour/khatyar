<?php
// Deployment contract: the protected dependency must be staged and installed
// ahead of the routes that require it. No production credentials required.
$workflow=file_get_contents(__DIR__.'/../../.github/workflows/deploy-php.yml');
function check($v,$m){if(!$v)throw new RuntimeException($m);}
check(str_contains($workflow,"lib/Media.php lib/FormAnswerMedia.php"),'forced reconciliation must include FormAnswerMedia');
check(str_contains($workflow,"app/migrate_images.php app/legacy_image_audit.php"),'force reconciliation of CLI utilities');
check(str_contains($workflow,"'FormAnswerMedia.php' => 'FormAnswerMedia.php',"),'protected allowlist');
check(strpos($workflow,"'FormAnswerMedia.php' => 'FormAnswerMedia.php',")<strpos($workflow,"'routes.php' => 'routes.php',"),'install dependency first');
check(str_contains($workflow,'for name in Media.php FormAnswerMedia.php'),'stage dependency');
check(str_contains($workflow,'protected module missing from installer or staging:'),'preflight unknown libraries');
echo "PASS FormAnswerMedia protected staging, install order and forced reconciliation\n";
