<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Tehran');
require_once __DIR__.'/../lib/IranCalendar.php';
function jalali_to_gregorian($jy,$jm,$jd): array { return IranCalendar::toGregorian((int)$jy,(int)$jm,(int)$jd); }
require_once __DIR__.'/../lib/AttendanceGate.php';

function expectSame(string $label, $expected, $actual): void {
    if ($expected !== $actual) {
        throw new RuntimeException($label.' expected '.var_export($expected,true).' got '.var_export($actual,true));
    }
    echo "PASS {$label}\n";
}
function expectDecision(string $label,array $decision,bool $allowed,string $reason,?int $shiftId=null): void {
    expectSame($label.' allowed',$allowed,$decision['allowed']??null);
    expectSame($label.' reason',$reason,$decision['reason']??null);
    expectSame($label.' shift id',$shiftId,$decision['shift_id']??null);
    expectSame($label.' reason populated',true,isset($decision['reason'])&&$decision['reason']!=='');
}
function decideGate(?array $shift, ?array $auto, int $timestamp, string $kind='in', bool $holiday=false, array &$order=[]): array {
    $date='1405-07-25';
    return AttendanceGate::decide(
        7,$date,$timestamp,$kind,null,
        static function($d)use(&$order,$holiday){$order[]='holiday';return ['is_official_holiday'=>$holiday];},
        static function($uid,$d)use(&$order,$shift){$order[]='shift';return $shift;},
        static function($id,$d)use(&$order){$order[]='day';return null;},
        static function($uid,$d,$assigned)use(&$order,$auto){$order[]='auto';return $assigned&&($assigned['type']??'')==='auto'?$assigned:$auto;}
    );
}

$base=strtotime(implode('-',IranCalendar::toGregorian(1405,7,25)).' 00:00:00');
$at=$base+10*3600;
$auto=['type'=>'auto','shift_id'=>0,'_settings_configured'=>true,'auto_shift_enabled'=>1,'checkin_any_time'=>0,'allowed_checkin_from'=>'08:00','allowed_checkin_to'=>'09:00'];

$order=[];
$r=decideGate(null,$auto,$at,'in',true,$order);
expectSame('holiday applies the role Auto Shift entry window',false,$r['allowed']);
expectSame('holiday window reason','outside_shift',$r['reason']);
expectSame('holiday window audit code','shift_window_violation',$r['reason_code']);
expectSame('holiday resolves before the Auto Shift rule',['holiday','auto'],$order);
expectSame('canonical Iran holiday source identifies official day',true,IranCalendar::isOfficialHoliday('1405-01-24'));
$canonicalHoliday=AttendanceGate::decide(7,'1405-01-24',IranCalendar::toGregorian(1405,1,24)[0] ? strtotime(implode('-',IranCalendar::toGregorian(1405,1,24)).' 20:00:00') : $at,'in',null,
    static fn($d)=>IranCalendar::day($d),static fn($u,$d)=>['id'=>88,'shift_id'=>88,'type'=>'advanced'],
    static fn($id,$d)=>['segments'=>[['s'=>'08:00','e'=>'16:00','es'=>'07:30','ls'=>'08:30','ee'=>'15:30','le'=>'16:30']],'is_off'=>0,'day_config'=>[]],
    static fn($u,$d,$s)=>$auto);
expectSame('canonical official holiday applies role Auto Shift window',false,$canonicalHoliday['allowed']);
expectSame('canonical official holiday window reason','outside_shift',$canonicalHoliday['reason']);

$order=[];
$r=decideGate(null,null,$at,'in',false,$order);
expectSame('no shift and no Auto Shift rule denies entry',false,$r['allowed']);
expectSame('no shift reason','auto_shift_required',$r['reason']);
expectSame('no shift audit code','auto_shift_not_configured',$r['reason_code']);
expectSame('no shift resolves before Auto Shift policy',['holiday','shift','auto'],$order);

