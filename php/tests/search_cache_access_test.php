<?php
// Run: php php/tests/search_cache_access_test.php
class Db {
  public static array $calls=[];
  public static array $revisions=[3=>1,5=>1];
  public static int $released=0;
  public static function reset(): void { self::$calls=[]; self::$released=0; }
  public static function all(string $sql, array $args=[]): array {
    self::$calls[]=['all',$sql,$args];
    if (str_contains($sql,'SELECT id FROM `lines`')) return [['id'=>3],['id'=>5]];
    if (str_contains($sql,'search_cache_revision_meta')) return str_contains($sql,'NULL AS line_id')?[['schema_version'=>1,'line_id'=>null,'revision'=>null]]:array_map(fn($id)=>['schema_version'=>1,'line_id'=>$id,'revision'=>self::$revisions[$id]??1],$args);
    if (str_contains($sql,'SELECT id,code,origin,destination')) return array_values(array_filter([['id'=>3,'code'=>'L3'],['id'=>5,'code'=>'L5']],fn($row)=>in_array($row['id'],$args,true)));
    if (str_contains($sql,'SELECT DISTINCT d.id')) return in_array(3,$args,true)?[['id'=>11,'first_name'=>'A','last_name'=>'Driver','national_id'=>'0012345678','mobile'=>'555','plate'=>'12ت345-12']]:[];
    if (str_contains($sql,'SELECT v.id')) return in_array(3,$args,true)?[['id'=>21,'plate'=>'12ت345-12','model_name'=>'Taxi']]:[];
    throw new RuntimeException('Unexpected query: '.$sql);
  }
  public static function one(string $sql, array $args=[]): ?array {
    self::$calls[]=['one',$sql,$args];
    if (str_contains($sql,'FROM drivers WHERE national_id=')) return ['id'=>11];
    return null;
  }
  public static function releaseIdle(): void { self::$released++; }
}
class NotModifiedSignal extends RuntimeException { public function __construct(public string $etag){parent::__construct('not modified',304);} }
class Http {
  public static function error(string $message, int $code): never { throw new RuntimeException($message,$code); }
  public static function notModified(string $etag): never { throw new NotModifiedSignal($etag); }
}
class Media { public static array $served=[]; public static function serve(string $path): void { self::$served[]=$path; } }
function route(string $method,string $path,callable $handler): void { $GLOBALS['routes'][$path]=$handler; }
function user_line_ids(array $user): ?array { return $user['line_ids']??null; }
function _taxi12_plate_norm($value): string { return (string)$value; }
function _digits_only($value): string { return preg_replace('/\D/','',(string)$value); }
function _driver_photo_access(int $driverId,array $user): void {
  $GLOBALS['photo_access_calls'][]=[$driverId,$user['id']??null];
  if (!empty($GLOBALS['deny_photo'])) Http::error('forbidden',403);
}

$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,"route('GET', '/api/my/search-cache'");
$end=strpos($source,"route('GET', '/api/my/checkin-config'",$start);
if($start===false||$end===false)throw new RuntimeException('Search-cache route boundaries not found');
eval(substr($source,$start,$end-$start));
$search=$GLOBALS['routes']['/api/my/search-cache'];

Db::reset();
$admin=$search([],[],['id'=>1,'is_admin'=>1,'line_ids'=>null]);
if(array_column($admin['lines'],'id')!==[3,5]||count($admin['drivers'])!==1||count($admin['vehicles'])!==1||empty($admin['versioned'])||empty($admin['etag']))throw new RuntimeException('Unassigned admin must receive the complete authorized, versioned line cache');
foreach(Db::$calls as $call)if($call[0]==='all'&&str_contains($call[1],'SELECT DISTINCT d.id'))if($call[2]!==[3,5,3,5,3,5])throw new RuntimeException('Admin driver query escaped resolved line scope');
$driverQuery=null;foreach(Db::$calls as $call)if($call[0]==='all'&&str_contains($call[1],'SELECT DISTINCT d.id'))$driverQuery=$call[1];
if(!$driverQuery||str_contains($driverQuery,'d.plate')||!str_contains($driverQuery,'temp_line_drivers')||!str_contains($driverQuery,'NULL plate'))throw new RuntimeException('Search-cache driver query must avoid unsupported/unscoped plate data and include authorized temporary drivers');

