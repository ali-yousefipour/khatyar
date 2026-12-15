<?php
$source = file_get_contents(__DIR__.'/../lib/routes.php');
$routeStart = strpos($source, "route('GET', '/api/search'");
$routeEnd = $routeStart === false ? false : strpos($source, "\nroute(", $routeStart + 1);
if ($routeStart === false || $routeEnd === false) throw new RuntimeException('Driver search route not found');
$route = substr($source, $routeStart, $routeEnd - $routeStart);
$driverStart = strpos($route, 'if (!empty($_GET[\'national_id\']))');
$driverEnd = $driverStart === false ? false : strpos($route, 'if (!empty($_GET[\'plate\']))', $driverStart + 1);
if ($driverStart === false || $driverEnd === false) throw new RuntimeException('Driver profile lookup branch not found');
$driverLookup = substr($route, $driverStart, $driverEnd - $driverStart);
if (strpos($driverLookup, 'Push::notify') !== false || strpos($driverLookup, 'Push::send') !== false) {
  throw new RuntimeException('A read-only driver profile lookup must not emit notifications');
}
if (strpos($driverLookup, "'warnings'=>\$w") === false) throw new RuntimeException('Profile warnings must remain visible to the caller');
$alertsStart = strpos($source, 'function expiry_alerts(');
if ($alertsStart === false || strpos(substr($source, $alertsStart, 7000), "'repeat_days'") === false) {
  throw new RuntimeException('Configured expiry-alert handling is missing');
}
echo "PASS driver search: profile lookup has no notification side effects and keeps warnings\n";
