<?php
class MemoryPdo {public $backup=[];public $active=false;function beginTransaction(){$this->backup=Db::$rows;$this->active=true;}function commit(){$this->active=false;}function inTransaction(){return $this->active;}function rollBack(){Db::$rows=$this->backup;$this->active=false;}}
class Db {public static $rows=[];public static $pdo;static function pdo(){return self::$pdo??(self::$pdo=new MemoryPdo);}static function one($sql,$p){return isset(self::$rows[$p[0]])?['value'=>self::$rows[$p[0]]]:null;}static function run($sql,$p){if(str_contains($sql,'INSERT IGNORE')){self::$rows[$p[0]]??=$p[1];return;}self::$rows[$p[0]]=$p[1];}}
require __DIR__.'/../lib/BaleManagement.php';
function check($ok){if(!$ok)throw new RuntimeException('assertion failed');}
$c=['menus'=>[],'commands'=>[],'templates'=>[],'messages'=>['welcome'=>'سلام'],'settings'=>['columns'=>2]];
$s=BaleManagement::saveDraft($c,7,0);check($s['published']['revision']===0&&!isset(Db::$rows['bale_management_published']));
$s=BaleManagement::publish(7,0);check($s['published']['revision']===1);
$c['settings']['columns']=3;BaleManagement::saveDraft($c,8,1);BaleManagement::publish(8,1);$s=BaleManagement::rollback(1,7,2);check($s['published']['config']['settings']['columns']===2&&$s['published']['revision']===3);
try{BaleManagement::publish(7,1);throw new LogicException('stale accepted');}catch(RuntimeException $e){check(!($e instanceof LogicException));}
try{BaleManagement::validate(['token'=>'secret']);throw new LogicException('secret accepted');}catch(InvalidArgumentException $e){}
$c['menus']=[['id'=>'a','title'=>'الف','parent_id'=>'b','action_type'=>'submenu'],['id'=>'b','title'=>'ب','parent_id'=>'a','action_type'=>'submenu']];
try{BaleManagement::validate($c);throw new LogicException('cycle accepted');}catch(InvalidArgumentException $e){}
check(BaleManagement::preview(['templates'=>['attendance'=>['template'=>'عنوان {text}']]],'attendance',['text'=>'آزمون'])['text']==='عنوان آزمون');
echo "PASS draft isolation, atomic mirror publication, revision guards, rollback, secrets, menu cycles and preview\n";

$c=['menus'=>[],'templates'=>[]];$s=BaleManagement::saveDraft($c,7,3,2);
try{BaleManagement::saveDraft($c,8,3,2);throw new LogicException('lost draft accepted');}catch(RuntimeException $e){check(!($e instanceof LogicException));}
BalePresentation::validate(['bale_notification_rules'=>['attendance'=>['template'=>'{{user_name}} {{entry_time}}']]]);
check(BalePresentation::render('original',['type'=>'attendance','user_name'=>'Ali','entry_time'=>'08:00'],['attendance'=>['template'=>'{{user_name}} {{entry_time}}']])==='Ali 08:00');
echo "PASS draft revision concurrency and double-brace scoped variables\n";