$order=[];
$r=decideGate(null,$auto,$at,'in',false,$order);
expectSame('no shift with auto denies outside range',false,$r['allowed']);
expectSame('auto outside reason','outside_shift',$r['reason']);
expectSame('auto violation audit code','shift_window_violation',$r['reason_code']);
expectSame('auto shift id',0,$r['shift_id']);

$friday='1405-07-24';
expectSame('Friday date maps to Friday',true,ShiftCalc::isFriday($friday));
$fridayBase=strtotime(implode('-',IranCalendar::toGregorian(1405,7,24)).' 00:00:00');
$fridayShift=['id'=>14,'shift_id'=>14,'type'=>'simple','weekly'=>json_encode([(string)ShiftCalc::jweekday($friday)=>[['s'=>'09:00','e'=>'17:00','es'=>'08:30','ls'=>'09:30','ee'=>'16:30','le'=>'17:30']]])];
$r=AttendanceGate::decide(7,$friday,$fridayBase+10*3600,'in',null,
    static fn($d)=>['is_official_holiday'=>false],static fn($u,$d)=>$fridayShift,
    static fn($id,$d)=>null,static fn($u,$d,$s)=>$auto);
expectDecision('Friday uses Auto Shift window even with an assigned schedule',$r,false,'outside_shift',0);

$order=[];
$r=decideGate(null,$auto,$base+8*3600+30*60,'in',false,$order);
expectSame('no shift with auto allows inside range',true,$r['allowed']);
expectSame('auto inside reason','within_shift',$r['reason']);
expectSame('active auto shift audit code','auto_shift',$r['reason_code']);

$freeAuto=$auto;
$freeAuto['checkin_any_time']=1;
$freeAuto['allowed_checkin_from']=null;
$freeAuto['allowed_checkin_to']=null;
$r=decideGate(null,$freeAuto,$at,'in');
expectDecision('explicit Auto Shift free mode allows entry without a window',$r,true,'auto_shift_any_time',0);

$weekday=(string)ShiftCalc::jweekday('1405-07-25');
$segment=['s'=>'09:00','e'=>'17:00','es'=>'08:30','ls'=>'09:30','ee'=>'16:30','le'=>'17:30'];
$simple=['id'=>11,'shift_id'=>11,'type'=>'simple','weekly'=>json_encode([$weekday=>[$segment]])];
$order=[];
$r=AttendanceGate::decide(7,'1405-07-25',$base+10*3600,'in',null,
    static function($d)use(&$order){$order[]='holiday';return ['is_official_holiday'=>false];},
    static function($u,$d)use(&$order,$simple){$order[]='shift';return $simple;},
    static function($id,$d)use(&$order){$order[]='day';return null;},
    static function($u,$d,$s)use(&$order,$auto){$order[]='auto';return $auto;});
expectSame('assigned simple shift denies outside configured limits',false,$r['allowed']);
expectSame('assigned shift outside reason','outside_shift',$r['reason']);
expectSame('simple shift violation audit code','shift_window_violation',$r['reason_code']);
expectSame('assigned shift does not fall back to auto',['holiday','shift'],$order);

$r=AttendanceGate::decide(7,'1405-07-25',$base+9*3600,'in',null,
    static fn($d)=>['is_official_holiday'=>false],static fn($u,$d)=>$simple,static fn($id,$d)=>null,static fn($u,$d,$s)=>$auto);
expectSame('assigned simple shift allows inside configured limits',true,$r['allowed']);
expectSame('assigned shift inside reason','within_shift',$r['reason']);
expectSame('assigned shift id',11,$r['shift_id']);
expectSame('simple shift audit code','simple_shift',$r['reason_code']);
$r=AttendanceGate::decide(7,'1405-07-25',$base+17*3600,'out',$base+9*3600,
    static fn($d)=>['is_official_holiday'=>false],static fn($u,$d)=>$simple,static fn($id,$d)=>null,static fn($u,$d,$s)=>$auto);
