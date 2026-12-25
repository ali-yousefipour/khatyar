<?php
$config=file_get_contents(__DIR__.'/../config.php');
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
$jwt=file_get_contents(__DIR__.'/../lib/Jwt.php');
$router=file_get_contents(__DIR__.'/../app/index.php');
$adminUi=file_get_contents(__DIR__.'/../app/radio-v2-config.html').file_get_contents(__DIR__.'/../app/assets/radio-v2-config.js');
$remove2fa=file_get_contents(__DIR__.'/../migrations/20261226_remove_admin_2fa.sql');
function assertSessionSecurity($ok,$message){if(!$ok)throw new RuntimeException($message);}
assertSessionSecurity(str_contains($config,"'web_access_ttl' => 8 * 3600"),'Web access token TTL must be eight hours');
assertSessionSecurity(str_contains($routes,"'secure' => true, 'httponly' => true, 'samesite' => 'Strict'"),'Refresh cookie must be Secure, HttpOnly and SameSite=Strict');
assertSessionSecurity(str_contains($routes,"'__Host-khatyar_refresh'"),'Refresh cookie must use __Host prefix');
assertSessionSecurity(str_contains($routes,'_web_cookie_same_origin();'),'Cookie-authenticated renewal and signout must enforce same-origin');
assertSessionSecurity(str_contains($routes,'Jwt::webIdleStart('),'Successful browser login must issue a fresh server-side lease');
assertSessionSecurity(str_contains($jwt,'public const WEB_IDLE_SECONDS=1800;'),'Browser idle lease must remain bounded');
assertSessionSecurity(str_contains($router,'$r[\'minLevel\'] <= 3') && str_contains($router,'empty($user[\'is_admin\'])'),'Admin routes must enforce the admin role');
assertSessionSecurity(str_contains($routes,'UPDATE user_sessions SET revoked_at=NOW()'),'Logout must revoke the server-side session');
assertSessionSecurity(!str_contains($routes,'/api/admin/2fa')&&!str_contains($router,'admin_2fa')&&!str_contains($adminUi,'admin_2fa')&&!str_contains($adminUi,'backup_codes')&&!str_contains($adminUi,'/api/admin/2fa'),'Admin 2FA endpoints, middleware and UI must be absent');
assertSessionSecurity(str_contains($remove2fa,'DROP TABLE IF EXISTS admin_2fa'),'Forward migration must remove legacy admin_2fa schema');
assertSessionSecurity(str_contains($routes,"'access'  => Jwt::sign") && str_contains($routes,'web_access_ttl'),'Browser access token must use its dedicated short TTL');
echo "PASS Radio v2 session security source audit\n";
