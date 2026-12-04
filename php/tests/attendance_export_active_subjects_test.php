<?php
declare(strict_types=1);
class Db {
  static $active=[7,9];
  static function one($sql,$args){if($sql!=='SELECT id FROM users WHERE id=? AND is_active=1')throw new RuntimeException('subject query');return in_array($args[0],self::$active,true)?['id'=>$args[0]]:null;}
  static function all($sql,$args){if(!str_contains($sql,'WHERE is_active=1 AND id IN (')||$args!==[7,8,9])throw new RuntimeException('batch query or bindings');return array_map(static fn($id)=>['id'=>$id],self::$active);}
}
function ax_error($message,$status){throw new RuntimeException($message,$status);}
$source=file_get_contents(__DIR__.'/../app/api/admin-attendance-xlsx.php');$a=strpos($source,'function ax_active_subject_rows(');$b=strpos($source,'function ax_fa(',$a);eval(substr($source,$a,$b-$a));
$rows=[['name'],['active seven'],['inactive eight'],['active nine']];
$result=ax_active_subject_rows(['report'=>'work_review','user_ids'=>[7,8,9]],$rows);
if($result!==[$rows[0],$rows[1],$rows[3]])throw new RuntimeException('inactive row survived export');
if(ax_active_subject_rows(['user_id'=>7],$rows)!==$rows)throw new RuntimeException('active report changed');
foreach([[['user_id'=>8],404],[[],422],[['report'=>'work_review','user_ids'=>[7]],422],[['report'=>'work_review','user_ids'=>[7,'invalid',9]],422]] as [$body,$code]){
  try{ax_active_subject_rows($body,$rows);throw new RuntimeException('expected rejection');}catch(RuntimeException $e){if($e->getCode()!==$code)throw $e;}
}
Db::$active=[];
if(ax_active_subject_rows(['report'=>'work_review','user_ids'=>[7,8,9]],$rows)!==[$rows[0]])throw new RuntimeException('header-only report should contain no inactive rows');
echo "PASS attendance export: current active scope, stale browser rows removed, direct inactive user blocked, malformed identities rejected\n";