expectSame('simple shift permits checkout in range',true,$r['allowed']);
expectSame('simple checkout audit code','simple_shift',$r['reason_code']);
$r=AttendanceGate::decide(7,'1405-07-25',$base+20*3600,'out',$base+9*3600,
    static fn($d)=>['is_official_holiday'=>false],static fn($u,$d)=>$simple,static fn($id,$d)=>null,static fn($u,$d,$s)=>$auto);
expectSame('simple shift rejects checkout outside range',false,$r['allowed']);
expectSame('simple checkout violation audit code','shift_window_violation',$r['reason_code']);

$advanced=['id'=>12,'shift_id'=>12,'type'=>'advanced'];
$r=AttendanceGate::decide(7,'1405-07-25',$base+20*3600,'in',null,
    static fn($d)=>['is_official_holiday'=>true],static fn($u,$d)=>$advanced,
    static fn($id,$d)=>['segments'=>[['s'=>'09:00','e'=>'17:00','es'=>'08:30','ls'=>'09:30','ee'=>'16:30','le'=>'17:30']],'is_off'=>0,'day_config'=>[]],
    static fn($u,$d,$s)=>$auto);
expectSame('holiday applies Auto Shift instead of assigned schedule',false,$r['allowed']);
expectSame('holiday Auto Shift window reason','outside_shift',$r['reason']);
expectSame('holiday Auto Shift audit code','shift_window_violation',$r['reason_code']);

$r=AttendanceGate::decide(7,'1405-07-25',$base+10*3600,'in',null,
    static fn($d)=>['is_official_holiday'=>false],static fn($u,$d)=>$advanced,
    static fn($id,$d)=>['segments'=>[],'is_off'=>1,'day_config'=>[]],
    static fn($u,$d,$s)=>$auto);
expectSame('advanced off-day uses Auto Shift fallback',false,$r['allowed']);
expectSame('advanced off-day fallback reason','outside_shift',$r['reason']);

$r=AttendanceGate::decide(7,'1405-07-25',$base+10*3600,'in',null,
    static fn($d)=>['is_official_holiday'=>false],
    static fn($u,$d)=>['id'=>13,'shift_id'=>13,'type'=>'simple','weekly'=>json_encode([])],
    static fn($id,$d)=>null,
    static fn($u,$d,$s)=>$auto);
expectSame('simple day without segments falls back to Auto Shift',false,$r['allowed']);
expectSame('simple no-schedule fallback reason','outside_shift',$r['reason']);

$disabledAuto=$auto;
$disabledAuto['auto_shift_enabled']=0;
$r=decideGate(null,$disabledAuto,$base+23*3600,'in');
expectSame('disabled Auto Shift denies entry',false,$r['allowed']);
expectSame('disabled Auto Shift reason','auto_shift_disabled',$r['reason']);

$r=decideGate(null,$auto,$base+23*3600,'out');
expectSame('auto shift checkout remains unrestricted',true,$r['allowed']);
expectSame('auto checkout reason','auto_shift_checkout_unrestricted',$r['reason']);

foreach ([$r] as $decision) {
    expectSame('reason is always populated',true,isset($decision['reason'])&&$decision['reason']!=='');
    expectSame('decision exposes allowed key',true,array_key_exists('allowed',$decision));
    expectSame('decision exposes shift_id key',true,array_key_exists('shift_id',$decision));
}


$disabledAuto=$auto;
$disabledAuto['auto_shift_enabled']=0;
$r=decideGate(null,$disabledAuto,$at,'in');
expectDecision('disabled auto shift denies entry',$r,false,'auto_shift_disabled',0);

$unboundedAuto=$auto;
$unboundedAuto['checkin_any_time']=0;
$unboundedAuto['allowed_checkin_from']=null;
$unboundedAuto['allowed_checkin_to']=null;
$r=decideGate(null,$unboundedAuto,$at,'in');
expectDecision('enabled auto shift without configured window denies entry',$r,false,'auto_shift_window_not_configured',0);

