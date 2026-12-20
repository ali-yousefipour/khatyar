<?php
declare(strict_types=1);
date_default_timezone_set('Asia/Tehran');
// Exercise the real authenticated route handler with an effective synthetic shift.
require __DIR__.'/../lib/ShiftCalc.php';
require __DIR__.'/../lib/WorkReportReadScope.php';
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function gregorian_to_jalali(');
$end=strpos($source,'function j_to_ts(',$start);
if($start===false||$end===false)throw new RuntimeException('Jalali conversion missing');
eval(substr($source,$start,$end-$start));
class Db {
    public static function one($sql,$args=[]){throw new RuntimeException('Synthetic shift must never query shift_days directly');}
}
class LeaveSubstituteCoverage {
    static function ownShift(int $uid,string $date): ?array {
        if(!empty($GLOBALS['withoutShift']))return null;
        return ['shift_id'=>17,'id'=>17,'title'=>'شیفت اصلی','type'=>'advanced'];
    }
}
$GLOBALS['shiftCalls']=0;
$GLOBALS['dayCalls']=[];
function _active_user_shift_assignment($uid,$jdate) {
    $GLOBALS['shiftCalls']++;
    return $GLOBALS['withoutShift']??false ? null :
        ['id'=>-9,'shift_id'=>-9,'type'=>'advanced','title'=>'شیفت‌های جایگزینی'];
}
function _shift_day_row($id,$date) {
    $GLOBALS['dayCalls'][]=[$id,$date];
    if($id===17)return ['segments'=>[['s'=>'00:00','e'=>'06:00']],
        'day_config'=>['duty_min'=>360], 'is_off'=>false];
    if($id!==-9)throw new RuntimeException('Wrong shift identity');
    return ['segments'=>[['s'=>'06:00','e'=>'14:00','es'=>'05:45','ls'=>'06:30','ee'=>'13:45','le'=>'14:30'],['s'=>'14:00','e'=>'22:00']],
        'day_config'=>['duty_min'=>960], 'is_off'=>false];
}
function _jweekday_name(...$args){return 'روز';}
$handlers=[];
function route($method,$path,$handler,...$rest) {
    $GLOBALS['handlers'][$method.$path]=$handler;
}
$start=strpos($source,"route('GET', '/api/my/shift-schedule'");
$end=strpos($source,"route('GET', '/api/my/work-summary'",$start);
if($start===false||$end===false)throw new RuntimeException('Schedule route not found');
eval(substr($source,$start,$end-$start));
$handler=$handlers['GET/api/my/shift-schedule'];
$result=$handler([],[],['id'=>9]);
$working=array_values(array_filter($result['days'],fn($day)=>!$day['is_friday']));
if(!$working)throw new RuntimeException('No scheduled weekdays');
if(($working[0]['primary_segments'][0]['s']??null)!=='00:00'||count($working[0]['segments'])!==2)throw new RuntimeException('Permanent and replacement segments not returned independently');
foreach($working as $day){
    $first=$day['segments'][0];
    if(($first['allowed_entry_from']??null)!=='05:45'||($first['allowed_entry_until']??null)!=='06:30'||($first['allowed_exit_from']??null)!=='13:45'||($first['allowed_exit_until']??null)!=='14:30')
        throw new RuntimeException('Canonical traffic limits omitted from mobile API');
    if(($day['traffic_policy']['mode']??null)!=='directional'||($day['primary_traffic_policy']['mode']??null)!=='unrestricted')
        throw new RuntimeException('Effective and primary traffic policies mixed');
    if($day['minutes']!==960||$day['primary_minutes']!==360||$day['is_off']||$day['is_no_shift'])
        throw new RuntimeException('Composite expected duty not reported: '.$day['date']);
}
if(count($GLOBALS['dayCalls'])!==count($result['days'])*2)
    throw new RuntimeException('Every synthetic day must use the canonical day-row accessor');
$GLOBALS['withoutShift']=true;$GLOBALS['dayCalls']=[];
$empty=$handler([],[],['id'=>9]);
if(array_filter($empty['days'],fn($day)=>!$day['is_no_shift']||$day['minutes']!==0||$day['primary_minutes']!==null))
    throw new RuntimeException('Unassigned day must never invent duty');
if($GLOBALS['dayCalls'])throw new RuntimeException('Unassigned day queried shift row');
echo "PASS effective synthetic schedule: two independent segments, no zero-duty fallback, and no phantom duty\\n";
