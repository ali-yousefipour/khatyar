<?php
// Run only against the dedicated disposable MySQL database in CI.
$dsn=getenv('SEARCH_CACHE_TEST_DSN');
if(!$dsn||!str_contains($dsn,'dbname=search_cache_test;'))throw new RuntimeException('Dedicated search_cache_test database required');
$db=new PDO($dsn,getenv('SEARCH_CACHE_TEST_USER'),getenv('SEARCH_CACHE_TEST_PASS'),[
  PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false,
]);
if($db->query('SELECT DATABASE()')->fetchColumn()!=='search_cache_test')throw new RuntimeException('Unsafe MySQL test database');
foreach(['trg_search_cache_lines_ai','trg_search_cache_lines_au','trg_search_cache_lines_bd','trg_search_cache_vehicles_ai','trg_search_cache_vehicles_au','trg_search_cache_vehicles_bd','trg_search_cache_vehicle_drivers_ai','trg_search_cache_vehicle_drivers_au','trg_search_cache_vehicle_drivers_bd','trg_search_cache_drivers_ai','trg_search_cache_drivers_au','trg_search_cache_drivers_bd','trg_search_cache_temp_drivers_ai','trg_search_cache_temp_drivers_au','trg_search_cache_temp_drivers_bd','trg_search_cache_bills_ai','trg_search_cache_bills_au','trg_search_cache_bills_bd','trg_search_cache_driver_photos_ai','trg_search_cache_driver_photos_au','trg_search_cache_driver_photos_bd'] as $trigger)$db->exec('DROP TRIGGER IF EXISTS `'.$trigger.'`');
foreach(['search_cache_revision_meta','search_cache_line_revisions','driver_profile_photos','bills','temp_line_drivers','vehicle_drivers','vehicles','drivers','lines'] as $table)$db->exec('DROP TABLE IF EXISTS `'.$table.'`');
$db->exec("CREATE TABLE `lines`(id INT PRIMARY KEY,code VARCHAR(40),origin VARCHAR(200),destination VARCHAR(200),status VARCHAR(40)) ENGINE=InnoDB");
$db->exec("CREATE TABLE drivers(id INT PRIMARY KEY,national_id VARCHAR(10),first_name VARCHAR(100),last_name VARCHAR(100),father_name VARCHAR(100),birth_date VARCHAR(20),gender VARCHAR(20),mobile VARCHAR(20),address VARCHAR(400),smart_no VARCHAR(40),taxi_lic_issue VARCHAR(20),taxi_lic_expire VARCHAR(20),taxi_lic_status VARCHAR(60),operating_code VARCHAR(40),op_lic_issue VARCHAR(20),op_lic_expire VARCHAR(20),op_lic_status VARCHAR(60),driver_type VARCHAR(60),updated_at DATETIME NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE vehicles(id INT PRIMARY KEY,plate VARCHAR(40),vin VARCHAR(60),chassis VARCHAR(60),engine VARCHAR(60),model_name VARCHAR(120),model_year VARCHAR(20),color VARCHAR(40),fuel VARCHAR(40),capacity INT NULL,line_id INT NULL,owner_national_id VARCHAR(10),ownership_type VARCHAR(60),operating_code VARCHAR(40) NULL,tech_inspection_expire VARCHAR(20) NULL,insurance_expire VARCHAR(20) NULL,line_text VARCHAR(200) NULL,beneficiary_national_id VARCHAR(10) NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE vehicle_drivers(id INT PRIMARY KEY,vehicle_id INT,driver_id INT,role VARCHAR(20),shift VARCHAR(20),line_code_in_line VARCHAR(40)) ENGINE=InnoDB");
$db->exec("CREATE TABLE bills(id INT PRIMARY KEY,bill_id VARCHAR(40),pay_id VARCHAR(40),status VARCHAR(60),reason VARCHAR(200),person_title VARCHAR(200),national_id VARCHAR(10),phone VARCHAR(20),amount BIGINT,pay_date VARCHAR(20),paid_date VARCHAR(20),plate VARCHAR(40),operating_code VARCHAR(40),line_text VARCHAR(200),driver_id INT NULL,vehicle_id INT NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE temp_line_drivers(id INT PRIMARY KEY,driver_id INT,line_id INT,is_active TINYINT NOT NULL DEFAULT 1,line_code_in_line VARCHAR(40),note VARCHAR(255),created_at DATETIME NULL) ENGINE=InnoDB");
$db->exec("INSERT INTO `lines`(id,code,origin,destination,status) VALUES(1,'L1','A','B','active'),(2,'L2','C','D','active')");
$migration=file_get_contents(__DIR__.'/../migrations/20261216_search_cache_revisions.sql');
if($migration===false)throw new RuntimeException('Revision migration missing');
$migration=preg_replace('/^\s*--.*$/m','',$migration);
foreach(explode(';',$migration) as $statement){$statement=trim($statement);if($statement!=='')$db->exec($statement);}
$revision=static function(int $lineId)use($db):int{$st=$db->prepare('SELECT revision FROM search_cache_line_revisions WHERE line_id=?');$st->execute([$lineId]);$value=$st->fetchColumn();if($value===false)throw new RuntimeException('Revision row missing for line '.$lineId);return(int)$value;};
$expect=static function(int $lineId,int $expected,string $message)use($revision):void{if($revision($lineId)!==$expected)throw new RuntimeException($message.' (line '.$lineId.', got '.$revision($lineId).')');};
$expect(1,2,'seed line revision includes migration invalidation');$expect(2,2,'second seed line revision includes migration invalidation');
$db->exec("UPDATE `lines` SET origin='A2' WHERE id=1");$expect(1,3,'relevant line field bumps revision');
$db->exec("UPDATE `lines` SET status='inactive' WHERE id=1");$expect(1,3,'irrelevant line field does not bump revision');
$db->exec("INSERT INTO drivers(id,national_id,first_name,last_name,mobile,gender,updated_at) VALUES(11,'0012345678','A','Driver','555','x',NULL),(12,'0098765432','B','Driver','777','x',NULL)");
$expect(1,3,'unassigned driver does not bump line revision');
$db->exec("INSERT INTO vehicles(id,plate,model_name,model_year,color,line_id,line_text) VALUES(21,'12T345-12','Taxi','2020','blue',1,NULL)");$expect(1,4,'vehicle insert bumps its line');
$db->exec("INSERT INTO vehicle_drivers(id,vehicle_id,driver_id,role,shift) VALUES(31,21,11,'driver','day')");$expect(1,5,'vehicle-driver insert bumps its line');
$db->exec("UPDATE drivers SET first_name='A2' WHERE id=11");$expect(1,6,'driver profile change bumps assigned line');
$db->exec("UPDATE drivers SET updated_at=NOW() WHERE id=11");$expect(1,6,'non-payload driver timestamp does not bump revision');
$db->exec("INSERT INTO temp_line_drivers(id,driver_id,line_id,is_active,line_code_in_line,note) VALUES(41,12,2,1,'T2','note')");$expect(2,3,'temporary driver insert bumps its line');
$db->exec("UPDATE temp_line_drivers SET note='changed' WHERE id=41");$expect(2,3,'non-payload temporary assignment note does not bump revision');
$db->exec("UPDATE temp_line_drivers SET line_id=1 WHERE id=41");$expect(1,7,'temporary driver line reassignment bumps new line');$expect(2,4,'temporary driver line reassignment bumps old line');
$db->exec("UPDATE temp_line_drivers SET is_active=0 WHERE id=41");$expect(1,8,'temporary driver deactivation bumps line');
$db->exec("INSERT INTO temp_line_drivers(id,driver_id,line_id,is_active,line_code_in_line,note) VALUES(42,12,2,1,'T2','note')");$expect(2,5,'active temporary driver insertion bumps line');
$db->exec("UPDATE vehicles SET color='red' WHERE id=21");$expect(1,8,'non-payload vehicle field does not bump revision');
$db->exec("UPDATE vehicles SET plate='12T346-12' WHERE id=21");$expect(1,9,'vehicle plate change bumps line');
$db->exec("UPDATE vehicles SET line_id=2 WHERE id=21");$expect(1,10,'vehicle reassignment bumps old line');$expect(2,6,'vehicle reassignment bumps new line');
$db->exec("UPDATE vehicle_drivers SET role='helper' WHERE id=31");$expect(2,6,'non-payload assignment role does not bump revision');
$db->exec("UPDATE vehicle_drivers SET driver_id=12 WHERE id=31");$expect(2,7,'driver reassignment bumps line');
$db->exec("UPDATE drivers SET mobile='778' WHERE id=12");$expect(2,8,'driver mobile change bumps primary and temporary line once');
$db->exec("UPDATE drivers SET gender='y' WHERE id=12");$expect(2,8,'non-payload driver field does not bump revision');
$db->exec("DELETE FROM vehicle_drivers WHERE id=31");$expect(2,9,'assignment deletion bumps line');
$db->exec("DELETE FROM vehicles WHERE id=21");$expect(2,10,'vehicle deletion bumps line');
$db->exec("DELETE FROM drivers WHERE id=12");$expect(2,11,'driver deletion bumps active temporary line');
$db->exec("DELETE FROM temp_line_drivers WHERE id=42");$expect(2,12,'temporary assignment deletion bumps line');
$db->exec("INSERT INTO `lines`(id,code,origin,destination,status) VALUES(3,'L3','E','F','active')");$expect(3,1,'new line receives a revision row');
$before=[$revision(1),$revision(2),$revision(3)];
foreach(explode(';',$migration) as $statement){$statement=trim($statement);if($statement!=='')$db->exec($statement);}
if([$revision(1),$revision(2),$revision(3)]!==[$before[0]+1,$before[1]+1,$before[2]+1])throw new RuntimeException('Rerunning revision migration must invalidate existing cache snapshots exactly once');
$meta=$db->query('SELECT schema_version FROM search_cache_revision_meta WHERE id=1')->fetchColumn();
if((int)$meta!==1)throw new RuntimeException('Revision schema readiness marker missing');
$extended=file_get_contents(__DIR__.'/../migrations/20261217_search_cache_imported_data_revisions.sql');
if($extended===false)throw new RuntimeException('Imported-data revision migration missing');
$extended=preg_replace('/^\s*--.*$/m','',$extended);
$beforeExtended=[$revision(1),$revision(2),$revision(3)];
foreach(explode(';',$extended) as $statement){$statement=trim($statement);if($statement!=='')$db->exec($statement);}
if([$revision(1),$revision(2),$revision(3)]!==[$beforeExtended[0]+1,$beforeExtended[1]+1,$beforeExtended[2]+1])throw new RuntimeException('Imported-data migration must invalidate all line cache validators once');
$meta=$db->query('SELECT schema_version FROM search_cache_revision_meta WHERE id=1')->fetchColumn();
if((int)$meta!==2)throw new RuntimeException('Imported-data revision schema marker missing');
$db->exec("INSERT INTO drivers(id,national_id,first_name,last_name,mobile) VALUES(99,'0011223344','C','Driver','999')");
$db->exec("INSERT INTO vehicles(id,plate,model_name,model_year,color,line_id,line_text,insurance_expire,tech_inspection_expire,owner_national_id,beneficiary_national_id) VALUES(199,'12T999-12','Taxi','2022','white',1,NULL,NULL,NULL,'0011223344','0011223344')");
$db->exec("INSERT INTO vehicle_drivers(id,vehicle_id,driver_id,role,shift,line_code_in_line) VALUES(299,199,99,'driver','day','99')");
$current=$revision(1);$db->exec("UPDATE vehicles SET insurance_expire='1405/09/20' WHERE id=199");$expect(1,$current+1,'insurance import change bumps line revision');
$current=$revision(1);$db->exec("UPDATE drivers SET taxi_lic_status='فعال',taxi_lic_issue='1405/01/01' WHERE id=99");$expect(1,$current+1,'taxi license import change bumps line revision');
$current=$revision(1);$db->exec("UPDATE vehicle_drivers SET role='helper',shift='evening',line_code_in_line='99-2' WHERE id=299");$expect(1,$current+1,'vehicle role and shift import change bumps line revision');
$current=$revision(1);$db->exec("INSERT INTO bills(id,bill_id,status,national_id,plate,amount,driver_id,vehicle_id) VALUES(999,'B999','پرداخت‌نشده','0011223344','12T999-12',300,99,199)");$expect(1,$current+1,'new imported subscription bill bumps line revision once');
$current=$revision(1);$db->exec("UPDATE bills SET status='پرداخت شده' WHERE id=999");$expect(1,$current+1,'bill status change bumps line revision');
$current=$revision(1);$db->exec("DELETE FROM bills WHERE id=999");$expect(1,$current+1,'bill removal bumps line revision');
$current=$revision(1);$db->exec("INSERT INTO driver_profile_photos(driver_id,photo_path,captured_by,confirmed_at) VALUES(99,'uploads/driver-profiles/0011223344.jpg',1,NOW())");$expect(1,$current+1,'driver portrait insertion bumps line revision');
$current=$revision(1);$db->exec("UPDATE driver_profile_photos SET photo_path='uploads/driver-profiles/0011223345.jpg',updated_at=NOW() WHERE driver_id=99");$expect(1,$current+1,'driver portrait change bumps line revision');
$current=$revision(1);$db->exec("DELETE FROM driver_profile_photos WHERE driver_id=99");$expect(1,$current+1,'driver portrait removal bumps line revision');

