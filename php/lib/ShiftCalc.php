<?php
// موتور محاسبهٔ دقیق کارکرد شیفت؛ تقویم تعطیلات فقط از IranCalendar خوانده می‌شود.
class ShiftCalc
{
    static function hm($s){if(!$s||strpos((string)$s,':')===false)return null;$p=explode(':',(string)$s);return max(0,min(47,(int)$p[0]))*60+max(0,min(59,(int)($p[1]??0)));}
    static function normJdate($jdate){$jdate=str_replace('/','-',trim((string)$jdate));if(!preg_match('/^(\d{4})-(\d{1,2})-(\d{1,2})$/',$jdate,$m))return null;return sprintf('%04d-%02d-%02d',(int)$m[1],(int)$m[2],(int)$m[3]);}
    static function slashJdate($jdate){$jdate=self::normJdate($jdate);return $jdate?str_replace('-','/',$jdate):null;}
    static function jdateAddDays($jdate,$days){$ts=self::jdateToTs($jdate);if($ts===null||!function_exists('gregorian_to_jalali'))return null;$ts+=(int)$days*86400;[$jy,$jm,$jd]=gregorian_to_jalali((int)date('Y',$ts),(int)date('n',$ts),(int)date('j',$ts));return sprintf('%04d-%02d-%02d',$jy,$jm,$jd);}
    static function jdateToTs($jdate){$jdate=self::normJdate($jdate);if(!$jdate)return null;[$jy,$jm,$jd]=array_map('intval',explode('-',$jdate));[$gy,$gm,$gd]=jalali_to_gregorian($jy,$jm,$jd);return mktime(12,0,0,$gm,$gd,$gy);}
    static function jweekday($jdate){$ts=self::jdateToTs($jdate);if($ts===null)return null;$w=(int)date('w',$ts);return [6=>0,0=>1,1=>2,2=>3,3=>4,4=>5,5=>6][$w];}
    static function isFriday($jdate){return self::jweekday($jdate)===6;}
    static function isJalaliLeap($jy){$a=$jy-(($jy>=0)?474:473);$b=474+($a%2820);return ((($b+38)*682)%2816)<682;}
    static function jMonthDays($jy,$jm){if($jm>=1&&$jm<=6)return 31;if($jm>=7&&$jm<=11)return 30;return self::isJalaliLeap((int)$jy)?30:29;}
    static function monthReportLastDay($jy,$jm,$throughJdate=null){$days=self::jMonthDays((int)$jy,(int)$jm);$throughJdate=self::normJdate($throughJdate);$prefix=sprintf('%04d-%02d-',(int)$jy,(int)$jm);if($throughJdate&&$throughJdate<$prefix.'01')return 0;if($throughJdate&&strpos($throughJdate,$prefix)===0)return min($days,max(0,(int)substr($throughJdate,8,2)));return $days;}
    static function parseJson($v){if(is_array($v))return $v;if($v===null||$v==='')return [];$x=json_decode((string)$v,true);return is_array($x)?$x:[];}