$_SERVER['HTTP_IF_NONE_MATCH']=$admin['etag'];Db::reset();
try{$search([],[],['id'=>1,'is_admin'=>1,'line_ids'=>null]);throw new RuntimeException('Unchanged scoped cache did not return 304');}
catch(NotModifiedSignal $e){if($e->etag!==$admin['etag'])throw $e;}
foreach(Db::$calls as $call)if($call[0]==='all'&&(str_contains($call[1],'SELECT DISTINCT d.id')||str_contains($call[1],'SELECT v.id')))throw new RuntimeException('304 path performed a large driver or vehicle query');
$_SERVER['HTTP_IF_NONE_MATCH']=$admin['etag'];Db::reset();
$changedScope=$search([],[],['id'=>1,'is_admin'=>1,'role_id'=>4,'line_ids'=>[3]]);
if(($changedScope['scope']??'')===$admin['scope']||($changedScope['etag']??'')===$admin['etag'])throw new RuntimeException('Changing permitted lines must change the cache scope and ETag');
$_SERVER['HTTP_IF_NONE_MATCH']=$admin['etag'];Db::$revisions[3]=2;Db::reset();
$changedData=$search([],[],['id'=>1,'is_admin'=>1,'line_ids'=>null]);
if(($changedData['etag']??'')===$admin['etag'])throw new RuntimeException('Line revision change must change the cache ETag');
unset($_SERVER['HTTP_IF_NONE_MATCH']);Db::$revisions=[3=>1,5=>1];

Db::reset();
$empty=$search([],[],['id'=>2,'is_admin'=>0,'line_ids'=>[]]);
if($empty['drivers']!==[]||$empty['vehicles']!==[]||$empty['lines']!==[]||empty($empty['versioned'])||empty($empty['etag']))throw new RuntimeException('Unassigned non-admin must receive an empty cache with a revision validator');
foreach(Db::$calls as $call)if($call[0]==='all'&&(str_contains($call[1],'SELECT id,code,origin,destination')||str_contains($call[1],'SELECT DISTINCT d.id')||str_contains($call[1],'SELECT v.id')))throw new RuntimeException('Empty line scope must not read line, driver, or vehicle payloads');

Db::reset();
$scoped=$search([],[],['id'=>3,'is_admin'=>0,'line_ids'=>[3]]);
if(count($scoped['lines'])!==1||count($scoped['drivers'])!==1||count($scoped['vehicles'])!==1)throw new RuntimeException('Assigned user cache should use only assigned lines');
foreach(Db::$calls as $call)if($call[0]==='all'&&str_contains($call[1],'SELECT DISTINCT d.id'))if($call[2]!==[3,3,3])throw new RuntimeException('Assigned user query escaped line scope');

$start=strpos($source,"route('GET', '/api/media'");
$end=strpos($source,'function _live_location_sql',$start);
if($start===false||$end===false)throw new RuntimeException('Media route boundaries not found');
eval(substr($source,$start,$end-$start));
$media=$GLOBALS['routes']['/api/media'];$GLOBALS['photo_access_calls']=[];$GLOBALS['deny_photo']=false;Media::$served=[];
$_GET=['path'=>'uploads/driver-profiles/0012345678.jpg'];
$media([],[],['id'=>7]);
if($GLOBALS['photo_access_calls']!==[[11,7]]||Media::$served!==['uploads/driver-profiles/0012345678.jpg']||Db::$released!==1)throw new RuntimeException('Driver portrait must authorize its owner line before streaming');

$GLOBALS['deny_photo']=true;Media::$served=[];
try{$media([],[],['id'=>8]);throw new RuntimeException('Unauthorized driver portrait was served');}catch(RuntimeException $e){if($e->getCode()!==403)throw $e;}
if(Media::$served)throw new RuntimeException('Unauthorized driver portrait reached media streaming');

$GLOBALS['deny_photo']=false;$GLOBALS['photo_access_calls']=[];Media::$served=[];$_GET=['path'=>'uploads/users/avatar.jpg'];
$media([],[],['id'=>7]);
if($GLOBALS['photo_access_calls']||Media::$served!==['uploads/users/avatar.jpg'])throw new RuntimeException('Non-driver media must retain its existing authenticated flow');

$_GET=['path'=>['uploads/driver-profiles/0012345678.jpg']];
try{$media([],[],['id'=>7]);throw new RuntimeException('Non-string media path was accepted');}catch(RuntimeException $e){if($e->getCode()!==400)throw $e;}
echo "PASS: scoped search-cache contents and driver portrait line authorization\n";
