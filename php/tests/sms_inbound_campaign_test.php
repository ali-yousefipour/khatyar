<?php
class Db {
  public static array $runs=[]; public static int $id=77;
  public static function run($sql,$params=[]){self::$runs[]=[$sql,$params];return true;}
  public static function lastInsertId(){return self::$id;}
  public static array $queries=[];
  public static function all($sql,$params=[]){self::$queries[]=[$sql,$params];return [];}
}
require __DIR__.'/../lib/Sms.php';
function expect($ok,$label){if(!$ok){fwrite(STDERR,"FAIL $label\n");exit(1);}echo "PASS $label\n";}
$r=Sms::createInboundCampaign(['id'=>9],['kind'=>'survey','keyword'=>'ab-7','title'=>'Quality','question'=>'How was it?','options'=>['good','bad']]);
expect($r['keyword']==='AB7','normalizes unique campaign keyword');
expect($r['id']===77&&count($r['options'])===2,'returns saved campaign shape');
expect(str_contains($r['message'],'AB7 شماره گزینه'),'outbound message includes response format');
$thrown=false;try{Sms::createInboundCampaign(['id'=>9],['kind'=>'contest','keyword'=>'A','title'=>'x','question'=>'x','options'=>['one']]);}catch(InvalidArgumentException $e){$thrown=true;}
expect($thrown,'rejects invalid keyword and option count');
expect(count(array_filter(Db::$runs,fn($x)=>str_starts_with($x[0],'CREATE TABLE')))>=2,'creates durable campaign and response tables');
$responses=Sms::inboundCampaignResponses();
expect($responses===[]&&str_contains(end(Db::$queries)[0],'LEFT JOIN drivers d ON d.id=r.driver_id'),'campaign export rows include matched driver names');
expect(str_contains(end(Db::$queries)[0],'LIMIT 50000'),'campaign export response query is bounded');
