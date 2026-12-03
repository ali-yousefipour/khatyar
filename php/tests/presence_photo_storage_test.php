<?php
class Http {
  static function error($message, $status) { throw new RuntimeException($message, $status); }
}
class Db {
  static $existing = null;
  static $writes = [];
  static $failWrite = false;
  static $sessionActive = true;
  static $randomDailyCount = 0;
  static $randomEnabled = false;
  static $presenceRequired = 1;
  static $immediateNotice = null;
  static $immediateLedger = null;
  static $presenceConfig = [];
  static $locks = 0;
  static function one($query, $params=[]) {
    if(str_contains($query,'FROM presence_immediate_requests'))return self::$immediateLedger;
    if(str_contains($query,'information_schema.COLUMNS'))return ['COLUMN_NAME'=>$params[0]??'selfie_path'];
    if(str_contains($query,'SELECT presence_required FROM users'))return ['presence_required'=>self::$presenceRequired];
    if(str_contains($query,'GET_LOCK(')){self::$locks++;return ['acquired'=>1];}
    if(str_contains($query,'RELEASE_LOCK(')){self::$locks=max(0,self::$locks-1);return ['released'=>1];}
    if(str_contains($query,'FROM app_settings'))return ['value'=>json_encode([...['enabled'=>true,'random_enabled'=>self::$randomEnabled,'slots'=>[$GLOBALS['testSlot']],'window_minutes'=>3],...self::$presenceConfig])];
    if(str_contains($query,'SELECT COUNT(*) AS n FROM presence_checks'))return ['n'=>self::$randomDailyCount];
    if(str_contains($query,'FROM staff_attendance'))return self::$sessionActive
      ?['id'=>31,'check_in'=>isset($GLOBALS['randomSessionStart'])?(new DateTimeImmutable('@'.$GLOBALS['randomSessionStart']))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d H:i:s'):null,'check_out'=>null]:null;
    if(str_contains($query,'FROM presence_checks')&&isset(self::$existing['request_id'])&&self::$existing['request_id']!==($params[1]??''))return null;
    return self::$existing;
  }
  static function all($query, $params=[]) {
    if(str_contains($query,'FROM notifications'))return self::$immediateNotice ? [['data'=>json_encode(self::$immediateNotice),'created_at'=>date('Y-m-d H:i:s')]] : [];
    if(str_contains($query,'information_schema.COLUMNS'))return [
      ['COLUMN_NAME'=>'id'],['COLUMN_NAME'=>'selfie_path'],['COLUMN_NAME'=>'vehicles_photo_path'],['COLUMN_NAME'=>'request_id']
    ];
    return [];
  }
  static function run($query, $params) { if(self::$failWrite)throw new RuntimeException('database offline');self::$writes[] = $params; }
  static function insert($query, $params) { if(self::$failWrite)throw new RuntimeException('database offline');self::$writes[] = $params; return 12; }
}
class Media {
  static $results = [];
  static $deleted = [];
  static function saveBase64($data, $type, $width, $quality) { return array_shift(self::$results); }
  static function delete($path) { self::$deleted[] = $path; }
}

require_once __DIR__.'/../lib/PresenceChallengeGuard.php';
$source = file_get_contents(__DIR__.'/../lib/routes.php');
if(substr_count($source,"(pc.selfie_path IS NOT NULL AND pc.selfie_path<>'')")<2 || substr_count($source,"(pc.vehicles_photo_path IS NOT NULL AND pc.vehicles_photo_path<>'')")<2)
  throw new LogicException('Presence list and CSV must recognize binary file paths, not only legacy base64.');
$schemaStart = strpos($source, 'function _presence_photo_columns_ready()');
$schemaEnd = strpos($source, '// ثبت صحت‌سنجی: سلفی + عکس خودروها + موقعیت', $schemaStart);
if($schemaStart===false || $schemaEnd===false)throw new RuntimeException('Photo schema preflight missing');
eval(substr($source,$schemaStart,$schemaEnd-$schemaStart));
$start = strpos($source, "route('POST', '/api/my/presence-check', ");
if ($start === false) throw new RuntimeException('Presence route not found');
$start += strlen("route('POST', '/api/my/presence-check', ");
$end = strpos($source, "\n});", $start);
if ($end === false) throw new RuntimeException('Presence route end not found');
$handler = eval('return '.substr($source, $start, $end - $start)."\n};");
$presenceHandlerSource=substr($source,$start,$end-$start);
if(strpos($presenceHandlerSource,'INTERVAL 14 HOUR')!==false)
  throw new LogicException('Presence session must not be limited by a hard-coded 14-hour lookback');
if(strpos($presenceHandlerSource,"(int)(\$b['attendance_id']??0)")===false ||
   strpos($presenceHandlerSource,"(int)\$session['user_id']")===false)
  throw new LogicException('Explicit presence attendance ownership verification missing');

$capturedTs=time()-40;
$day=(new DateTimeImmutable('@'.$capturedTs))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d');
$GLOBALS['testSlot']=(new DateTimeImmutable('@'.$capturedTs))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('H:i');
$body=['slot'=>$GLOBALS['testSlot'],'request_id'=>$day.'_'.$GLOBALS['testSlot'],
 'captured_at'=>date('c',$capturedTs),'selfie'=>'data:image/jpeg;base64,selfie',
 'vehicles_photo'=>'data:image/jpeg;base64,vehicles'];

foreach ([null, ['id'=>7]] as $existing) {
  foreach ([[null, 'vehicles.jpg'], ['selfie.jpg', null], [null, null], ['selfie.jpg', 'vehicles.jpg']] as $results) {
    Db::$existing = $existing;
    Db::$writes = [];
    Db::$failWrite = false;
    Media::$results = $results;
    Media::$deleted = [];
    $success = $results[0] !== null && $results[1] !== null;
    try {
      $response = $handler([], $body, ['id'=>1]);
      if (!$success || !$response['ok'] || count(Db::$writes) !== 1) throw new LogicException('Unexpected success or missing database write');
      if ($response['id'] !== ($existing ? 7 : 12)) throw new LogicException('Wrong record id');
    } catch (RuntimeException $error) {
      if ($success || $error->getCode() !== 503 || Db::$writes !== []) throw $error;
      $expected = $results[0] ? array_values(array_filter($results)) : [];
      if (Media::$deleted !== $expected) throw new LogicException('Partially saved photos were not cleaned up');
    }
  }
}
// Failed INSERT/UPDATE must clean *both* new files and leave the old row intact.
foreach ([null,['id'=>7]] as $existing) {
  Db::$existing=$existing;Db::$failWrite=true;Db::$writes=[];
  Media::$results=['selfie-retry.jpg','vehicles-retry.jpg'];Media::$deleted=[];
  try {
    $handler([], $body, ['id'=>1]);
    throw new LogicException('Database write failure accepted');
  }catch(RuntimeException $error){
    if($error->getCode()!==503)throw $error;
    if(Media::$deleted!==['selfie-retry.jpg','vehicles-retry.jpg'])throw new LogicException('Both uploaded photos must be cleaned after DB failure');
    if(Db::$writes!==[])throw new LogicException('Failed write should not be acknowledged');
  }
}
Db::$failWrite=false;
Db::$existing=['id'=>7,'request_id'=>$body['request_id'],
 'selfie_path'=>'existing-selfie.jpg','vehicles_photo_path'=>'existing-vehicles.jpg'];
Db::$writes=[];Media::$deleted=[];Media::$results=['unused-selfie.jpg','unused-vehicles.jpg'];
$duplicate=$handler([],$body,['id'=>1]);
if(empty($duplicate['duplicate'])||(int)$duplicate['id']!==7||
   Db::$writes!==[]||Media::$deleted!==[]||count(Media::$results)!==2)
    throw new LogicException('Idempotent retry changed an existing verified image record');
Db::$existing=['id'=>7,'request_id'=>'another-immediate-request',
 'selfie_path'=>'other-selfie.jpg','vehicles_photo_path'=>'other-vehicles.jpg'];
Db::$writes=[];Media::$deleted=[];Media::$results=['new-selfie.jpg','new-vehicles.jpg'];
$other=$handler([],$body,['id'=>1]);
if(empty($other['ok'])||!empty($other['duplicate'])||(int)$other['id']!==12||
   count(Db::$writes)!==1)throw new LogicException('Distinct challenges in the same slot were merged');
Db::$existing=null;Db::$writes=[];
Db::$sessionActive=false;
Media::$results=['selfie.jpg','vehicles.jpg'];Media::$deleted=[];Db::$writes=[];
try {
  $handler([], $body, ['id'=>1]);
  throw new LogicException('Presence without attendance was accepted');
}catch(RuntimeException $error){
  if($error->getCode()!==422 || Db::$writes!==[] || Media::$deleted!==[])
    throw $error;
}
Db::$sessionActive=true;
$randomStart=time()-3600;
$randomAt=time()-95;
$GLOBALS['randomSessionStart']=$randomStart;
$randomTime=(new DateTimeImmutable('@'.$randomAt))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('H:i');
$randomBody=[...$body,'slot'=>$randomTime,'request_id'=>'local_1_'.$randomStart.'_'.$randomAt,'random'=>true];
Db::$randomEnabled=true;
Db::$randomDailyCount=6;Db::$writes=[];Media::$deleted=[];Media::$results=['random-1.jpg','random-2.jpg'];
try{
  $handler([],$randomBody,['id'=>1]);
  throw new LogicException('Seventh random challenge accepted in the same day');
}catch(RuntimeException $error){
  if($error->getCode()!==422||Db::$writes!==[]||Media::$deleted!==[]||count(Media::$results)!==2)
    throw $error;
}
Db::$randomDailyCount=0;
// Replay the exact Android multipart flags, including already-queued requests.
Db::$presenceRequired=0;Db::$randomEnabled=false;Db::$sessionActive=false;
$urgent=[...$body,'request_id'=>'imm_multipart_test','random'=>'false','immediate'=>'true'];
Db::$immediateNotice=['type'=>'presence_check','immediate'=>true,'request_id'=>$urgent['request_id'],'ts'=>$capturedTs,'slot'=>$urgent['slot'],'window_minutes'=>3];
foreach ([['false','true'],['0','1'],[false,true]] as [$randomFlag,$immediateFlag]) {
  Db::$writes=[];Media::$results=['urgent-selfie.jpg','urgent-vehicles.jpg'];
  $result=$handler([],[...$urgent,'random'=>$randomFlag,'immediate'=>$immediateFlag],['id'=>1]);
  if(empty($result['ok'])||count(Db::$writes)!==1)throw new LogicException('Immediate multipart flags must not require random enrollment or an attendance session');
}
Db::$sessionActive=true;Db::$writes=[];Media::$results=['fixed-selfie.jpg','fixed-vehicles.jpg'];
$result=$handler([],[...$body,'random'=>'false','immediate'=>'false'],['id'=>1]);
if(empty($result['ok'])||count(Db::$writes)!==1)throw new LogicException('Fixed multipart flags must remain fixed');
Db::$sessionActive=false;Db::$writes=[];
try{$handler([],[...$body,'random'=>'false','immediate'=>'false'],['id'=>1]);throw new LogicException('Fixed multipart request bypassed attendance');}
catch(RuntimeException $error){if($error->getCode()!==422||Db::$writes!==[])throw $error;}
try{$handler([],[...$randomBody,'random'=>'true','immediate'=>'false'],['id'=>1]);throw new LogicException('Random enrollment requirement bypassed');}
catch(RuntimeException $error){if($error->getCode()!==403||Db::$writes!==[])throw $error;}
Db::$presenceRequired=1;
foreach ([['random'=>'invalid'],['immediate'=>['true']],['random'=>'true','immediate'=>'true']] as $flags) {
  Db::$writes=[];Media::$results=['unused-selfie.jpg','unused-vehicles.jpg'];
  try{$handler([],[...$body,...$flags],['id'=>1]);throw new LogicException('Invalid multipart flags accepted');}
  catch(RuntimeException $error){if($error->getCode()!==422||Db::$writes!==[])throw $error;}
}
Db::$sessionActive=true;Db::$randomEnabled=true;Db::$writes=[];Media::$results=['random-selfie.jpg','random-vehicles.jpg'];
$result=$handler([],[...$randomBody,'random'=>'true','immediate'=>'false'],['id'=>1]);
if(empty($result['ok'])||count(Db::$writes)!==1)throw new LogicException('Random multipart request must not be interpreted as immediate');
echo "PASS multipart presence flags: immediate, fixed, random and invalid inputs\n";
Db::$presenceConfig=['default_count'=>6,'role_counts'=>['9'=>2]];
Db::$randomDailyCount=2;Db::$writes=[];
try{$handler([],$randomBody,['id'=>1,'role_id'=>9]);throw new LogicException('Role shift quota exceeded');}
catch(RuntimeException $e){if($e->getCode()!==422||Db::$writes!==[])throw $e;}
Db::$randomDailyCount=1;Media::$results=['quota-selfie.jpg','quota-vehicles.jpg'];
$result=$handler([],$randomBody,['id'=>1,'role_id'=>9]);
if(empty($result['ok']))throw new LogicException('Remaining role shift quota rejected');
Db::$presenceConfig['role_counts']['9']=0;Db::$randomDailyCount=0;Db::$writes=[];
try{$handler([],$randomBody,['id'=>1,'role_id'=>9]);throw new LogicException('Zero role quota ignored');}
catch(RuntimeException $e){if($e->getCode()!==422||Db::$writes!==[])throw $e;}
if(_presence_checks_per_shift(['default_count'=>4,'role_counts'=>['9'=>0]],9)!==0||_presence_checks_per_shift(['default_count'=>4],10)!==4||_presence_checks_per_shift([],10)!==6)
  throw new LogicException('Role quota fallback or zero is invalid');
echo "PASS role shift quotas: override, default, zero and server enforcement\n";
$settingsStart=strpos($source,"route('PUT', '/api/admin/settings', function(")+strlen("route('PUT', '/api/admin/settings', ");
$settingsEnd=strpos($source,'}, false, ADMIN);',$settingsStart);
// The extracted handler's __DIR__ is this fixture directory, not php/lib.
$settingsHandler=str_replace("require_once __DIR__.'/BalePresentation.php';",'',substr($source,$settingsStart,$settingsEnd-$settingsStart));
require_once __DIR__.'/../lib/BalePresentation.php';
$saveSettings=eval('return '.$settingsHandler.'};');
foreach ([['default_count'=>-1],['default_count'=>25],['default_count'=>'3'],['role_counts'=>['9'=>1.5]],['role_counts'=>['x'=>2]],['role_counts'=>true]] as $invalidCounts) {
  Db::$writes=[];
  try{$saveSettings([],['presence_check'=>$invalidCounts],['id'=>1]);throw new LogicException('Invalid role count settings saved');}
  catch(RuntimeException $e){if($e->getCode()!==422||Db::$writes!==[])throw $e;}
}
Db::$writes=[];$saveSettings([],['presence_check'=>['default_count'=>6,'role_counts'=>['9'=>0,'10'=>24]]],['id'=>1]);
if(count(Db::$writes)!==1)throw new LogicException('Valid role count settings not persisted');
echo "PASS presence settings validate integer role counts from zero through 24\n";
Db::$immediateNotice=null;
Db::$immediateLedger=['request_key'=>$urgent['request_id'],'target_ids'=>'[1,2]','created_at'=>(new DateTimeImmutable('@'.$capturedTs))->setTimezone(new DateTimeZone('Asia/Tehran'))->format('Y-m-d H:i:s')];
Db::$writes=[];Media::$results=['ledger-selfie.jpg','ledger-vehicles.jpg'];
$result=$handler([],$urgent,['id'=>1]);
if(empty($result['ok'])||count(Db::$writes)!==1)throw new LogicException('Deleted inbox notification must retain exact owned immediate challenge');
Db::$writes=[];
try{$handler([],$urgent,['id'=>3]);throw new LogicException('Immediate ledger exposed another recipient challenge');}
catch(RuntimeException $e){if($e->getCode()!==422||Db::$writes!==[])throw $e;}
Db::$immediateLedger['request_key']='another-request';
if(_presence_immediate_notice(1,$urgent['request_id'])!==null)throw new LogicException('Immediate ledger request identity mismatch accepted');
echo "PASS immediate challenge lookup: durable recipient ledger, deleted inbox, exact ID and account isolation\n";
if(Db::$locks!==0)throw new LogicException('MySQL presence lock leaked during validation or failed image storage');
echo "PASS random presence six-per-day cap enforced before storing images\\n";
echo "PASS presence insert/update: both photos required, failed saves rejected, partial files cleaned up\n";