    // منبع واحد تعطیلات: تقویم رسمی ایران + تعطیلات دستی سازمان.
    static function calendarDay($jdate){if(!class_exists('IranCalendar'))return ['is_official_holiday'=>false,'is_manual_holiday'=>false,'is_holiday'=>false,'title'=>'','source'=>'calculated'];try{$d=IranCalendar::day($jdate);return is_array($d)?$d:['is_official_holiday'=>false,'is_manual_holiday'=>false,'is_holiday'=>false,'title'=>'','source'=>'calculated'];}catch(Throwable $e){return ['is_official_holiday'=>false,'is_manual_holiday'=>false,'is_holiday'=>false,'title'=>'','source'=>'calculated'];}}
    static function effectiveHoliday($jdate,$fallback=false){$d=self::calendarDay($jdate);return (bool)$fallback||!empty($d['is_official_holiday'])||!empty($d['is_manual_holiday']);}
    static function segmentLength($seg){$a=self::hm($seg['s']??null);$b=self::hm($seg['e']??null);if($a===null||$b===null)return 0;if($b<=$a)$b+=1440;return max(0,$b-$a);}
    static function segmentWindow($seg,$baseTs){$a=self::hm($seg['s']??null);$b=self::hm($seg['e']??null);if($a===null||$b===null)return null;if($b<=$a)$b+=1440;$day0=strtotime(date('Y-m-d 00:00:00',$baseTs));return[$day0+$a*60,$day0+$b*60];}
    static function rotationSegments($shift,$jdate){$adv=self::parseJson($shift['advanced']??null);$rot=$adv['rotation']??$adv;if(!is_array($rot))return[];$start=self::normJdate($rot['cycle_start_jdate']??$rot['start_jdate']??'');if(!$start)return[];$cycle=$rot['cycle']??null;if(!is_array($cycle)||!$cycle)$cycle=[['days'=>7,'segments'=>[['s'=>'07:00','e'=>'15:00','es'=>'06:30','ls'=>'07:30','ee'=>'14:30','le'=>'15:30']]],['days'=>7,'segments'=>[['s'=>'15:00','e'=>'23:00','es'=>'14:30','ls'=>'15:30','ee'=>'22:30','le'=>'23:30']]],['days'=>7,'segments'=>[['s'=>'23:00','e'=>'07:00','es'=>'22:30','ls'=>'23:30','ee'=>'06:30','le'=>'07:30']]]];$st=self::jdateToTs($start);$dt=self::jdateToTs($jdate);if($st===null||$dt===null||$dt<$st)return[];$diffDays=(int)floor(($dt-$st)/86400);$len=0;foreach($cycle as $c)$len+=max(1,(int)($c['days']??1));if($len<=0)return[];$pos=$diffDays%$len;$acc=0;foreach($cycle as $c){$d=max(1,(int)($c['days']??1));if($pos>=$acc&&$pos<$acc+$d)return is_array($c['segments']??null)?$c['segments']:[];$acc+=$d;}return[];}
    static function daySegments($shift,$jdate,$dayRow=null){$type=$shift['type']??'simple';if($type==='advanced'){if(!$dayRow||!empty($dayRow['is_off']))return[];$segs=self::parseJson($dayRow['segments']??null);return is_array($segs)?$segs:[];}if($type==='floating')return[];if($type==='rotating')return self::rotationSegments($shift,$jdate);$weekly=self::parseJson($shift['weekly']??null);if(!is_array($weekly))return[];$wd=self::jweekday($jdate);$segs=$weekly[(string)$wd]??$weekly[$wd]??[];
        // Match the weekly editor's supported legacy representations: a list,
        // a day object with segments, or a single segment object.
        if(!is_array($segs))return [];
        if(isset($segs['segments'])&&is_array($segs['segments']))$segs=$segs['segments'];
        elseif(array_key_exists('s',$segs)||array_key_exists('e',$segs))$segs=[$segs];
        return array_values(array_filter($segs,static fn($segment)=>is_array($segment)&&isset($segment['s'],$segment['e'])));
    }
    static function overlapMinutes($a1,$a2,$b1,$b2){if(!$a1||!$a2||!$b1||!$b2||$a2<=$a1||$b2<=$b1)return 0;return max(0,(int)floor((min($a2,$b2)-max($a1,$b1))/60));}
    static function nightMinutes($inTs,$outTs,$nightStart='22:00',$nightEnd='06:00'){if(!$inTs||!$outTs||$outTs<=$inTs)return 0;$ns=self::hm($nightStart?:'22:00');$ne=self::hm($nightEnd?:'06:00');if($ns===null)$ns=1320;if($ne===null)$ne=360;if($ne<=$ns)$ne+=1440;$total=0;$cursor=strtotime(date('Y-m-d 00:00:00',$inTs))-86400;$endDay=strtotime(date('Y-m-d 00:00:00',$outTs))+86400;for($d=$cursor;$d<=$endDay;$d+=86400)$total+=self::overlapMinutes($inTs,$outTs,$d+$ns*60,$d+$ne*60);return $total;}
    static function expectedMinutes($shift,$jdate,$dayRow=null){if(!empty($dayRow['composite_parts'])){ $sum=0;foreach($dayRow['composite_parts'] as $part)$sum+=self::expectedMinutes($part['shift'],$jdate,$part['day_row']);return $sum; }$cal=self::calendarDay($jdate);if(self::isFriday($jdate)||!empty($cal['is_official_holiday'])||!empty($cal['is_manual_holiday']))return 0;$cfg=self::parseJson($dayRow['day_config']??null);if(isset($cfg['duty_min'])&&$cfg['duty_min']!=='')return max(0,(int)$cfg['duty_min']);if(($shift['type']??'')==='floating')return(int)($shift['float_minutes']??0);$expected=0;foreach(self::daySegments($shift,$jdate,$dayRow) as $seg)$expected+=self::segmentLength($seg);return $expected;}
    static function leaveExpectedMinutes($shift,$jdate,$dayRow=null): int {
        if(!empty($dayRow['composite_parts'])){
            $sum=0;foreach($dayRow['composite_parts'] as $part)$sum+=self::leaveExpectedMinutes($part['shift']??null,$jdate,$part['day_row']??null);
            return max(0,$sum);
        }
        $calendar=self::calendarDay($jdate);
        $offLike=self::isFriday($jdate)||!empty($calendar['is_official_holiday'])||!empty($calendar['is_manual_holiday']);
        if(($shift['type']??'')==='auto')return $offLike?0:max(0,(int)($shift['auto_expected_min']??453));
        return max(0,(int)self::expectedMinutes($shift,$jdate,$dayRow));
    }
    static function leaveDutyWindows($shift,$jdate,$dayRow=null,$baseTs=null){
        if(!is_array($shift))return[];
        $baseTs=$baseTs??self::jdateToTs($jdate);if($baseTs===null)return[];
        if(!empty($dayRow['composite_parts'])){
            $windows=[];
            foreach($dayRow['composite_parts'] as $part)
                $windows=array_merge($windows,self::leaveDutyWindows($part['shift']??null,$jdate,$part['day_row']??null,$baseTs));
            return self::mergeTimeWindows($windows);
        }
        $type=$shift['type']??'simple';$cfg=self::parseJson($dayRow['day_config']??null);
        if(in_array($type,['auto','floating'],true)||($type==='advanced'&&($cfg['type']??'')==='floating'))return[];
        $windows=[];
        foreach(self::daySegments($shift,$jdate,$dayRow) as $segment){
            $window=self::segmentWindow($segment,$baseTs);
            if($window)$windows[]=$window;
        }
        return self::mergeTimeWindows($windows);
    }
    static function mergeTimeWindows(array $windows): array {
        $windows=array_values(array_filter($windows,static fn($window)=>is_array($window)&&isset($window[0],$window[1])&&(int)$window[1]>(int)$window[0]));
        usort($windows,static fn($a,$b)=>(int)$a[0]<=>(int)$b[0]);$merged=[];
        foreach($windows as $window){$start=(int)$window[0];$end=(int)$window[1];$last=count($merged)-1;
            if($last>=0&&$start<=$merged[$last][1])$merged[$last][1]=max($merged[$last][1],$end);
            else $merged[]=[$start,$end];
        }
        return $merged;
    }
    // Legacy requests can contain Persian/Arabic digits, unpadded dates or
    // slashes. Normalize them once for every attendance-report consumer.
    static function normalizeRequestDate($value): ?string {
        $date=self::normJdate(strtr((string)$value,['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']));
        if(!$date)return null;
        [$year,$month,$day]=array_map('intval',explode('-',$date));
        if($month<1||$month>12||$day<1||$day>self::jMonthDays($year,$month))return null;
        return $date;
    }
    // Project already-approved, user-scoped requests onto a bounded range.
    // Keep recorded request minutes separate from the actual duty credit.
    static function approvedRequestDays(array $rows,string $first,string $last): array {
        $first=self::normalizeRequestDate($first);$last=self::normalizeRequestDate($last);
        if(!$first||!$last||$last<$first)return [];
        $firstTs=self::jdateToTs($first);$lastTs=self::jdateToTs($last);
        $unique=[];$days=[];
        $clock=static function($value){
            $value=trim(strtr((string)$value,['۰'=>'0','۱'=>'1','۲'=>'2','۳'=>'3','۴'=>'4','۵'=>'5','۶'=>'6','۷'=>'7','۸'=>'8','۹'=>'9','٠'=>'0','١'=>'1','٢'=>'2','٣'=>'3','٤'=>'4','٥'=>'5','٦'=>'6','٧'=>'7','٨'=>'8','٩'=>'9']));
            if(!preg_match('/^([0-9]{1,2}):([0-5][0-9])(?::[0-5][0-9])?$/D',$value,$m)||(int)$m[1]>47)return null;
            return sprintf('%02d:%02d',(int)$m[1],(int)$m[2]);
        };
        foreach($rows as $row){
            if(!is_array($row)||isset($row['status'])&&$row['status']!=='approved')continue;
            $type=$row['type']??'';
            if(!in_array($type,['annual','sick','unpaid','mission','overtime'],true))continue;
            $hourly=($row['unit']??'')==='hourly';
            $from=($hourly?self::normalizeRequestDate($row['the_date']??null):null)
                ?:self::normalizeRequestDate($row['from_jdate']??null)
                ?:self::normalizeRequestDate($row['the_date']??null);
            $to=$hourly?$from:(self::normalizeRequestDate($row['to_jdate']??null)?:$from);
            if(!$from||!$to||$to<$from||$to<$first||$from>$last)continue;
            $fromTime=$hourly?$clock($row['from_time']??null):null;
            $toTime=$hourly?$clock($row['to_time']??null):null;
            $minutes=max(0,(int)($row['minutes']??0));
            if($hourly&&$minutes===0&&$fromTime!==null&&$toTime!==null)
                $minutes=max(0,self::hm($toTime)-self::hm($fromTime));
            $unit=$hourly?'hourly':'daily';
            $key=implode("\x1f",[$type,$unit,$from,$to,$fromTime??'',$toTime??'']);
            // Identical legacy rows with different date spelling are one request.
            if(isset($unique[$key])&&$unique[$key]['minutes']>=$minutes)continue;
            $unique[$key]=compact('type','unit','from','to','fromTime','toTime','minutes');
        }
        foreach($unique as $request){
            $fromTs=self::jdateToTs($request['from']);$toTs=self::jdateToTs($request['to']);
            if($request['unit']==='hourly'&&$request['minutes']<=0)continue;
            $dayCount=max(1,(int)round(($toTs-$fromTs)/86400)+1);
            $total=$request['minutes'];
            if($request['unit']==='daily'&&$total<=0)$total=$dayCount*480;
            $base=intdiv($total,$dayCount);$remainder=$total%$dayCount;
            for($ts=max($firstTs,$fromTs);$ts<=min($lastTs,$toTs);$ts=strtotime('+1 day',$ts)){
                [$y,$m,$d]=gregorian_to_jalali((int)date('Y',$ts),(int)date('n',$ts),(int)date('j',$ts));
                $date=sprintf('%04d-%02d-%02d',$y,$m,$d);
                $minutes=$base+((int)round(($ts-$fromTs)/86400)<$remainder?1:0);
                $type=$request['type'];
                if(!isset($days[$date][$type]))$days[$date][$type]=['minutes'=>0,'coverage'=>[]];
                $days[$date][$type]['minutes']+=$minutes;
                $days[$date][$type]['coverage'][]=['jdate'=>$date,'unit'=>$request['unit'],'minutes'=>$minutes,
                    'from_time'=>$request['fromTime'],'to_time'=>$request['toTime']];
            }
        }
        return $days;
    }
    static function approvedLeaveRequestsForDate(array $days,string $date): array {
        $requests=[];$next=self::jdateAddDays($date,1);
        foreach(['annual','sick','unpaid'] as $type){
            foreach($days[$date][$type]['coverage']??[] as $request)$requests[]=$request;
            // A shift is owned by its entry date: after-midnight hourly leave
            // can cover the previous shift's duty, including month boundaries.
            foreach($days[$next][$type]['coverage']??[] as $request)
                if(($request['unit']??'')==='hourly')$requests[]=$request;
        }
        return $requests;
    }
    /** Credit approved leave only against scheduled duty; raw leave duration remains a separate report metric. */
    static function approvedLeaveCoverageMinutes($shift,$jdate,$dayRow,array $requests): int {
        $expected=self::leaveExpectedMinutes($shift,$jdate,$dayRow);
        if($expected<=0||!$requests)return 0;
        $workDate=self::normJdate($jdate);if(!$workDate)return 0;
        $base=self::jdateToTs($workDate);if($base===null)return 0;
        $dutyWindows=self::leaveDutyWindows($shift,$workDate,$dayRow,$base);
        $leaveWindows=[];$unplacedMinutes=0;$fullDay=false;
        foreach($requests as $request){
            if(!is_array($request))continue;
            $requestDate=self::normJdate($request['jdate']??$workDate);
            if(!$requestDate)continue;
            $unit=($request['unit']??'daily')==='hourly'?'hourly':'daily';
            if($unit!=='hourly'){
                if($requestDate===$workDate){$fullDay=true;break;}
                continue;
            }
            // Without fixed duty windows, only same-calendar-day duration can be placed.
            if(!$dutyWindows&&$requestDate!==$workDate)continue;
            $from=self::hm($request['from_time']??null);$to=self::hm($request['to_time']??null);
            if($from!==null&&$to!==null&&$to>$from){
                $requestBase=self::jdateToTs($requestDate);if($requestBase===null)continue;
                $requestDay0=strtotime(date('Y-m-d 00:00:00',$requestBase));
                $leaveWindows[]=[$requestDay0+$from*60,$requestDay0+$to*60];
            }elseif($requestDate===$workDate)$unplacedMinutes+=max(0,(int)($request['minutes']??0));
        }
        if($fullDay)return $expected;
        $leaveWindows=self::mergeTimeWindows($leaveWindows);
        if(!$leaveWindows)return min($expected,$unplacedMinutes);
        if(!$dutyWindows){
            $covered=0;foreach($leaveWindows as [$start,$end])$covered+=(int)floor(($end-$start)/60);
            return min($expected,$covered+$unplacedMinutes);
        }
        $coveredSeconds=0;
        foreach($leaveWindows as [$leaveStart,$leaveEnd])foreach($dutyWindows as [$dutyStart,$dutyEnd])
            $coveredSeconds+=max(0,min($leaveEnd,$dutyEnd)-max($leaveStart,$dutyStart));
        return min($expected,(int)floor($coveredSeconds/60)+$unplacedMinutes);
    }
    // موظفی سپری‌شدهٔ روز جاری؛ برای شیفت‌های بدون ساعت شروع/پایان قابل استنتاج نیست.
    static function elapsedExpectedMinutes($shift,$jdate,$dayRow=null,$asOfTs=null){if(!empty($dayRow['composite_parts'])){$sum=0;foreach($dayRow['composite_parts'] as $part){$n=self::elapsedExpectedMinutes($part['shift'],$jdate,$part['day_row'],$asOfTs);if($n===null)return null;$sum+=$n;}return $sum;}$type=$shift['type']??'simple';if(in_array($type,['auto','floating'],true))return null;$expected=max(0,(int)self::expectedMinutes($shift,$jdate,$dayRow));if($expected===0)return 0;$base=self::jdateToTs($jdate);if($base===null)return null;$segments=self::daySegments($shift,$jdate,$dayRow);if(!$segments)return null;$asOfTs=$asOfTs===null?time():(int)$asOfTs;$elapsed=0;foreach($segments as $seg){$win=self::segmentWindow($seg,$base);if(!$win)continue;[$start,$end]=$win;$elapsed+=self::overlapMinutes($start,min($end,$asOfTs),$start,$end);}return min($expected,$elapsed);}
    static function roleOtCap($shift){$cap=$shift['auto_ot_cap_min']??null;if($cap!==null&&$cap!=='')return max(0,(int)$cap);$txt=trim((string)($shift['role_key']??'').' '.trim((string)($shift['role_title']??$shift['role']??'')));if(preg_match('/اداری|niroo|office/i',$txt))return 240;if(preg_match('/بازرس|سربازرس|inspector/i',$txt))return 147;return 27;}
    // تردد شبانه: اگر خروج از نظر ساعت قبل/مساوی ورود باشد، خروج متعلق به روز بعد است.
    // این نرمال‌سازی در هسته محاسبه انجام می‌شود تا تردد دستی، اصلاح‌شده و تردد عادی
    // دقیقاً یک رفتار داشته باشند و session شبانه در روز ورود محاسبه شود.
    static function normalizeSessionPair($in,$out){
        $in=(int)$in; $out=(int)$out;
        if($in<=0||$out<=0)return [$in,$out];
        if($out<=$in){
            $inClock=((int)date('G',$in))*60+(int)date('i',$in);
            $outClock=((int)date('G',$out))*60+(int)date('i',$out);
            if($outClock<=$inClock)$out+=86400;
        }
        return [$in,$out];
    }
    static function validSessionParts($session, $rawOutOverride = null) {
        if (empty($session['in'])) return [];
        $rawIn = (int)$session['in'];
        $rawOut = $rawOutOverride !== null
            ? (int)$rawOutOverride
            : (!empty($session['out']) ? (int)$session['out'] : 0);
        if ($rawOut <= 0) return [];
        [$rawIn, $rawOut] = self::normalizeSessionPair($rawIn, $rawOut);
        if ($rawIn <= 0 || $rawOut <= $rawIn) return [];
        $in = isset($session['clip_start']) && $session['clip_start'] !== ''
            ? max($rawIn, (int)$session['clip_start']) : $rawIn;
        $out = isset($session['clip_end']) && $session['clip_end'] !== ''
            ? min($rawOut, (int)$session['clip_end']) : $rawOut;
        if ($out <= $in) return [];

        // Device telemetry is diagnostic evidence, not an automatic deduction from recorded presence.
        return [[$in, $out]];
    }