$emptySimple=['id'=>13,'shift_id'=>13,'type'=>'simple','weekly'=>json_encode([$weekday=>[]])];
$r=AttendanceGate::decide(7,'1405-07-25',$at,'in',null,
    static fn($d)=>['is_official_holiday'=>false],static fn($u,$d)=>$emptySimple,
    static fn($id,$d)=>null,static fn($u,$d,$s)=>$auto);
expectDecision('simple day without schedule falls back to auto',$r,false,'outside_shift',0);

$r=AttendanceGate::decide(7,'1405-07-25',$at,'in',null,
    static fn($d)=>['is_official_holiday'=>false],static fn($u,$d)=>$advanced,
    static fn($id,$d)=>null,static fn($u,$d,$s)=>$auto);
expectDecision('missing advanced day falls back to auto',$r,false,'outside_shift',0);

$overallDay=['segments'=>[],'is_off'=>0,'day_config'=>['traffic_start'=>'08:00','traffic_end'=>'09:00']];
$r=AttendanceGate::decide(7,'1405-07-25',$at,'in',null,
    static fn($d)=>['is_official_holiday'=>false],static fn($u,$d)=>$advanced,
    static fn($id,$d)=>$overallDay,static fn($u,$d,$s)=>$auto);
expectDecision('advanced overall traffic window is enforced',$r,false,'outside_shift',12);

$r=decideGate(null,null,$at,'out');
expectDecision('no shift checkout remains open for auto-close policy',$r,true,'no_shift_checkout_open',null);

$r=decideGate(null,$auto,$at,'out');
expectDecision('auto shift checkout keeps legacy unrestricted policy',$r,true,'auto_shift_checkout_unrestricted',0);

$r=decideGate($simple,$auto,$at,'in');
expectDecision('assigned shift result has stable audit fields',$r,false,'outside_shift',11);

$r=decideGate(null,null,$at,'in',true);
expectDecision('holiday without configured Auto Shift denies entry',$r,false,'auto_shift_required',null);


// Exercise the production audit adapter without loading the API router or database.
if (!class_exists('Db', false)) {
    final class Db {
        public static array $writes = [];
        public static function run(string $sql, array $params = []): void {
            self::$writes[] = [$sql, $params];
        }
    }
}
$routesSource=file_get_contents(__DIR__.'/../lib/routes.php');
$auditStart=strpos($routesSource,'function _attendance_gate_audit(');
$auditEnd=strpos($routesSource,'/** Legacy attendance wrapper', $auditStart);
if($auditStart===false||$auditEnd===false)throw new RuntimeException('Canonical attendance audit adapter not found');
eval(substr($routesSource,$auditStart,$auditEnd-$auditStart));
Db::$writes=[];
_attendance_gate_audit(7,'1405-07-25','in',[
    'allowed'=>false,
    'reason'=>'auto_shift_required',
    'reason_code'=>'auto_shift_not_configured',
    'shift_id'=>null,
    'source'=>'auto_shift',
]);
expectSame('open attendance is persisted to audit log',1,count(Db::$writes));
expectSame('audit event name','attendance_gate_decision',Db::$writes[0][1][1]);
$auditMeta=json_decode((string)Db::$writes[0][1][2],true);
expectSame('audit stores canonical reason','auto_shift_required',$auditMeta['reason']??null);
expectSame('audit stores canonical reason code','auto_shift_not_configured',$auditMeta['reason_code']??null);
expectSame('audit stores decision source','auto_shift',$auditMeta['source']??null);
expectSame('audit stores denied decision',false,$auditMeta['allowed']??null);
expectSame('audit includes shift identity key',true,array_key_exists('shift_id',$auditMeta));
expectSame('audit stores null shift identity',null,$auditMeta['shift_id']);
expectSame('audit excludes raw punch timestamp',false,array_key_exists('timestamp',$auditMeta));

echo "Attendance shift gate regression: all scenarios passed.\n";
