<?php
// Compare the optimized matcher with the old dispatcher for actual routes
// and representative overlapping literal/dynamic routes.
$src=file_get_contents(__DIR__.'/../app/index.php');
$a=strpos($src,'function kh_route_params(');
$b=strpos($src,'$registry=new KhatyarRouteRegistry($routes);', $a);
if($a===false||$b===false)throw new RuntimeException('Missing router matcher');
eval(substr($src,$a,$b-$a));
function legacyParams($pattern,$path){
  $regex='#^'.preg_replace('#\\{(\\w+)\\}#','(?P<$1>[^/]+)',$pattern).'$#';
  return preg_match($regex,$path,$m)?array_filter($m,'is_string',ARRAY_FILTER_USE_KEY):null;
}
function check($ok,$label){if(!$ok)throw new RuntimeException($label);}
$patterns=[];
foreach(['app/index.php','lib/routes.php','lib/school_service_routes_extra.php','lib/school_service_sepand.php','lib/school_complaints_routes.php','lib/complaints_routes_extra.php','lib/subscription_invoice_routes.php'] as $file){
  $raw=file_get_contents(__DIR__.'/../'.$file);
  preg_match_all("~route\\(\\s*['\"]([A-Z]+)['\"]\\s*,\\s*['\"](/api/[^'\"]+)['\"]~",$raw,$m,PREG_SET_ORDER);
  foreach($m as $entry)$patterns[]=[$entry[1],$entry[2]];
}
check(count($patterns)>700,'Actual API route inventory');
$cases=0;
foreach($patterns as [$method,$pattern]){
  $path=preg_replace('/\\{\\w+\\}/','sample-123',$pattern);
  foreach([$path,$path.'/extra','/api/unrelated',$path."\n"] as $candidate){
    check(kh_route_params($pattern,$candidate)===legacyParams($pattern,$candidate),'Match parity '.$method.' '.$pattern);
    $cases++;
  }
}
foreach(['/api/a/{id}','/api/a/fixed','/api/a/{id}/part','/api/a/file.php','/api/a/regex[0-9]'] as $pattern){
 foreach(['/api/a/fixed','/api/a/1/part','/api/a/fileXphp','/api/a/regex7','/api/a/fixed'.chr(10)] as $path)
   check(kh_route_params($pattern,$path)===legacyParams($pattern,$path),'Synthetic pattern parity');
}
// Verify complete resolution, not just individual patterns: order, parameters,
 // metadata and first-wins duplicate behavior must remain unchanged.
function legacyResolve(array $routes,string $method,string $path): ?array {
  foreach($routes as $r){
    if($r['m']!==$method)continue;
    $params=legacyParams($r['p'],$path);
    if($params!==null)return [$r,$params];
  }
  return null;
}
$registered=[];
foreach($patterns as $i=>[$method,$pattern])
  $registered[]=['m'=>$method,'p'=>$pattern,'fn'=>$i,'public'=>false,'minLevel'=>3];
$registry=new KhatyarRouteRegistry($registered);
foreach($patterns as [$method,$pattern]){
  $path=preg_replace('/\\{\\w+\\}/','sample-123',$pattern);
  foreach([$path,$path."\n",$path.'/extra'] as $candidate)
    check($registry->resolve($method,$candidate)===legacyResolve($registered,$method,$candidate),'Registry precedence '.$method.' '.$pattern);
}
$fixture=[
 ['m'=>'GET','p'=>'/api/a/{id}','fn'=>'dynamic','public'=>false,'minLevel'=>3],
 ['m'=>'GET','p'=>'/api/a/fixed','fn'=>'literal','public'=>true,'minLevel'=>99],
 ['m'=>'GET','p'=>'/api/a/{id}','fn'=>'duplicate','public'=>true,'minLevel'=>99],
 ['m'=>'POST','p'=>'/api/a/fixed','fn'=>'post','public'=>false,'minLevel'=>3]
];
$registry=new KhatyarRouteRegistry($fixture);
check($registry->duplicates()===['GET /api/a/{id}'],'Duplicate inventory');
foreach(['GET','POST','DELETE'] as $method)
 foreach(['/api/a/fixed','/api/a/fixed'."\n",'/api/a/1','/api/a/missing/extra'] as $path)
   check($registry->resolve($method,$path)===legacyResolve($fixture,$method,$path),'Registry overlap and permission parity');
check(count(array_filter($patterns,static fn($r)=>$r===['GET','/api/admin/attendance-report']))===1,'Exactly one canonical attendance report registration');
// Critical fast paths must precede the optional class loader and route registration.
$autoload=strpos($src,'spl_autoload_register(');
foreach(["if (\$path === '/api/live'", "if (\$path === '/health'", "if (\$path === '/api/session/web-activity'", "if (strpos(\$path, '/api') !== 0)"] as $marker)
 check(strpos($src,$marker)!==false&&strpos($src,$marker)<$autoload,'Early fast path '.$marker);
check(strpos($src,'require "$ROOT/lib/routes.php"')>$autoload,'Core route bootstrap order');
check(str_contains($src,"'school_complaints_routes.php'=>['/api/school-complaints']"),'Scoped school complaints module');
check(str_contains($src,'presence_reverse_geocode.php'),'Shared presence helper retained');
$routes=file_get_contents(__DIR__.'/../lib/routes.php');
check(str_contains($routes,"$". "GLOBALS['KHATYAR_HTTP_ROUTE_PATH']??null"),'CLI full route registration preserved');
$deploy=file_get_contents(__DIR__.'/../../.github/workflows/deploy-php.yml');
check(str_contains($deploy,"'OperationalQueryIndexes.php' => 'OperationalQueryIndexes.php',"),'Protected installer mapping');
check(str_contains($deploy,'lib/OperationalQueryIndexes.php lib/WorkReportReadScope.php'),'Mandatory payload reconciliation');
check(str_contains($deploy,'DashboardDiscipline.php OperationalQueryIndexes.php WorkReportReadScope.php'),'Protected module staging and verification');
check(!str_contains($deploy,'response="$(curl --silent --show-error --max-time 45 --retry 2'),'One-use migration cannot be replayed');
check(str_contains($deploy,'--data-urlencode "manifest='),'Expected checksum manifest transmitted');
check(str_contains($deploy,'tempnam(')&&str_contains($deploy,'atomic rename failed'),'Protected files staged and atomically replaced');
check(!str_contains($deploy,'copy(\$src, \$dst)'),'Never copy directly over a protected live file');
check(str_contains($deploy,'remote_tmp=')&&str_contains($deploy,'mv %s %s'),'Public PHP is renamed after complete transfer');
check(str_contains($deploy,"'AttendanceGate.php' => 'AttendanceGate.php',"),'Protected attendance gate installer mapping');
check(str_contains($deploy,'lib/school_service_sepand.php lib/AttendanceGate.php lib/RadioShiftGate.php'),'Mandatory attendance gate payload reconciliation');
check(str_contains($deploy,'PresenceChallengeGuard.php AttendanceGate.php school_service_sepand.php'),'Attendance gate staging');
check(str_contains($deploy,'PresenceChallengeGuard.php AttendanceGate.php OrganizationWorkPlacement.php'),'Attendance gate verification');
echo "PASS router parity: ".count($patterns)." registered patterns, $cases comparisons, bootstrap isolation and deploy protection\n";