    static function sessionTotals($shift, $jdate, $sessions) {
        $worked=0; $night=0; $inMin=null; $outMax=null; $now=time(); $todayJ=null;
        if (function_exists('gregorian_to_jalali')) {
            [$ty,$tm,$td]=gregorian_to_jalali((int)date('Y'),(int)date('n'),(int)date('j'));
            $todayJ=sprintf('%04d-%02d-%02d',$ty,$tm,$td);
        }
        $windows=[];
        foreach ($sessions as $session) {
            if (empty($session['in'])) continue;
            $rawOut = !empty($session['out'])
                ? (int)$session['out']
                : ((self::normJdate($jdate)===$todayJ) ? $now : null);
            if (!$rawOut) continue;
            foreach (self::validSessionParts($session, $rawOut) as $part) {
                $windows[]=$part;
            }
        }
        // Count actual presence once, even if a duplicate/replayed punch or
        // a correction creates overlapping sessions. Preserve real gaps.
        foreach(self::mergeTimeWindows($windows) as [$in,$out]){
            $worked += (int)floor(($out-$in)/60);
            $night += self::nightMinutes($in,$out,$shift['night_start']??'22:00',$shift['night_end']??'06:00');
            if ($inMin===null || $in<$inMin) $inMin=$in;
            if ($outMax===null || $out>$outMax) $outMax=$out;
        }
        return [$worked,$night,$inMin,$outMax,$now,$todayJ];
    }

