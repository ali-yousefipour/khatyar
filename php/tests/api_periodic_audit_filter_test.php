<?php
declare(strict_types=1);
$source=file_get_contents(__DIR__.'/../app/index.php');
if($source===false)throw new RuntimeException('Public API router missing');
$auditStart=strpos($source,'// Audit authenticated mutations');
if($auditStart===false)throw new RuntimeException('Mutation audit block missing');
$start=strpos($source,"!preg_match('~^/api/",$auditStart);
if($start===false)throw new RuntimeException('Authenticated mutation audit filter missing');
$begin=$start+strlen("!preg_match('");
$end=strpos($source,"', \$path)",$begin);
if($end===false)throw new RuntimeException('Audit filter boundary missing');
$pattern=substr($source,$begin,$end-$begin);
foreach(['/api/activity/device-health','/api/activity/telemetry','/api/radio-api-v2.php','/api/heartbeat'] as $endpoint)
  if(preg_match($pattern,$endpoint)!==1)throw new RuntimeException('Periodic event still generates duplicate audit write: '.$endpoint);
foreach(['/api/my/checkin','/api/my/checkout','/api/my/presence-check','/api/admin/users'] as $endpoint)
  if(preg_match($pattern,$endpoint)!==0)throw new RuntimeException('Business action audit was accidentally excluded: '.$endpoint);
echo "PASS periodic health/telemetry are not double-audited; attendance and admin mutations retain audit history\n";