final class Db {
  public static PDO $connection;
  public static array $queries=[];
  public static function all(string $sql,array $args=[]):array{self::$queries[]=$sql;$st=self::$connection->prepare($sql);$st->execute($args);return $st->fetchAll(PDO::FETCH_ASSOC);}
  public static function one(string $sql,array $args=[]):?array{self::$queries[]=$sql;$st=self::$connection->prepare($sql);$st->execute($args);$row=$st->fetch(PDO::FETCH_ASSOC);return $row===false?null:$row;}
}
final class SearchCacheNotModified extends RuntimeException {public function __construct(public string $etag){parent::__construct('not modified',304);}}
final class Http {public static function notModified(string $etag):never{throw new SearchCacheNotModified($etag);}}
function route(string $method,string $path,callable $handler):void{$GLOBALS['searchCacheRoute']=$handler;}
function user_line_ids(array $user):?array{return $GLOBALS['searchCacheLines'];}
function _taxi12_plate_norm($value):string{return (string)$value;}
function _digits_only($value):string{return preg_replace('/\D/','',(string)$value);}
function _driver_photo_url_from_row(array $row):?string{return empty($row['driver_photo_path'])?null:'/api/media?path='.rawurlencode($row['driver_photo_path']);}
Db::$connection=$db;
$db->exec("INSERT INTO drivers(id,national_id,first_name,last_name,mobile,gender) VALUES(111,'0012345678','A','Primary','555','x'),(112,'0098765432','B','Temp with outside vehicle','777','x'),(113,'0033333333','C','Other line temp','888','x')");
$db->exec("INSERT INTO vehicles(id,plate,model_name,model_year,color,line_id,line_text) VALUES(122,'12T345-12','Taxi','2020','blue',1,NULL),(123,'12T678-12','Taxi','2021','red',2,NULL)");
$db->exec("INSERT INTO vehicle_drivers(id,vehicle_id,driver_id,role,shift) VALUES(132,122,111,'driver','day'),(133,123,112,'driver','day')");
$db->exec("INSERT INTO temp_line_drivers(id,driver_id,line_id,is_active,line_code_in_line,note) VALUES(143,112,1,1,'T1','note'),(144,113,2,1,'T2','note')");
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,"route('GET', '/api/my/search-cache'");$end=strpos($source,"route('GET', '/api/my/checkin-config'",$start);
if($start===false||$end===false)throw new RuntimeException('Search-cache route anchors missing');
$helperStart=strpos($source,'function jalali_to_gregorian(');$helperEnd=strpos($source,'// همهٔ مقام‌های بالاسری',$helperStart);
if($helperStart===false||$helperEnd===false)throw new RuntimeException('Search-cache date helper anchors missing');
eval(substr($source,$helperStart,$helperEnd-$helperStart));
eval(substr($source,$start,$end-$start));$search=$GLOBALS['searchCacheRoute'];
$GLOBALS['searchCacheLines']=[];$_SERVER['HTTP_IF_NONE_MATCH']='';
$emptyScope=$search([],[],['id'=>71,'role_id'=>4,'level'=>2,'is_admin'=>0,'role_title'=>'line user','zone_id'=>9]);
if($emptyScope['lines']!==[]||$emptyScope['drivers']!==[]||$emptyScope['vehicles']!==[]||empty($emptyScope['versioned']))throw new RuntimeException('An empty line scope must still receive a revision validator');
$GLOBALS['searchCacheLines']=[1];$_SERVER['HTTP_IF_NONE_MATCH']=$emptyScope['etag'];
$lineOne=$search([],[],['id'=>71,'role_id'=>4,'level'=>2,'is_admin'=>0,'role_title'=>'line user','zone_id'=>9]);
$driverIds=array_values(array_unique(array_map('intval',array_column($lineOne['drivers'],'id'))));sort($driverIds);
if($lineOne['scope']===$emptyScope['scope']||$driverIds!==[99,111,112]||array_map('intval',array_column($lineOne['vehicles'],'id'))!==[122,199]||array_map('intval',array_column($lineOne['lines'],'id'))!==[1]||empty($lineOne['versioned']))throw new RuntimeException('Online cache must include only assigned-line and authorized temporary drivers');
$importedDriver=null;foreach($lineOne['drivers'] as $row)if((int)$row['id']===99)$importedDriver=$row;
if(!$importedDriver||($importedDriver['taxi_lic_status']??null)!=='فعال'||($importedDriver['taxi_lic_issue']??null)!=='1405/01/01'||($importedDriver['vehicle']['insurance_expire']??null)!=='1405/09/20'||($importedDriver['vehicle']['vd_role']??null)!=='helper'||($importedDriver['vehicle']['vd_shift']??null)!=='evening'||($importedDriver['vehicle']['line_code_in_line']??null)!=='99-2')throw new RuntimeException('Imported driver and vehicle fields must appear in the authorized offline cache response');
$temporary=null;foreach($lineOne['drivers'] as $row)if((int)$row['id']===112)$temporary=$row;
if(!$temporary||$temporary['plate']!==null||$temporary['vehicle_id']!==null)throw new RuntimeException('Temporary driver row must not leak a vehicle from an unrelated line');
$_SERVER['HTTP_IF_NONE_MATCH']=$lineOne['etag'];Db::$queries=[];
try{$search([],[],['id'=>71,'role_id'=>4,'level'=>2,'is_admin'=>0,'role_title'=>'line user','zone_id'=>9]);throw new RuntimeException('Unchanged search cache did not return HTTP 304');}
catch(SearchCacheNotModified $e){if($e->etag!==$lineOne['etag'])throw $e;}
foreach(Db::$queries as $sql)if(str_contains($sql,'SELECT DISTINCT d.id')||str_contains($sql,'SELECT v.id'))throw new RuntimeException('HTTP 304 performed full driver or vehicle reads');
$_SERVER['HTTP_IF_NONE_MATCH']='';$GLOBALS['searchCacheLines']=[2];
$lineTwo=$search([],[],['id'=>71,'role_id'=>4,'level'=>2,'is_admin'=>0,'role_title'=>'line user','zone_id'=>9]);
if($lineTwo['scope']===$lineOne['scope']||array_map('intval',array_column($lineTwo['lines'],'id'))!==[2]||array_map('intval',array_column($lineTwo['vehicles'],'id'))!==[123])throw new RuntimeException('Permission scope change must change cache namespace and contents');
unset($_SERVER['HTTP_IF_NONE_MATCH']);$GLOBALS['searchCacheLines']=null;
$admin=$search([],[],['id'=>1,'role_id'=>1,'level'=>99,'is_admin'=>1,'role_title'=>'admin','zone_id'=>0]);
if(count($admin['lines'])!==3||count($admin['vehicles'])!==3)throw new RuntimeException('Admin without assigned lines must receive the authorized organization-wide cache');
$deployWorkflow=file_get_contents(__DIR__.'/../../.github/workflows/deploy-php.yml');
if($deployWorkflow===false)throw new RuntimeException('Host deployment workflow missing');
foreach(['20261217_search_cache_imported_data_revisions.sql','$revisionReady=$revisionVersion>=1','$importedRevisionReady=$revisionVersion===2'] as $required){if(!str_contains($deployWorkflow,$required))throw new RuntimeException('Host deployment must install and verify imported-data cache revision schema: '.$required);}
foreach(['trg_search_cache_bills_ai','trg_search_cache_bills_au','trg_search_cache_bills_bd','trg_search_cache_driver_photos_ai','trg_search_cache_driver_photos_au','trg_search_cache_driver_photos_bd'] as $trigger)if(!str_contains($deployWorkflow,"'".$trigger."'"))throw new RuntimeException('Host deployment must verify imported-data trigger '.$trigger);
unset($GLOBALS['searchCacheRoute'],$GLOBALS['searchCacheLines']);
echo "PASS: imported-data revisions invalidate cached payloads and track driver, vehicle, bill, portrait and assignment changes\n";
