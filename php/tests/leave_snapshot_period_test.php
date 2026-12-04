<?php
class Db{static $query,$args;static function one($sql,$args){self::$query=$sql;self::$args=$args;return null;}}
function _ensure_requests_table(){}function _ensure_personnel_leave_snapshots(){}
function gregorian_to_jalali($y,$m,$d){return [1405,9,13];}
function _req_active_work_policy($uid){return ['id'=>1,'title'=>'fixture'];}
function _req_policy_balance(...$args){return [];}
$source=file_get_contents(__DIR__.'/../lib/routes.php');$start=strpos($source,'function _req_balance($uid)');$end=strpos($source,'// مانده مرخصی خودِ کاربر',$start);eval(substr($source,$start,$end-$start));
$result=_req_balance(7);
if(Db::$args!==[7,1405,1405,9]||!str_contains(Db::$query,'period_year<? OR (period_year=? AND period_month<=?)'))throw new RuntimeException('future month may be selected');
if($result['month']!==9||$result['official_snapshot']!==null)throw new RuntimeException('missing snapshot semantics changed');
echo "PASS leave snapshot: previous years/current month allowed, future month excluded\n";
