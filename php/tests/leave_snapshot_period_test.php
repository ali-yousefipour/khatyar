<?php
class Db{static $query,$args;static function one($sql,$args){if(str_contains($sql,'FROM personnel_leave_snapshots')){self::$query=$sql;self::$args=$args;return null;}return ['employment_start_date'=>null,'employment_end_date'=>null];}static function all($sql,$args){return [];}}
function _ensure_requests_table(){}function _ensure_personnel_leave_snapshots(){}
function gregorian_to_jalali($y,$m,$d){return [1405,9,13];}
function _req_active_work_policy($uid){return ['id'=>1,'title'=>'fixture'];}
function _req_policy_balance(...$args){return [];}
function _req_snapshot_annual_balance(...$args){return null;}
$source=file_get_contents(__DIR__.'/../lib/routes.php');$start=strpos($source,'function _req_balance($uid)');$end=strpos($source,'// مانده مرخصی خودِ کاربر',$start);eval(substr($source,$start,$end-$start));
$result=_req_balance(7);
if(Db::$args!==[7,1405,1405,9]||!str_contains(Db::$query,'period_year<? OR (period_year=? AND period_month<=?)'))throw new RuntimeException('future month may be selected');
if($result['month']!==9||$result['official_snapshot']!==null)throw new RuntimeException('missing snapshot semantics changed');
echo "PASS leave snapshot: previous years/current month allowed, future month excluded\n";
