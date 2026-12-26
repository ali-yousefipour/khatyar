<?php
declare(strict_types=1);
$source=file_get_contents(__DIR__.'/../app/index.php');
if($source===false)throw new RuntimeException('Public API router missing');
$auditStart=strpos($source,'// Audit only explicitly security-sensitive mutations');
if($auditStart===false)throw new RuntimeException('Explicit mutation audit block missing');
$auditEnd=strpos($source,"  \$result = \$r['fn']",$auditStart);
if($auditEnd===false)throw new RuntimeException('Audit block boundary missing');
$block=substr($source,$auditStart,$auditEnd-$auditStart);
foreach(['$sensitiveAuditRoute','admin/users/\\d+','admin/roles','admin/permissions','mobile-config/(?:proposals|publish|rollback)'] as $token)
  if(!str_contains($block,$token))throw new RuntimeException('Sensitive mutation audit allowlist missing '.$token);
if(str_contains($block,'!preg_match(')||str_contains($block,'in_array($method, [\'POST\',\'PUT\',\'PATCH\',\'DELETE\'], true)'))
  throw new RuntimeException('Generic API mutation auditing remains active');
foreach(['/api/activity/device-health','/api/activity/telemetry','/api/radio-api-v2.php','/api/heartbeat'] as $endpoint)
  if(preg_match('~^/api/(?:admin/(?:users/\\d+(?:/(?:role|permissions|status))?|roles(?:/\\d+)?|permissions(?:/\\d+)?|mobile-config/(?:proposals|publish|rollback))|users/\\d+/(?:role|permissions))$~',$endpoint)===1)
    throw new RuntimeException('Periodic event still matches the sensitive audit allowlist: '.$endpoint);
echo "PASS generic API writes are not audited; sensitive configuration and role changes keep explicit audit records\n";