    /**
     * Each temporary cover has its own shift, accounting rules and attendance window.
     * Clipping to non-overlapping windows prevents counting the same punch twice.
     * Extra time outside proven assigned windows remains visible as raw work,
     * but cannot be attributed to an arbitrary replacement policy.
     */
    static function classifyCompositeDay($shift,$jdate,$dayRow,$sessions,$fallbackHoliday=false){
        $parts=$dayRow['composite_parts']??[];
        $base=self::jdateToTs($jdate);
        if(!$parts||$base===null)throw new LogicException('Invalid composite shift without bounded parts');
        // Scheduled intervals take precedence over discretionary overtime.
        // A minute belongs to one source shift even at touching edges.
        $regular=[];
        foreach($parts as $index=>$part)foreach($part['day_row']['segments']??[] as $segment){
            $window=self::segmentWindow($segment,$base);
            if(!$window)throw new LogicException('Invalid composite source segment');
            $regular[]=['part'=>$index,'start'=>$window[0],'end'=>$window[1]];
        }
        $subtract=static function(array $fragments,array $used): array {
            $result=[];
            foreach($fragments as $fragment){
                [$a,$b]=$fragment;[$c,$d]=$used;
                if($b<=$c||$d<=$a){$result[]=$fragment;continue;}
                if($a<$c)$result[]=[$a,$c];
                if($d<$b)$result[]=[$d,$b];
            }
            return $result;
        };
        $claimedOvertime=[];
        $totals=null;$attributed=0;
        $fields=['in_shift','expected','overtime','surplus','shortage','night','friday',
            'holiday','friday_work','holiday_work','friday_overtime','holiday_overtime',
            'total_overtime','holiday_friday_overtime','late_in','early_out'];
        foreach($parts as $index=>$part){
            $sourceShift=$part['shift'];$sourceDay=$part['day_row'];
            $cfg=self::parseJson($sourceDay['day_config']??null);
            $windows=[];
            foreach($regular as $window)if($window['part']===$index)
                $windows[]=[$window['start'],$window['end']];
            // OT only in explicit source-defined windows, outside every regular duty.
            foreach($regular as $window){
                if($window['part']!==$index)continue;
                $extra=[];
                if((int)($cfg['ot_begin']??0)>0)
                    $extra[]=[$window['start']-max(0,(int)$cfg['ot_begin'])*60,$window['start']];
                if((int)($cfg['ot_end']??0)>0)
                    $extra[]=[$window['end'],$window['end']+max(0,(int)$cfg['ot_end'])*60];
                foreach($extra as $candidate){
                    $fragments=[$candidate];
                    foreach($regular as $scheduled)
                        $fragments=$subtract($fragments,[$scheduled['start'],$scheduled['end']]);
                    foreach($claimedOvertime as $used)
                        $fragments=$subtract($fragments,$used);
                    foreach($fragments as $fragment){
                        if($fragment[1]<=$fragment[0])continue;
                        $windows[]=$fragment;$claimedOvertime[]=$fragment;
                    }
                }
            }
            usort($windows,static fn($x,$y)=>$x[0]<=>$y[0]);
            $joined=[];
            foreach($windows as $window){
                $last=count($joined)-1;
                if($last>=0&&$window[0]<=$joined[$last][1])
                    $joined[$last][1]=max($joined[$last][1],$window[1]);
                else $joined[]=$window;
            }
            $sourceSessions=[];
            foreach($joined as $window)foreach($sessions as $session){
                if(empty($session['in']))continue;
                $piece=$session;
                $piece['clip_start']=max($window[0],(int)($session['clip_start']??0));
                $piece['clip_end']=min($window[1],(int)($session['clip_end']??PHP_INT_MAX));
                if($piece['clip_end']>$piece['clip_start'])$sourceSessions[]=$piece;
            }
            $result=self::classifyDay($sourceShift,$jdate,$sourceDay,$sourceSessions,$fallbackHoliday);
            if($totals===null){
                $totals=$result;
                foreach($fields as $key)$totals[$key]=0;
                $totals['composite_parts']=[];
                $totals['is_off']=true;
            }
            foreach($fields as $key)$totals[$key]+=(int)($result[$key]??0);
            $attributed+=(int)($result['worked']??0);
            $totals['is_off']=$totals['is_off']&&($result['is_off']??false);
            $totals['composite_parts'][]=['request_id'=>$part['request_id']??0,
                'absent_user_id'=>$part['absent_user_id']??null,'work'=>$result];
        }
        [$worked,$rawNight,$inMin,$outMax]=self::sessionTotals($shift,$jdate,$sessions);
        $totals['worked']=$worked;
        $totals['unattributed_work_minutes']=max(0,$worked-$attributed);
        $totals['in']=$inMin?date('H:i',$inMin):null;
        $totals['out']=$outMax?date('H:i',$outMax):null;
        $totals['friday_workday']=$totals['friday_work']>0?1:0;
        return $totals;
    }
    static function classifyDay($shift,$jdate,$dayRow,$sessions,$fallbackHoliday=false){
        if(!empty($dayRow['composite_parts']))return self::classifyCompositeDay($shift,$jdate,$dayRow,$sessions,$fallbackHoliday);
        $cal=self::calendarDay($jdate);if($shift===null){
            [$worked,$night,$inMin,$outMax]=self::sessionTotals([],$jdate,$sessions);
            $metrics=array_fill_keys(['in_shift','expected','overtime','surplus','shortage','night','friday','holiday','friday_work','holiday_work','friday_overtime','holiday_overtime','total_overtime','holiday_friday_overtime','friday_workday','late_in','early_out'],0);
            return array_merge($metrics,['jdate'=>$jdate,'worked'=>$worked,'in'=>$inMin?date('H:i',$inMin):null,'out'=>$outMax?date('H:i',$outMax):null,'is_off'=>true,'is_friday'=>self::isFriday($jdate),'is_holiday'=>(bool)$fallbackHoliday||!empty($cal['is_official_holiday'])||!empty($cal['is_manual_holiday']),'holiday_title'=>$cal['title']??'','holiday_source'=>$cal['source']??'']);
        }
        $isHoliday=(bool)$fallbackHoliday||!empty($cal['is_official_holiday'])||!empty($cal['is_manual_holiday']);
        $isFriday=self::isFriday($jdate);
        $type=$shift['type']??'simple';
        [$worked,$night,$inMin,$outMax,$now,$todayJ]=self::sessionTotals($shift,$jdate,$sessions);
        $cfg=self::parseJson($dayRow['day_config']??null);
        $expected=self::expectedMinutes($shift,$jdate,$dayRow);
        $durationOnly=in_array($type,['auto','floating'],true)||($type==='advanced'&&($cfg['type']??'')==='floating');
        $segs=$durationOnly?[]:self::daySegments($shift,$jdate,$dayRow);
        $inShift=0;$late=0;$early=0;$graceCredit=0;
        $jTs=self::jdateToTs($jdate);
        $windows=[];$covered=[];$coveredByWindow=[];
        if(!$durationOnly&&$jTs!==null&&$segs){
            foreach($segs as $seg){
                $win=self::segmentWindow($seg,$jTs);
                if(!$win)continue;
                [$ss,$ee]=$win;$windowIndex=count($windows);$windows[]=$win;$coveredByWindow[$windowIndex]=[];
                foreach($sessions as $sx){
                    if(empty($sx['in']))continue;
                    $rawSo=!empty($sx['out'])?(int)$sx['out']:(self::normJdate($jdate)===$todayJ?$now:null);
                    if(!$rawSo)continue;
                    foreach(self::validSessionParts($sx,$rawSo) as [$si,$so]){
                        $left=max($si,$ss);$right=min($so,$ee);
                        if($right>$left){$covered[]=[$left,$right];$coveredByWindow[$windowIndex][]=[$left,$right];}
                    }
                }
            }
            // Merge overlap, including duplicate punches, before crediting duty.
            usort($covered,static fn($x,$y)=>$x[0]<=>$y[0]);
            $left=null;$right=null;$seconds=0;
            foreach($covered as [$l,$r]){
                if($left===null){$left=$l;$right=$r;}
                elseif($l<=$right)$right=max($right,$r);
                else{$seconds+=$right-$left;$left=$l;$right=$r;}
            }
            if($left!==null)$seconds+=$right-$left;
            $inShift=(int)floor($seconds/60);
            if($windows&&$inMin!==null&&$outMax!==null){
                // Measure edge gaps inside each scheduled segment. Using the
                // first start and last end as one continuous window wrongly
                // counts breaks between split shifts as early departure.
                $rawLate=0;$rawEarly=0;
                foreach($windows as $index=>[$ss,$ee]){
                    $parts=$coveredByWindow[$index]??[];
                    if(!$parts)continue; // A fully missed segment is already in expected - inShift.
                    $firstCovered=min(array_column($parts,0));
                    $lastCovered=max(array_column($parts,1));
                    $rawLate+=max(0,(int)floor(($firstCovered-$ss)/60));
                    $rawEarly+=max(0,(int)floor(($ee-$lastCovered)/60));
                }
                $lateGrace=min($rawLate,max(0,(int)($cfg['late_ok']??$shift['late_ok']??0)));
                $earlyGrace=min($rawEarly,max(0,(int)($cfg['early_ok']??$shift['early_ok']??0)));
                $late=$rawLate-$lateGrace;$early=$rawEarly-$earlyGrace;
                if($inShift>0)$graceCredit=$lateGrace+$earlyGrace;
                else{$late=$rawLate;$early=$rawEarly;}
            }
        }else $inShift=$worked;
        // جمعه و تعطیلات رسمی/دستی در کل سامانه «روز غیرکاری» هستند.
        // حضور در این روزها فقط به‌عنوان جمعه‌کاری/تعطیل‌کاری ثبت می‌شود و
        // هرگز موظفی، کسری کار یا غیبت تولید نمی‌کند.
        $fridayMin=$isFriday?$worked:0;
        $holidayMin=($isHoliday&&!$isFriday)?$worked:0;
        $offLike=($isFriday||($isHoliday&&!$isFriday));
        if($offLike){
            $expected=0;
            $inShift=0;
            $late=0;
            $early=0;
        }
        if($type==='auto'){$expected=$offLike?0:(int)($shift['auto_expected_min']??453);$cap=max(0,(int)($shift['auto_ot_cap_min']??27));$rawExtra=$offLike?0:max(0,$worked-$expected);$overtime=$offLike?0:min($rawExtra,$cap);$surplus=$offLike?0:max(0,$rawExtra-$cap);$shortage=$offLike?0:max(0,$expected-min($worked,$expected));if(empty($shift['night_calc']))$night=0;return ['jdate'=>$jdate,'worked'=>$worked,'in_shift'=>$inShift,'expected'=>$expected,'overtime'=>$overtime,'surplus'=>$surplus,'shortage'=>$shortage,'night'=>$night,'friday'=>$fridayMin,'holiday'=>$holidayMin,'friday_work'=>$fridayMin,'holiday_work'=>$holidayMin,'friday_overtime'=>$fridayMin,'holiday_overtime'=>$holidayMin,'total_overtime'=>$overtime+$fridayMin+$holidayMin,'holiday_friday_overtime'=>$fridayMin+$holidayMin,'friday_workday'=>$fridayMin>0?1:0,'late_in'=>0,'early_out'=>0,'in'=>$inMin?date('H:i',$inMin):null,'out'=>$outMax?date('H:i',$outMax):null,'is_off'=>$offLike,'is_friday'=>$isFriday,'is_holiday'=>$isHoliday,'holiday_title'=>$cal['title']??'','holiday_source'=>$cal['source']??''];}
        $dailyCap=max(0,(int)(isset($cfg['daily_ot'])&&$cfg['daily_ot']!==null?$cfg['daily_ot']:($shift['daily_ot_cap']??27)));
        $rawExtra=$offLike?0:max(0,$worked-$expected);
        // Calendar overtime windows are additional eligible time, subject to the daily cap.
        $windowExtra=0;$windowParts=[];
        if(!$offLike&&$jTs!==null&&$segs&&(array_key_exists('ot_begin',$cfg)||array_key_exists('ot_end',$cfg))){
          foreach($segs as $seg){$win=self::segmentWindow($seg,$jTs);if(!$win)continue;[$ss,$ee]=$win;
            foreach([['ot_begin',$ss-max(0,(int)($cfg['ot_begin']??0))*60,$ss],['ot_end',$ee,$ee+max(0,(int)($cfg['ot_end']??0))*60]] as $window){
              if(empty($cfg[$window[0]]))continue;
              foreach($sessions as $session){
                $sessionEnd=!empty($session['out'])?(int)$session['out']:(self::normJdate($jdate)===$todayJ?$now:null);
                if(!$sessionEnd)continue;
                foreach(self::validSessionParts($session,$sessionEnd) as $part){
                  $partStart=max($part[0],$window[1]);$partEnd=min($part[1],$window[2]);
                  if($partEnd>$partStart)$windowParts[]=[$partStart,$partEnd];
                }
              }
            }
          }
          usort($windowParts,static fn($first,$second)=>$first[0]<=>$second[0]);
          $unionStart=null;$unionEnd=null;$windowSeconds=0;
          foreach($windowParts as $part){
            if($unionStart===null){[$unionStart,$unionEnd]=$part;}
            elseif($part[0]<=$unionEnd)$unionEnd=max($unionEnd,$part[1]);
            else{$windowSeconds+=$unionEnd-$unionStart;[$unionStart,$unionEnd]=$part;}
          }
          if($unionStart!==null)$windowSeconds+=$unionEnd-$unionStart;
          $windowExtra=(int)floor($windowSeconds/60);
        }
        $rawExtra=max($rawExtra,$windowExtra);
        $overtime=$offLike?0:min($rawExtra,$dailyCap);
        $shortage=$offLike?0:($durationOnly
            ?max(0,$expected-min($worked,$expected))
            :min($expected,max(0,$expected-min($inShift,$expected)-$graceCredit,$late+$early)));if(empty($shift['night_calc']))$night=0;$surplus=$offLike?0:max(0,$rawExtra-$overtime);
        return ['jdate'=>$jdate,'worked'=>$worked,'in_shift'=>$inShift,'expected'=>$expected,'overtime'=>$overtime,'shortage'=>$shortage,'night'=>$night,'friday'=>$fridayMin,'holiday'=>$holidayMin,'friday_work'=>$fridayMin,'holiday_work'=>$holidayMin,'friday_overtime'=>$fridayMin,'holiday_overtime'=>$holidayMin,'total_overtime'=>$overtime+$fridayMin+$holidayMin,'holiday_friday_overtime'=>$fridayMin+$holidayMin,'friday_workday'=>$fridayMin>0?1:0,'late_in'=>$late,'early_out'=>$early,'surplus'=>$surplus,'in'=>$inMin?date('H:i',$inMin):null,'out'=>$outMax?date('H:i',$outMax):null,'is_off'=>empty($segs)&&$type!=='floating'||$offLike,'is_friday'=>$isFriday,'is_holiday'=>$isHoliday,'holiday_title'=>$cal['title']??'','holiday_source'=>$cal['source']??''];}
    static function autoDayWork($shift,$jdate,$sessions,$isHoliday){return self::classifyDay($shift,$jdate,null,$sessions,$isHoliday);}
    static function dayWork($shift,$jdate,$dayRow,$sessions,$isHoliday){return self::classifyDay($shift,$jdate,$dayRow,$sessions,$isHoliday);}
    /** Shared per-segment threshold contract for the validator and calendar clients. */
    static function segmentTrafficLimits(array $seg,array $cfg=[]): ?array {
        $start=self::hm($seg['s']??null);$end=self::hm($seg['e']??null);
        if($start===null||$end===null)return null;
        $entryStart=self::hm($seg['es']??null);
        $entryEnd=self::hm($seg['ls']??null);
        $exitStart=self::hm($seg['ee']??null);
        $exitEnd=self::hm($seg['le']??null);
        if($entryStart===null)$entryStart=max(0,$start-60);
        if(!empty($cfg['float_before']))$entryStart-=max(0,(int)$cfg['float_before'])%1440;
        if($entryEnd===null)$entryEnd=$start+60;
        if($exitStart===null)$exitStart=max(0,$end-60);
        if($exitEnd===null)$exitEnd=$end+60;
        $normalize=static fn(int $n):int=>(($n%1440)+1440)%1440;
        $format=static fn(int $n):string=>sprintf('%02d:%02d',intdiv($n,60),$n%60);
        $entryStart=$normalize($entryStart);$entryEnd=$normalize($entryEnd);
        $exitStart=$normalize($exitStart);$exitEnd=$normalize($exitEnd);
        return [
            'entry_start_min'=>$entryStart,'entry_end_min'=>$entryEnd,
            'exit_start_min'=>$exitStart,'exit_end_min'=>$exitEnd,
            'entry_from'=>$format($entryStart),'entry_until'=>$format($entryEnd),
            'exit_from'=>$format($exitStart),'exit_until'=>$format($exitEnd)
        ];
    }
    // Read-only schedule projection. Use the same policy and date anchoring as
    // calendarRegistration; never invent directional restrictions for a legacy
    // calendar day or a floating day that only uses an overall traffic window.
    static function scheduleTrafficDetails(array $shift,string $jdate,$dayRow=null,bool $forceFixed=false): array {
        if(!empty($dayRow['composite_parts'])){
            $segments=[];
            foreach($dayRow['composite_parts'] as $part){
                $detail=self::scheduleTrafficDetails($part['shift'],$jdate,$part['day_row'],true);
                foreach($detail['segments'] as $segment){
                    $segment['request_id']=$part['request_id']??null;
                    $segment['absent_user_id']=$part['absent_user_id']??null;
                    $segments[]=$segment;
                }
            }
            return ['segments'=>$segments,'traffic_policy'=>['mode'=>'composite','shift_type'=>'advanced']];
        }
        $cfg=self::parseJson($dayRow['day_config']??null);
        $type=$shift['type']??'simple';
        $floating=$type==='floating'||($type==='advanced'&&($cfg['type']??'')==='floating');
        $segments=self::daySegments($shift,$jdate,$dayRow);
        $configured=self::hasDirectionalTrafficLimits($segments);
        $directional=!$floating&&$segments&&($forceFixed||$type!=='advanced'||$configured);
        $normalize=static fn(int $n):int=>(($n%1440)+1440)%1440;
        $clock=static fn(int $n):string=>sprintf('%02d:%02d',intdiv($n,60),$n%60);
        $overallStart=self::hm($cfg['traffic_start']??null);$overallEnd=self::hm($cfg['traffic_end']??null);
        $hasOverall=$overallStart!==null&&$overallEnd!==null;
        $policy=['mode'=>$directional?'directional':($hasOverall?'overall':'unrestricted'),
                 'shift_type'=>$floating?'floating':$type];
        // Advanced directional policies supersede the obsolete overall bounds.
        if($hasOverall&&(!$directional||$type!=='advanced')){
            $policy['from']=$clock($normalize($overallStart));$policy['until']=$clock($normalize($overallEnd));
        }
        $base=self::jdateToTs($jdate);$midnight=$base===null?null:strtotime(date('Y-m-d 00:00:00',$base));
        $out=[];
        foreach($segments as $segment){
            if(!is_array($segment))continue;
            $segment['traffic_mode']=$policy['mode'];
            if($directional){
                $limitsCfg=$cfg;
                if(($type==='advanced'||$forceFixed)&&self::hm($segment['es']??null)!==null)unset($limitsCfg['float_before']);
                $limits=self::segmentTrafficLimits($segment,$limitsCfg);
                $work=$base===null?null:self::segmentWindow($segment,$base);
                if($limits&&$work){
                    $entry=self::datedTrafficWindow($work[0],$limits['entry_start_min'],$limits['entry_end_min']);
                    $exit=self::datedTrafficWindow($work[1],$limits['exit_start_min'],$limits['exit_end_min']);
                    foreach(['entry_from'=>[$limits['entry_from'],$entry[0]],'entry_until'=>[$limits['entry_until'],$entry[1]],
                             'exit_from'=>[$limits['exit_from'],$exit[0]],'exit_until'=>[$limits['exit_until'],$exit[1]]] as $key=>$value){
                        $segment['allowed_'.$key]=$value[0];
                        $segment['allowed_'.$key.'_day_offset']=(int)floor((strtotime(date('Y-m-d 00:00:00',$value[1]))-$midnight)/86400);
                    }
                }
            }
            $out[]=$segment;
        }
        return ['segments'=>$out,'traffic_policy'=>$policy];
    }
    // Registration time limits are entered at minute precision and include the final minute.
    static function minuteInThreshold($mins,$start,$end){if($start===null||$end===null)return false;if($end<$start)return $mins>=$start||$mins<=$end;return $mins>=$start&&$mins<=$end;}
    static function minuteInWindow($mins,$start,$end){if($start===null||$end===null)return false;if($end<$start)return $mins>=$start||$mins<=$end;return $mins>=$start&&$mins<=$end;}
    static function checkTrafficWindow($dayRow,$ts){
        $cfg=self::parseJson($dayRow['day_config']??null);
        $start=self::hm($cfg['traffic_start']??null);$end=self::hm($cfg['traffic_end']??null);
        $minutes=(int)date('G',$ts)*60+(int)date('i',$ts);
        if($start!==null&&$end!==null&&!self::minuteInWindow($minutes,$start,$end))return ['ok'=>false,'reason'=>'ثبت تردد خارج از بازه مجاز تقویمی است.'];
        return ['ok'=>true];
    }
    // Anchor a clock window to the scheduled start/end nearest that window.
    // The full final minute is inclusive; midnight is resolved to the real date.
    private static function datedTrafficWindow(int $anchor,int $from,int $until): array {
        $base=strtotime(date('Y-m-d 00:00:00',$anchor));
        $length=(($until-$from+1440)%1440)*60+59;
        $best=null;$distance=PHP_INT_MAX;
        foreach([0,-1,1] as $day){
            $a=$base+$day*86400+$from*60;$b=$a+$length;
            $d=max(0,$a-$anchor,$anchor-$b);
            if($d<$distance){$best=[$a,$b];$distance=$d;}
        }
        return $best;
    }
    // Fixed calendar days with explicit directional limits have one source of
    // truth. Legacy days without limits and floating days keep the overall window.
    private static function hasDirectionalTrafficLimits(array $segments): bool {
        foreach($segments as $seg)foreach(['es','ls','ee','le'] as $key)
            if(self::hm($seg[$key]??null)!==null)return true;
        return false;
    }
    // Calendar day policies use the existing segment JSON. Missing directional
    // limits on legacy days retain their previous overall-traffic-only behavior.
    static function calendarRegistration($shift,$jdate,$dayRow,int $ts,string $kind,?int $entryTs=null,bool $forceFixed=false): array {
        if(!empty($dayRow['composite_parts'])){
            $matched=[];$results=[];
            foreach($dayRow['composite_parts'] as $part){
                $result=self::calendarRegistration($part['shift'],$jdate,$part['day_row'],$ts,$kind,$entryTs,true);
                $results[]=$result;
                if(!empty($result['matched_entry']))$matched[]=$result;
            }
            $candidates=$matched?:$results;
            foreach($candidates as $result)if(!empty($result['ok']))return $result;
            return ['ok'=>false,'matched_entry'=>!empty($matched),'reason'=>'زمان ثبت تردد با هیچ‌یک از نوبت‌های معتبر جایگزینی مطابقت ندارد.'];
        }
        $traffic=self::checkTrafficWindow($dayRow,$ts);
        $cfg=self::parseJson($dayRow['day_config']??null);
        $segments=self::daySegments($shift,$jdate,$dayRow);
        if(!$segments&&$forceFixed)return ['ok'=>false,'reason'=>'در این بخش از شیفت جایگزینی، نوبت فعالی تعریف نشده است.'];
        if(($cfg['type']??'')==='floating'||($shift['type']??'')==='floating'||!$segments)return $traffic;
        $configured=self::hasDirectionalTrafficLimits($segments);
        if(!$configured&&!$forceFixed)return $traffic;
        $base=self::jdateToTs($jdate);
        $windows=[];$matched=[];
        foreach($segments as $seg){
            $work=self::segmentWindow($seg,$base);
            $limitsCfg=$cfg;
            // A manually set earliest entry is authoritative, not extended by
            // the older automatic float-before adjustment.
            if(self::hm($seg['es']??null)!==null)unset($limitsCfg['float_before']);
            $limits=self::segmentTrafficLimits($seg,$limitsCfg);
            if(!$work||!$limits)continue;
            $entry=self::datedTrafficWindow($work[0],$limits['entry_start_min'],$limits['entry_end_min']);
            $exit=self::datedTrafficWindow($work[1],$limits['exit_start_min'],$limits['exit_end_min']);
            $window=['entry'=>$entry,'exit'=>$exit,'limits'=>$limits];
            $windows[]=$window;
            $reference=$kind==='in'?$ts:$entryTs;
            if($reference!==null&&$reference>=$entry[0]&&$reference<=$entry[1])$matched[]=$window;
        }
        $matchedEntry=!empty($matched);
        // A saved fixed calendar day must not intersect its directional
        // windows with obsolete overall bounds, including on night shifts.
        if((!$configured||($shift['type']??'')!=='advanced')&&empty($traffic['ok']))
            return $traffic+['matched_entry'=>$matchedEntry];
        $allowed=$kind==='out'&&$matchedEntry?$matched:$windows;
        $labels=[];
        foreach($allowed as $window){
            $entry=$kind==='in';$range=$entry?$window['entry']:$window['exit'];$limits=$window['limits'];
            $labels[]=($entry?$limits['entry_from']:$limits['exit_from']).' تا '.($entry?$limits['entry_until']:$limits['exit_until']);
            if($ts>=$range[0]&&$ts<=$range[1])return ['ok'=>true,'matched_entry'=>$matchedEntry];
        }
        return ['ok'=>false,'matched_entry'=>$matchedEntry,'reason'=>'ثبت '.($kind==='in'?'ورود':'خروج').' خارج از بازهٔ مجاز شیفت است.'.($labels?' بازه مجاز: '.implode('، ',array_unique($labels)):'')];
    }
    static function checkThreshold($shift,$jdate,$dayRow,$ts,$kind){
        if(!empty($dayRow['composite_parts'])){
            foreach($dayRow['composite_parts'] as $part){
                $result=self::checkThreshold($part['shift'],$jdate,$part['day_row'],$ts,$kind);
                if(!empty($result['ok'])){
                    $result['request_id']=$part['request_id'];
                    $result['absent_user_id']=$part['absent_user_id'];
                    return $result;
                }
            }
            return ['ok'=>false,'reason'=>'زمان ثبت تردد با هیچ‌یک از نوبت‌های معتبر جایگزینی مطابقت ندارد.'];
        }
        $type=$shift['type']??'simple';
        $cfg=self::parseJson($dayRow['day_config']??null);
        $minutes=(int)date('G',$ts)*60+(int)date('i',$ts);
        $traffic=self::checkTrafficWindow($dayRow,$ts);
        $floating=$type==='floating'||($type==='advanced'&&($cfg['type']??'')==='floating');
        if($floating)return $traffic;
        $segments=self::daySegments($shift,$jdate,$dayRow);
        $directional=$type==='advanced'&&self::hasDirectionalTrafficLimits($segments);
        if(!$directional&&empty($traffic['ok']))return $traffic;
        if(!$segments){
            if(!empty($shift['allow_offday']))return ['ok'=>true];
            return ['ok'=>false,'reason'=>'امروز برای شما شیفتی تعریف نشده است.'];
        }
        foreach($segments as $segment){
            $limitsCfg=$cfg;
            if($directional&&self::hm($segment['es']??null)!==null)unset($limitsCfg['float_before']);
            $window=self::segmentTrafficLimits($segment,$limitsCfg);
            if($window===null)continue;
            $entry=$kind==='in';
            $from=$entry?$window['entry_start_min']:$window['exit_start_min'];
            $until=$entry?$window['entry_end_min']:$window['exit_end_min'];
            if(self::minuteInThreshold($minutes,$from,$until))return ['ok'=>true,'seg'=>$segment];
        }
        return ['ok'=>false,'reason'=>"ثبت ".($kind==='in'?'ورود':'خروج')." خارج از بازهٔ مجاز شیفت است."];
    }

}
