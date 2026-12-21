<?php
// Run: php php/tests/search_cache_access_test.php
class Db {
  public static array $calls=[];
  public static array $revisions=[3=>1,5=>1];
  public static int $revisionSchema=1;
  public static int $released=0;
  public static array $bills=[['id'=>90,'bill_id'=>'B90','pay_id'=>'P90','status'=>'پرداخت‌نشده','reason'=>'آبونمان','person_title'=>'A Driver','national_id'=>'0012345678','phone'=>'555','amount'=>200,'pay_date'=>'1405/01/01','paid_date'=>null,'plate'=>'12ت345-12','driver_id'=>11,'vehicle_id'=>21]];
  public static array $photos=[['driver_id'=>11,'driver_photo_path'=>'uploads/driver-profiles/0012345678.jpg','driver_photo_updated_at'=>'2026-12-01 10:00:00']];
  public static function reset(): void { self::$calls=[]; self::$released=0; }
  public static function all(string $sql, array $args=[]): array {
    self::$calls[]=['all',$sql,$args];
    if (str_contains($sql,'SELECT id FROM `lines`')) return [['id'=>3],['id'=>5]];
    if (str_contains($sql,'search_cache_revision_meta')) return str_contains($sql,'NULL AS line_id')?[['schema_version'=>self::$revisionSchema,'line_id'=>null,'revision'=>null]]:array_map(fn($id)=>['schema_version'=>self::$revisionSchema,'line_id'=>$id,'revision'=>self::$revisions[$id]??1],$args);
    if (str_contains($sql,'SELECT id,code,origin,destination')) return array_values(array_filter([['id'=>3,'code'=>'L3'],['id'=>5,'code'=>'L5']],fn($row)=>in_array($row['id'],$args,true)));
    if (str_contains($sql,'SELECT DISTINCT d.id')) return in_array(3,$args,true)?[['id'=>11,'first_name'=>'A','last_name'=>'Driver','national_id'=>'0012345678','mobile'=>'555','father_name'=>'Father','smart_no'=>'S1','gender'=>'x','driver_type'=>'راننده','operating_code'=>'OP1','op_lic_status'=>'فعال','op_lic_expire'=>null,'taxi_lic_status'=>'فعال','taxi_lic_expire'=>null,'taxi_lic_issue'=>null,'vehicle_id'=>21,'vehicle_plate'=>'12ت345-12','vehicle_model_name'=>'Taxi','vehicle_model_year'=>'2020','vehicle_line_id'=>3,'vehicle_line_code'=>'L3','vehicle_line_origin'=>'A','vehicle_line_destination'=>'B','line_code_in_line'=>'11','vehicle_role'=>'driver','vehicle_shift'=>'morning','tech_inspection_expire'=>null,'insurance_expire'=>null,'beneficiary_national_id'=>'0012345678','owner_national_id'=>'0012345678','beneficiary_name'=>'A Driver']]:[];
    if (str_contains($sql,'SELECT v.id')) return in_array(3,$args,true)?[['id'=>21,'plate'=>'12ت345-12','model_name'=>'Taxi','model_year'=>'2020','line_id'=>3,'line_text'=>'L3','tech_inspection_expire'=>null,'insurance_expire'=>null,'owner_national_id'=>'0012345678','beneficiary_national_id'=>'0012345678','line_code'=>'L3','line_origin'=>'A','line_destination'=>'B']]:[];
    if (str_contains($sql,'SELECT t.id,t.driver_id')) return [];
    if (str_contains($sql,'SELECT driver_id,photo_path AS')) return array_values(array_filter(self::$photos,fn($row)=>in_array($row['driver_id'],$args,true)));
    if (str_contains($sql,'SHOW COLUMNS FROM bills')) return array_map(fn($field)=>['Field'=>$field],['id','bill_id','pay_id','status','reason','person_title','national_id','phone','amount','pay_date','paid_date','plate','driver_id','vehicle_id']);
    if (str_contains($sql,'SELECT DISTINCT b.id')) return self::$bills;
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
function _driver_photo_url_from_row(array $row): ?string { return empty($row['driver_photo_path'])?null:'/api/media?path='.rawurlencode($row['driver_photo_path']).'&v='.rawurlencode((string)($row['driver_photo_updated_at']??'1')); }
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
if(array_column($admin['lines'],'id')!==[3,5]||count($admin['drivers'])!==1||count($admin['vehicles'])!==1||count($admin['bills'])!==1||!isset($admin['temp_lines'])||empty($admin['versioned'])||empty($admin['etag']))throw new RuntimeException('Unassigned admin must receive the complete authorized, versioned line cache');
$cachedDriver=$admin['drivers'][0];
if(($cachedDriver['father_name']??'')!=='Father'||($cachedDriver['vehicle']['plate']??'')!=='12ت345-12'||($cachedDriver['photo_url']??'')!=='/api/media?path=uploads%2Fdriver-profiles%2F0012345678.jpg&v=2026-12-01%2010%3A00%3A00')throw new RuntimeException('Authorized driver cache must include imported profile, vehicle, and portrait URL');
if(($admin['bills'][0]['pay_url']??'')!=='https://epay.mashhad.ir/CityUsers/OnLineBillPay.aspx?BillId=B90&PayId=P90&Cell=555')throw new RuntimeException('Offline subscription bill must retain its live payment URL');
foreach(Db::$calls as $call)if($call[0]==='all'&&str_contains($call[1],'SELECT DISTINCT d.id'))if($call[2]!==[3,5,3,5,3,5])throw new RuntimeException('Admin driver query escaped resolved line scope');
$driverQuery=null;foreach(Db::$calls as $call)if($call[0]==='all'&&str_contains($call[1],'SELECT DISTINCT d.id'))$driverQuery=$call[1];
if(!$driverQuery||str_contains($driverQuery,'d.plate')||!str_contains($driverQuery,'temp_line_drivers')||!str_contains($driverQuery,'NULL vehicle_plate'))throw new RuntimeException('Search-cache driver query must avoid unsupported/unscoped plate data and include authorized temporary drivers');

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
Db::$revisions=[3=>1,5=>1];$_SERVER['HTTP_IF_NONE_MATCH']=$admin['etag'];Db::$revisionSchema=2;Db::reset();
$changedSchema=$search([],[],['id'=>1,'is_admin'=>1,'line_ids'=>null]);
if(($changedSchema['etag']??'')===$admin['etag'])throw new RuntimeException('Revision schema change must invalidate cached payload validators');
unset($_SERVER['HTTP_IF_NONE_MATCH']);Db::$revisionSchema=1;Db::$revisions=[3=>1,5=>1];

Db::reset();
$empty=$search([],[],['id'=>2,'is_admin'=>0,'line_ids'=>[]]);
if($empty['drivers']!==[]||$empty['vehicles']!==[]||$empty['lines']!==[]||$empty['bills']!==[]||$empty['temp_lines']!==[]||empty($empty['versioned'])||empty($empty['etag']))throw new RuntimeException('Unassigned non-admin must receive an empty cache with a revision validator');
foreach(Db::$calls as $call)if($call[0]==='all'&&(str_contains($call[1],'SELECT id,code,origin,destination')||str_contains($call[1],'SELECT DISTINCT d.id')||str_contains($call[1],'SELECT v.id')))throw new RuntimeException('Empty line scope must not read line, driver, or vehicle payloads');

Db::reset();
$scoped=$search([],[],['id'=>3,'is_admin'=>0,'line_ids'=>[3]]);
if(count($scoped['lines'])!==1||count($scoped['drivers'])!==1||count($scoped['vehicles'])!==1)throw new RuntimeException('Assigned user cache should use only assigned lines');
foreach(Db::$calls as $call)if($call[0]==='all'&&str_contains($call[1],'SELECT DISTINCT d.id'))if($call[2]!==[3,3,3])throw new RuntimeException('Assigned user query escaped line scope');

// The versioned paginated contract keeps the legacy validator distinct,
 // validates offset/snapshot, and retains authorization on every page.
$_GET=['batch'=>'1'];Db::reset();
$page=$search([],[],['id'=>3,'is_admin'=>0,'line_ids'=>[3]]);
if(!array_key_exists('next_offset',$page)||$page['next_offset']!==null||$page['etag']===$scoped['etag'])throw new RuntimeException('Batch validator/terminal page invalid');
foreach(Db::$calls as $call)if($call[0]==='all'&&(str_contains($call[1],'SELECT DISTINCT d.id')||str_contains($call[1],'SELECT v.id')))if(!str_contains($call[1],'LIMIT 751 OFFSET 0'))throw new RuntimeException('Batch query must be bounded');
$_GET=['batch'=>'1','offset'=>'750','snapshot'=>$page['etag']];Db::reset();
$next=$search([],[],['id'=>3,'is_admin'=>0,'line_ids'=>[3]]);
if($next['etag']!==$page['etag'])throw new RuntimeException('Next page changed validator');
$_GET['snapshot']='wrong';try{$search([],[],['id'=>3,'is_admin'=>0,'line_ids'=>[3]]);throw new RuntimeException('Wrong snapshot accepted');}catch(RuntimeException $e){if($e->getCode()!==409)throw $e;}
$_GET=['batch'=>'1','offset'=>'-1'];try{$search([],[],['id'=>3,'is_admin'=>0,'line_ids'=>[3]]);throw new RuntimeException('Bad offset accepted');}catch(RuntimeException $e){if($e->getCode()!==422)throw $e;}
$_GET=[];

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
