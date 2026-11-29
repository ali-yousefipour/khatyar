<?php
declare(strict_types=1);
class Db {
  public static array $calls=[];
  public static function all($sql,$args=[]){
    self::$calls[]=[$sql,$args];
    if(str_contains($sql,'radio_presence'))return [['channel_id'=>1,'n'=>3]];
    if(str_contains($sql,'radio_channel_regions'))return [['channel_id'=>1,'member_id'=>9]];
    if(str_contains($sql,'radio_channel_users'))return [['channel_id'=>2,'member_id'=>17]];
    return [];
  }
}
function check($ok,$label){if(!$ok)throw new RuntimeException($label);}
$s=file_get_contents(__DIR__.'/../app/radio-admin-api.php');
$a=strpos($s,'function radio_admin_channel_stats(');
$b=strpos($s,'function retention_hours()',$a);
check($a!==false&&$b!==false,'batch helper missing');
eval(substr($s,$a,$b-$a));
[$rules,$online]=radio_admin_channel_stats(array_map(fn($id)=>['id'=>$id],range(1,100)));
check(count(Db::$calls)===4,'100 channels need only four stats queries');
check($rules[1]['regions']===[9]&&$rules[2]['users']===[17]&&$rules[100]['roles']===[],'rule mapping');
check($online[1]===3&&$online[100]===0,'presence mapping');
Db::$calls=[];
radio_admin_channel_stats([]);
check(count(Db::$calls)===0,'empty input must not query');
Db::$calls=[];
radio_admin_channel_stats(array_map(fn($id)=>['id'=>$id],range(1,501)));
check(count(Db::$calls)===8,'bounded chunking');
check(count(Db::$calls[0][1])===500&&count(Db::$calls[4][1])===1,'parameter bounds');
check(str_contains($s,'[$rules,$online]=radio_admin_channel_stats($chs)'),'bootstrap integration');
check(str_contains($s,'array_chunk(array_values($lists[$key]),250)'),'membership inserts bounded');
echo "PASS radio admin query budget and mapping (4 queries for 100 channels)\n";
