<?php
require_once __DIR__.'/../lib/Db.php';
function check($ok,$message){if(!$ok){fwrite(STDERR,$message.PHP_EOL);exit(1);}}
check(Db::auditFamily('/api/radio-api-v2.php?token=secret')==='radio','radio route');
check(Db::auditFamily('/api/my/presence-check')==='attendance_presence','presence route');
check(Db::auditFamily('/api/auth/login')==='auth_session','auth route');
check(Db::auditFamily('/api/my/inbox-sync')==='messages_notifications','inbox route');
check(Db::auditFamily('/api/admin/users/123')==='admin_api','admin route');
check(Db::auditFamily('/health')==='health_settings','health route');
check(Db::auditFamily('/assets/a.js')==='other','static ignored');
$secret='test-only-secret-123456789';
$tag=Db::auditSource('192.0.2.1',$secret,'2026-11-29');
check(strlen($tag)===24 && $tag===Db::auditSource('192.0.2.1',$secret,'2026-11-29'),'stable daily source');
check($tag!==Db::auditSource('192.0.2.1',$secret,'2026-11-30'),'daily rotation');
check($tag!==Db::auditSource('192.0.2.2',$secret,'2026-11-29'),'distinct sources');
check(Db::auditSource('not-an-ip',$secret,'2026-11-29')==='-','invalid source');
check(Db::auditSource('192.0.2.1','','2026-11-29')==='-','missing key');
putenv('KHATYAR_API_AUDIT_SAMPLE=1');
$_SERVER['REQUEST_URI']='/api/auth/login?token=synthetic_secret';
$_SERVER['REQUEST_METHOD']='POST';
$_SERVER['REMOTE_ADDR']='192.0.2.1';
$GLOBALS['CONFIG']=['jwt_secret'=>$secret];
$log=tempnam(sys_get_temp_dir(),'kh-audit-test-');
ini_set('error_log',$log);
Db::installApiExceptionHandler();
Db::installApiExceptionHandler();
http_response_code(401);
register_shutdown_function(static function()use($log){
  $raw=file_get_contents($log);unlink($log);
  check(substr_count($raw,'kh_api_audit_v1')===1,'one event per request');
  check(str_contains($raw,'family=auth_session method=POST status=401'),'status classification');
  check(str_contains($raw,'connects=0 capacity=0 connect_ms=0 queries=0'),'no DB work');
  check(!str_contains($raw,'synthetic_secret')&&!str_contains($raw,'192.0.2.1')&&!str_contains($raw,'test-only-secret'),'no private values');
  echo "PASS API audit classification, sampling and privacy\n";
});
