<?php
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$admin=file_get_contents(__DIR__.'/../lib/MobileConfigAdmin.php');
$schema=file_get_contents(__DIR__.'/../migrations/20261225_radio_v2_config.sql');
foreach(["/api/admin/mobile-config/draft","/{id}/validate","/{id}/preview","/{id}/approve","/{id}/reject","/{id}/publish","/{id}/rollback"] as $path)
  assertDualApproval(str_contains($routes,$path),'Missing Dual Approval route '.$path);
assertDualApproval(str_contains($schema,'CREATE TABLE IF NOT EXISTS mobile_config_proposals'),'Proposal schema missing');
assertDualApproval(str_contains($admin,'proposer_id')&&str_contains($admin,'approver_id'),'Proposal actors missing');
assertDualApproval(str_contains($admin,'===$actor)Http::error'),'Self-approval must be rejected');
assertDualApproval(str_contains($admin,'expected_version'),'Operational CRUD must use optimistic concurrency');
assertDualApproval(str_contains($admin,'rolled_back'),'Rollback must only apply to published changes');
assertDualApproval(str_contains($admin,"'rollback')"),'Rollback audit action missing');
assertDualApproval(str_contains($admin,'$p[\'status\']!==\'approved\''),'Publish must require approval');
assertDualApproval(str_contains($admin,'base_version'),'Optimistic version check missing');
assertDualApproval(str_contains($admin,'ORDER BY config_key FOR UPDATE'),'Config validation must use a consistent locked snapshot');
assertDualApproval(str_contains($admin,'rateLimitLocked($actor,true,false)'),'Publish rate limit missing');
assertDualApproval(str_contains($admin,'rollbackProposal'),'Rollback handler missing');
function assertDualApproval($ok,$message){if(!$ok)throw new RuntimeException($message);}
echo "PASS Radio v2 Dual Approval proposal lifecycle contract\n";

$removeStart=strpos($admin,'public static function remove');
$configLock=strpos($admin,'$locked=self::lockConfigRows();',$removeStart);
$limitLock=strpos($admin,'INSERT INTO mobile_config_admin_limits',$removeStart);
assertDualApproval($configLock!==false&&$limitLock!==false&&$configLock<$limitLock,'Delete must follow the same config-before-rate-limit lock order');
