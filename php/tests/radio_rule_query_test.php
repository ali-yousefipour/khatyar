<?php
declare(strict_types=1);
// Exercise the production authorization query without a database connection.
class RadioAccessError extends RuntimeException {}
function re($message,$status=400){throw new RadioAccessError($message,$status);}
class Db {
    public static int $reads=0;
    public static bool $broken=false;
    public static function all($sql,$params=[]): array {
        self::$reads++;
        if(self::$broken)throw new PDOException('test SQL failure');
        if(count($params)!==3||$params!==[7,7,7])throw new RuntimeException('Channel scope missing');
        if(substr_count($sql,'UNION ALL')!==2)throw new RuntimeException('Expected single batched UNION query');
        return [
            ['kind'=>'regions','v'=>'3'],
            ['kind'=>'users','v'=>'11'],
            ['kind'=>'roles','v'=>'5'],
            ['kind'=>'roles','v'=>'6'],
        ];
    }
}
$source=file_get_contents(__DIR__.'/../app/radio-api-v2.php');
if($source===false)throw new RuntimeException('Radio source missing');
$start=strpos($source,'function rules($id){');
$end=strpos($source,'function uregion(',$start===false?0:$start);
if($start===false||$end===false)throw new RuntimeException('Radio rules function missing');
eval(substr($source,$start,$end-$start));
$rules=rules(7);
if(Db::$reads!==1||$rules!==['regions'=>[3],'users'=>[11],'roles'=>[5,6]])
    throw new RuntimeException('Batched authorization rules differ from legacy semantics');
$RADIO_RULE_CACHE=[7=>['regions'=>[2],'users'=>[9],'roles'=>[8]]];
if(rules(7)!==$RADIO_RULE_CACHE[7]||Db::$reads!==1)
    throw new RuntimeException('Prefetched rules ignored or queried twice');
$RADIO_RULE_CACHE=[];
Db::$broken=true;
try{rules(7);throw new RuntimeException('SQL failure was allowed to authorize channel');}
catch(RadioAccessError $error){if($error->getCode()!==503)throw $error;}
echo "PASS radio channel access rules: one round-trip, scoped values, cached reads, fail-closed SQL error\n";
