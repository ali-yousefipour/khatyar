<?php
declare(strict_types=1);
require_once __DIR__.'/../lib/WorkReportReadScope.php';
require_once __DIR__.'/../lib/GpsWorkIntervals.php';
class Db {
    public static int $reads=0;
    public static function all($sql,$params=[]){
        if(!str_contains($sql,'gps_work_waivers'))throw new RuntimeException('unexpected SQL');
        self::$reads++;
        return [['start_at'=>$params[1],'end_at'=>substr($params[1],0,10).' 00:30:00']];
    }
    public static function run($sql,$params=[]){throw new RuntimeException('DDL during read');}
}
function checkLoad($ok,$message){if(!$ok)throw new RuntimeException($message);}
WorkReportReadScope::run(static function(){
    checkLoad(gps_work_is_waived(1,'2026-11-29 00:00:00','2026-11-29 00:30:00'),'exact waiver');
    checkLoad(!gps_work_is_waived(1,'2026-11-29 00:00:00','2026-11-29 01:00:00'),'no over-waiver');
    gps_work_waived_ranges(1,'2026-11-29');
    checkLoad(Db::$reads===1,'same day queried once');
    gps_work_waived_ranges(2,'2026-11-29');
    gps_work_waived_ranges(1,'2026-11-30');
    checkLoad(Db::$reads===3,'user and day isolated');
});
WorkReportReadScope::run(static function(){gps_work_waived_ranges(1,'2026-11-29');});
checkLoad(Db::$reads===4,'new report sees changed waiver');
$radio=file_get_contents(__DIR__.'/../app/radio-api-v2.php');
$a=strpos($radio,"if(\$op==='policy'&&\$method==='GET')");
$b=strpos($radio,"if(in_array(\$op", $a);
checkLoad($a!==false&&$b!==false&&str_contains(substr($radio,$a,$b-$a),'kh_radio_shift_enabled()'),'light policy dispatch');
checkLoad(strpos($radio,'?radio_audio_signed_user():au();')<$a,'policy authenticated');
checkLoad(!str_contains(substr($radio,$a,$b-$a),'Db::'),'no channel reads in policy handler');
echo "PASS report-scoped GPS waiver reads, no read DDL, authenticated lightweight radio policy\n";
