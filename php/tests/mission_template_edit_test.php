<?php
class Http {static function error($message,$code){throw new InvalidArgumentException($message,$code);}}
class Tx {public $active=false;function beginTransaction(){$this->active=true;}function commit(){$this->active=false;}function inTransaction(){return $this->active;}function rollBack(){$this->active=false;}}
class Db {
  static $writes=[],$fail=false,$tx;
  static function all($sql){return [['metric_key'=>'end_shift_report'],['metric_key'=>'assigned_lines_visit_percent']];}
  static function one($sql,$args){return $args[0]===9?['id'=>9,'role_key'=>'chief_inspector','period'=>'daily']:null;}
  static function pdo(){return self::$tx??=new Tx;}
  static function run($sql,$args){self::$writes[]=[$sql,$args];if(self::$fail&&str_starts_with($sql,'INSERT'))throw new RuntimeException('fixture insert failure');}
}
function _v191_mission_tables(){}
const ADMIN=99;
function route($method,$path,$callback,$public,$role){if($role!==ADMIN||$public)throw new RuntimeException('admin scope missing');$GLOBALS['edit']=$callback;}
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function _v191_validate_mission_targets');$end=strpos($source,"route('POST','/api/admin/mission-templates'",$start);
if($start===false||$end===false)throw new RuntimeException('route missing');
eval(substr($source,$start,$end-$start));
$input=['title'=>'مأموریت روزانه سربازرس','is_default'=>true,'is_active'=>true,'targets'=>[['metric_key'=>'end_shift_report','target_percent'=>100,'weight'=>1,'is_required'=>true]]];
$result=$GLOBALS['edit'](['id'=>9],$input,['id'=>1]);
if($result['id']!==9||Db::pdo()->inTransaction()||count(Db::$writes)!==3)throw new RuntimeException('edit transaction failed');
if(str_contains(Db::$writes[0][0],'role_key=')||str_contains(Db::$writes[0][0],'period='))throw new RuntimeException('role and period changed');
echo "PASS existing template updated atomically without changing role/period\n";
foreach ([['metric_key'=>'missing','target_percent'=>100,'weight'=>1],['metric_key'=>'end_shift_report','target_percent'=>101,'weight'=>1],['metric_key'=>'end_shift_report','target_percent'=>100,'weight'=>0]] as $bad){try{_v191_validate_mission_targets([$bad]);throw new RuntimeException('invalid target accepted');}catch(InvalidArgumentException $expected){echo "PASS invalid target rejected\n";}}
try{_v191_validate_mission_targets([$input['targets'][0],$input['targets'][0]]);throw new RuntimeException('duplicate accepted');}catch(InvalidArgumentException $expected){echo "PASS duplicate target rejected\n";}
Db::$fail=true;try{$GLOBALS['edit'](['id'=>9],$input,['id'=>1]);throw new LogicException('failure not propagated');}catch(RuntimeException $expected){if(Db::pdo()->inTransaction())throw new LogicException('transaction not rolled back');echo "PASS failed target replacement rolls back\n";}
