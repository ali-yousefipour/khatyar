<?php
declare(strict_types=1);
class Response extends RuntimeException {public array $data;function __construct($data,$status){parent::__construct('response',$status);$this->data=$data;}}
function rj($data,$status=200){throw new Response($data,$status);}
function re($message,$status=400){rj(['error'=>$message],$status);}
function rb(){return $GLOBALS['input'];}
function radio_rules_prefetch($ids){if($ids!==[1,2])throw new RuntimeException('missing ACL prefetch');}
function okch($c,$u){return in_array((int)$c['id'],$u['channels'],true);}
function radio_listen_all_column(){return true;}
function canListenAll($u){return $u['level']<=4;}
function kh_radio_shift_enabled(){return true;}
function kh_radio_shift_responsible($u){return $u['level']<=4;}
function kh_radio_shift_started_at($u){return $u['present']?'2026-11-29 07:00:00':null;}
class Db {
 static array $writes=[];
 static int $channelReads=0;
 static function all($sql,$params=[]){if(!str_contains($sql,'AS latest_id'))throw new RuntimeException('cursor query not batched');self::$channelReads++;return array_map(fn($id)=>['id'=>$id,'name'=>'channel '.$id,'code'=>'c'.$id,'description'=>'','current_speaker_id'=>null,'lock_until'=>null,'latest_id'=>$id*100],[1,2]);}
 static function one($sql,$params=[]){if(str_contains($sql,'radio_user_settings'))return ['enabled'=>0,'channel_id'=>1,'listen_all'=>1];if(str_contains($sql,'MAX(m.id)'))return ['m'=>300];throw new RuntimeException('unexpected SQL '.$sql);}
 static function run($sql,$params=[]){if(!str_starts_with($sql,'INSERT INTO radio_user_settings'))throw new RuntimeException('unexpected write');self::$writes[]=$params;}
}
$source=file_get_contents(__DIR__.'/../app/radio-api-v2.php');
$start=strpos($source,"if((\$op==='channels'&&\$method==='GET')||");
$end=strpos($source,"if(\$op==='state'",$start);
if($start===false||$end===false)throw new RuntimeException('startup route missing');
$route=substr($source,$start,$end-$start);
function callStartup($route,$user,$channel,$op='bootstrap'){
 $GLOBALS['input']=['channel_id'=>$channel];$method=$op==='bootstrap'?'POST':'GET';$u=$user;
 try{eval($route);}catch(Response $r){return $r;}throw new RuntimeException('missing response');
}
function check($ok,$message){if(!$ok)throw new RuntimeException($message);}
$user=['id'=>9,'channels'=>[2],'level'=>5,'present'=>true];
$r=callStartup($route,$user,1);
check($r->getCode()===200&&$r->data['channel_id']===2,'unauthorized selection must fall back to allowed channel');
check($r->data['channels'][0]['last_message_id']===200&&count($r->data['channels'])===1,'authorized cursor and ACL');
check(Db::$writes===[[9,2]],'exactly one scoped settings write');
$user['present']=false;$r=callStartup($route,$user,2);
check($r->getCode()===403&&count(Db::$writes)===1,'out-of-shift startup must not write');
$user['level']=3;$r=callStartup($route,$user,2);
check($r->data['listen_all']===true&&$r->data['listen_all_last_message_id']===300,'authorized listen-all cursor preserved');
$user['channels']=[];$r=callStartup($route,$user,2);
check($r->getCode()===403&&count(Db::$writes)===2,'no authorized channel must not write');
$user['channels']=[2];$r=callStartup($route,$user,2,'channels');
check($r->getCode()===200&&count(Db::$writes)===2,'read-only channel list remains read-only');
echo "PASS radio startup ACL, shift, live cursor and one scoped settings write\n";
