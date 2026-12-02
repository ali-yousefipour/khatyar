<?php
/** Administrative recovery of documented attendance; never impersonates GPS telemetry. */
final class KhAttendanceCorrectionError extends RuntimeException {}
final class KhAttendanceCorrection {
  private static function fail(string $m,int $c=422): void {throw new KhAttendanceCorrectionError($m,$c);}
  public static function admin(array $u): void {
    if(empty($u['is_admin'])||(int)($u['level']??0)!==1)self::fail('اصلاح تردد فقط برای مدیر کل مجاز است',403);
  }
  public static function date(string $s): DateTimeImmutable {
    $d=DateTimeImmutable::createFromFormat('!Y-m-d',$s,new DateTimeZone('Asia/Tehran'));
    if(!$d||$d->format('Y-m-d')!==$s)self::fail('تاریخ نامعتبر است');
    return $d;
  }
  public static function dates(string $from,string $to): array {
    $a=self::date($from);$z=self::date($to);
    if($a>$z||$z>new DateTimeImmutable('today',new DateTimeZone('Asia/Tehran'))||$a->diff($z)->days>=62)self::fail('بازه باید حداکثر ۶۲ روز و تا امروز باشد');
    $rows=[];for($d=$a;$d<=$z;$d=$d->modify('+1 day'))$rows[]=$d->format('Y-m-d');
    return $rows;
  }
  public static function clock(string $v): string {
    if(!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d$/D',$v))self::fail('ساعت نامعتبر است');
    return $v;
  }
  public static function pair(string $date,string $in,string $out,bool $next): array {
    $d=self::date($date);self::clock($in);self::clock($out);
    $ci=$date.' '.$in.':00';$co=($next?$d->modify('+1 day')->format('Y-m-d'):$date).' '.$out.':00';
    if($co<=$ci||($next&&$out>=$in))self::fail('مدت تردد باید بیش از صفر و کمتر از ۲۴ ساعت باشد');
    return [$ci,$co];
  }
  public static function suggestion(string $date,string $in,string $out,int $v,bool $outward=false,bool $random=true): array {
    if($v<0||$v>120)self::fail('دامنه تغییر صفر تا ۱۲۰ دقیقه است');
    $next=$out<$in;[$ci,$co]=self::pair($date,$in,$out,$next);
    $tz=new DateTimeZone('Asia/Tehran');$a=new DateTimeImmutable($ci,$tz);$b=new DateTimeImmutable($co,$tz);
    $deltaIn=$outward?-($random?random_int(0,$v):$v):($random?random_int(-$v,$v):0);
    $deltaOut=$outward?($random?random_int(0,$v):$v):($random?random_int(-$v,$v):0);
    $i=$a->modify(sprintf('%+d minutes',$deltaIn));$o=$b->modify(sprintf('%+d minutes',$deltaOut));
    if($i->format('Y-m-d')!==$a->format('Y-m-d'))$i=$a;
    if($o->format('Y-m-d')!==$b->format('Y-m-d'))$o=$b;
    if($o<=$i||($next&&$o->format('H:i') >= $i->format('H:i'))){$i=$a;$o=$b;}
    return ['in_time'=>$i->format('H:i'),'out_time'=>$o->format('H:i'),'out_next_day'=>$next];
  }
  private static function jdate(string $d): string {
    [$y,$m,$day]=array_map('intval',explode('-',substr($d,0,10)));
    return sprintf('%04d-%02d-%02d',...gregorian_to_jalali($y,$m,$day));
  }
  private static function month(string $d): array {return array_map('intval',array_slice(explode('-',self::jdate($d)),0,2));}
  private static function months(array $dates,bool $includeNext=true): array {
    $m=[];foreach($dates as $d)foreach($includeNext?[$d,self::date($d)->modify('+1 day')->format('Y-m-d')]:[$d] as $day){[$y,$n]=self::month($day);$m[$y.'-'.$n]=[$y,$n];}
    ksort($m,SORT_STRING);return $m;
  }
  private static function existing(int $uid,string $from,string $to,bool $lock=false): array {
    $end=self::date($to)->modify('+2 days')->format('Y-m-d').' 00:00:00';$start=$from.' 00:00:00';
    return Db::all('SELECT * FROM staff_attendance WHERE user_id=? AND check_in<? AND (check_out IS NULL OR check_out>? OR check_in>=?) ORDER BY check_in,id'.($lock?' FOR UPDATE':''),[$uid,$end,$start,$start]);
  }
  public static function conflict(array $rows,string $ci,string $co): bool {
    foreach($rows as $r){$in=(string)$r['check_in'];$out=$r['check_out'];if(substr($in,0,10)===substr($ci,0,10)||($in<$co&&($out===null||$out===''||$out>$ci)))return true;}
    return false;
  }
  private static function dayRows(array $rows,string $date): array {
    return array_values(array_filter($rows,static fn($r)=>substr((string)$r['check_in'],0,10)===$date));
  }
  private static function fingerprint(array $rows): string {
    return hash('sha256',json_encode($rows,JSON_THROW_ON_ERROR));
  }
  private static function replaceable(array $rows): bool {
    foreach($rows as $r){
      // Device evidence, open sessions and linked requests/receipts are never removed by a bulk correction.
      if($r['method']!=='manual'||!$r['check_out']||$r['in_lat']!==null||$r['in_lng']!==null||$r['out_lat']!==null||$r['out_lng']!==null)return false;
      if(substr($r['check_out'],0,10)>self::date(substr($r['check_in'],0,10))->modify('+1 day')->format('Y-m-d'))return false;
      try{
        if(Db::one('SELECT attendance_id FROM manual_attendance_provisional WHERE attendance_id=? LIMIT 1',[(int)$r['id']])||Db::one('SELECT attendance_id FROM attendance_action_receipts WHERE attendance_id=? LIMIT 1',[(int)$r['id']]))return false;
      }catch(PDOException $e){
        if((string)$e->getCode()==='42S02')return false; // Missing provenance schema: fail closed.
        throw $e;
      }
    }
    return true;
  }
  public static function lineIds($raw): array {
    if(!is_array($raw)||!count($raw)||count($raw)>100)self::fail('یک تا ۱۰۰ خط انتخاب کنید');
    $ids=[];
    foreach($raw as $id){
      if(!is_int($id)&&!is_string($id))self::fail('شناسه خط نامعتبر است');
      $n=filter_var($id,FILTER_VALIDATE_INT,['options'=>['min_range'=>1]]);
      if($n===false)self::fail('شناسه خط نامعتبر است');
      $ids[$n]=$n;
    }
    return array_values($ids);
  }
  public static function suggestedLine(array $ids): int {
    $ids=self::lineIds($ids);
    return $ids[random_int(0,count($ids)-1)];
  }
  private static function stations(array $ids,array $lines,bool $lock=false): array {
    $marks=implode(',',array_fill(0,count($ids),'?'));
    $rows=Db::all('SELECT id,line_id,name,type,center_lat,center_lng,radius_m,polygon FROM geofences WHERE id IN ('.$marks.') ORDER BY id'.($lock?' FOR UPDATE':''),$ids);
    if(count($rows)!==count($ids))self::fail('یک یا چند ایستگاه یافت نشد',404);
    $result=[];
    foreach($rows as $r){
      if(!in_array((int)$r['line_id'],$lines,true)||trim((string)$r['name'])==='')self::fail('ایستگاه باید متعلق به خط انتخابی باشد');
      $r['id']=(int)$r['id'];$r['line_id']=(int)$r['line_id'];
      $result[$r['id']]=$r;
    }
    return $result;
  }
  private static function identity(int $uid,array $lines,bool $lock=false): void {
    if($uid<=0||!Db::one('SELECT id FROM users WHERE id=?',[$uid]))self::fail('کاربر یافت نشد',404);
    $marks=implode(',',array_fill(0,count($lines),'?'));
    if(count(Db::all('SELECT id FROM `lines` WHERE id IN ('.$marks.')'.($lock?' FOR UPDATE':''),$lines))!==count($lines))self::fail('یک یا چند خط انتخابی یافت نشد',404);
  }
  private static function secret(): string {
    $s=(string)($GLOBALS['CONFIG']['jwt_secret']??'');if(strlen($s)<16)self::fail('پیکربندی پیش‌نمایش در دسترس نیست',503);return $s;
  }
  private static function sign(array $d): string {
    $p=rtrim(strtr(base64_encode(json_encode($d,JSON_THROW_ON_ERROR)),'+/','-_'),'=');
    return $p.'.'.hash_hmac('sha256','attendance-correction-v1:'.$p,self::secret());
  }
  private static function readToken(string $token,int $actor): array {
    $p=explode('.',$token);
    if(strlen($token)>8192||count($p)!==2||!hash_equals(hash_hmac('sha256','attendance-correction-v1:'.$p[0],self::secret()),$p[1]))self::fail('پیش‌نمایش نامعتبر است؛ دوباره پیش‌نمایش بگیرید',409);
    $d=json_decode((string)base64_decode(strtr($p[0],'-_','+/'),true),true);
    if(!is_array($d)||($d['actor']??0)!==$actor||($d['exp']??0)<time()||!in_array(($d['method']??''),['manual','station'],true))self::fail('پیش‌نمایش معتبر نیست یا منقضی شده است',409);
    return $d;
  }
  private static function future(string $co): bool {return $co>(new DateTimeImmutable('now',new DateTimeZone('Asia/Tehran')))->format('Y-m-d H:i:s');}
  public static function preview(array $b,array $u): array {
    self::admin($u);$uid=(int)($b['user_id']??0);$lines=self::lineIds($b['line_ids']??[$b['line_id']??0]);$from=(string)($b['from']??'');$to=(string)($b['to']??'');
    $dates=self::dates($from,$to);self::identity($uid,$lines);$method=(string)($b['method']??'manual');
    if(!in_array($method,['manual','gps','station','station_test'],true))self::fail('نوع تردد نامعتبر است');
    $existing=self::existing($uid,$from,$to);
    if($method==='gps'){
      $rows=[];foreach($existing as $r){
        $d=substr((string)$r['check_in'],0,10);
        if($d<$from||$d>$to||!in_array((int)$r['line_id'],$lines,true)||$r['method']!=='gps'||!$r['check_out'])continue;
        if($r['in_lat']===null||$r['in_lng']===null||$r['out_lat']===null||$r['out_lng']===null)continue;
        $rows[]=['id'=>(int)$r['id'],'line_id'=>(int)$r['line_id'],'date'=>$d,'jdate'=>self::jdate($d),'in_time'=>substr($r['check_in'],11,5),'out_time'=>substr($r['check_out'],11,5),'out_next_day'=>substr($r['check_out'],0,10)!==$d];
      }return ['method'=>'gps','rows'=>$rows];
    }
    $stations=in_array($method,['station','station_test'],true)?self::stations(self::lineIds($b['station_ids']??[]),$lines):[];
    $policy=(string)($b['existing_policy']??'keep');
    if(!in_array($policy,['keep','replace'],true))self::fail('روش برخورد با تردد قبلی نامعتبر است');
    $outward=$b['outward']??false;$random=$b['random']??true;
    if(!is_bool($outward)||!is_bool($random))self::fail('نوع تغییر زمان نامعتبر است');
    $in=self::clock((string)($b['in_time']??''));$out=self::clock((string)($b['out_time']??''));
    $v=filter_var($b['variance']??0,FILTER_VALIDATE_INT,['options'=>['min_range'=>0,'max_range'=>120]]);
    if($v===false||$in===$out)self::fail('ساعت یا دامنه تغییر نامعتبر است');
    if($method==='station'&&$v!==0)self::fail('اصلاح ایستگاهی فقط بر مبنای زمان مستند انجام می‌شود؛ تغییر تصادفی مجاز نیست');
    if($method==='station_test')return self::testPreview($b,$u,$uid,$lines,$dates,$stations,$existing,$in,$out,$v,$outward,$random,$policy);
    $frozen=[];foreach(self::months($dates) as $k=>[$y,$m])$frozen[$k]=(bool)_final_work_month($y,$m);
    $rows=[];
    foreach($dates as $d){
      $s=self::suggestion($d,$in,$out,$v,$outward,$random);[$ci,$co]=self::pair($d,$s['in_time'],$s['out_time'],$s['out_next_day']);
      [$y,$m]=self::month($d);[$ey,$em]=self::month(substr($co,0,10));
      $old=self::dayRows($existing,$d);$canReplace=$policy==='replace'&&$old&&self::replaceable($old);
      $oldFrozen=false;foreach($old as $r){if($r['check_out']){[$oy,$om]=self::month(substr($r['check_out'],0,10));if($frozen[$oy.'-'.$om]??true)$oldFrozen=true;}}
      $other=$canReplace?array_values(array_filter($existing,static fn($r)=>substr($r['check_in'],0,10)!==$d)):$existing;
      $reason=($frozen[$y.'-'.$m]||$frozen[$ey.'-'.$em]||($canReplace&&$oldFrozen))?'ماه نهایی‌شده':(self::future($co)?'زمان خروج در آینده':($old&&$policy==='replace'&&!$canReplace?'تردد حفاظت‌شده؛ اصلاح موردی لازم است':(self::conflict($other,$ci,$co)?'تردد موجود یا همپوشان':'')));
      $rows[]=array_merge(['date'=>$d,'station_id'=>count($stations)===1?(int)array_key_first($stations):null,'line_id'=>$method==='station'?(count($stations)===1?(int)reset($stations)['line_id']:null):self::suggestedLine($lines),'jdate'=>self::jdate($d),'available'=>$reason==='','reason'=>$reason,'existing_count'=>count($old),'previous'=>array_map(static fn($r)=>['id'=>(int)$r['id'],'line_id'=>(int)$r['line_id'],'method'=>$r['method'],'check_in'=>$r['check_in'],'check_out'=>$r['check_out']],$old),'replacing'=>$canReplace&&$reason===''], $s);
    }
    return ['method'=>$method,'stations'=>array_values($stations),'rows'=>$rows,'existing_count'=>array_sum(array_column($rows,'existing_count')),'existing_policy'=>$policy,'token'=>self::sign(['actor'=>(int)$u['id'],'uid'=>$uid,'lines'=>$lines,'from'=>$from,'to'=>$to,'method'=>$method,'station_ids'=>array_keys($stations),'station_snapshot'=>self::fingerprint($stations),'variance'=>$v,'outward'=>$outward,'random'=>$random,'existing_policy'=>$policy,'snapshot'=>self::fingerprint($existing),'batch'=>bin2hex(random_bytes(16)),'exp'=>time()+1800])];
  }
  // Test tokens have a separate purpose and are never accepted by production apply().
  private static function testPreview(array $b,array $u,int $uid,array $lines,array $dates,array $stations,array $existing,string $in,string $out,int $v,bool $outward,bool $random,string $policy): array {
    $rows=[];$from=$dates[0];$to=$dates[count($dates)-1];$ids=array_keys($stations);
    foreach($dates as $date){
      $station=$stations[self::suggestedLine($ids)];
      $s=self::suggestion($date,$in,$out,$v,$outward,$random);
      [$ci,$co]=self::pair($date,$s['in_time'],$s['out_time'],$s['out_next_day']);
      $old=self::dayRows($existing,$date);
      $other=$policy==='replace'?array_values(array_filter($existing,static fn($r)=>substr($r['check_in'],0,10)!==$date)):$existing;
      $reason=self::future($co)?'زمان خروج در آینده':(self::conflict($other,$ci,$co)?'تردد موجود یا همپوشان':'');
      $rows[]=array_merge(['date'=>$date,'jdate'=>self::jdate($date),'line_id'=>$station['line_id'],'station_id'=>$station['id'],'available'=>$reason==='','reason'=>$reason,'existing_count'=>count($old),'replacing'=>$policy==='replace'&&count($old)>0&&$reason==='','previous'=>array_map(static fn($r)=>['id'=>(int)$r['id'],'line_id'=>(int)$r['line_id'],'method'=>$r['method'],'check_in'=>$r['check_in'],'check_out'=>$r['check_out']],$old)],$s);
    }
    return ['method'=>'station_test','stations'=>array_values($stations),'rows'=>$rows,'existing_count'=>array_sum(array_column($rows,'existing_count')),'existing_policy'=>$policy,
      'token'=>self::sign(['actor'=>(int)$u['id'],'uid'=>$uid,'lines'=>$lines,'from'=>$from,'to'=>$to,'method'=>'station_test','station_ids'=>$ids,'station_snapshot'=>self::fingerprint($stations),'snapshot'=>self::fingerprint($existing),'variance'=>$v,'outward'=>$outward,'random'=>$random,'existing_policy'=>$policy,'batch'=>bin2hex(random_bytes(16)),'exp'=>time()+1800])];
  }
  private static function readTestToken(string $token,int $actor): array {
    $p=explode('.',$token);
    if(strlen($token)>8192||count($p)!==2||!hash_equals(hash_hmac('sha256','attendance-correction-v1:'.$p[0],self::secret()),$p[1]))self::fail('پیش‌نمایش آزمایش نامعتبر است',409);
    $d=json_decode((string)base64_decode(strtr($p[0],'-_','+/'),true),true);
    if(!is_array($d)||($d['actor']??0)!==$actor||($d['exp']??0)<time()||($d['method']??'')!=='station_test')self::fail('پیش‌نمایش آزمایش منقضی یا نامعتبر است',409);
    return $d;
  }
  public static function testWork(array $b,array $u): array {
    self::admin($u);$p=self::readTestToken((string)($b['token']??''),(int)$u['id']);
    $uid=(int)$p['uid'];$lines=self::lineIds($p['lines']);$stationIds=self::lineIds($p['station_ids']);$dates=self::dates($p['from'],$p['to']);
    $reason=trim((string)($b['reason']??''));$input=$b['rows']??null;
    if(mb_strlen($reason)<5||mb_strlen($reason)>1000||!is_array($input)||!count($input)||count($input)>count($dates))self::fail('علت آزمایش و حداقل یک روز لازم است');
    if(($b['confirm_test']??false)!==true)self::fail('تأیید اجرای آزمایش لازم است');
    $rows=[];foreach($input as $r){
      if(!is_array($r)||($r['verified']??false)!==true)self::fail('تأیید سناریوی آزمایشی لازم است');
      $date=(string)($r['date']??'');
      if(!in_array($date,$dates,true)||isset($rows[$date])||!is_bool($r['out_next_day']??null))self::fail('تاریخ آزمایش نامعتبر است');
      [$ci,$co]=self::pair($date,(string)($r['in_time']??''),(string)($r['out_time']??''),$r['out_next_day']);
      if(self::future($co))self::fail('زمان آینده مجاز نیست');
      $sid=self::lineIds([$r['station_id']??0])[0];$line=self::lineIds([$r['line_id']??0])[0];
      if(!in_array($sid,$stationIds,true)||!in_array($line,$lines,true))self::fail('خط یا ایستگاه آزمایش نامعتبر است');
      $rows[$date]=['date'=>$date,'jdate'=>self::jdate($date),'line_id'=>$line,'station_id'=>$sid,'check_in'=>$ci,'check_out'=>$co];
    }
    ksort($rows);$signature=self::fingerprint([$rows,$reason]);$pdo=Db::pdo();$name='khatyar-attendance-correction-'.$uid;
    if((int)(Db::one('SELECT GET_LOCK(?,0) AS locked',[$name])['locked']??0)!==1)self::fail('آزمایش یا اصلاح این کاربر در حال اجرا است',409);
    try{
      try{Db::one('SELECT id FROM attendance_change_audit LIMIT 1');}catch(PDOException $e){_attendance_change_audit_schema();}
      $pdo->beginTransaction();self::identity($uid,$lines,true);
      $prior=Db::all("SELECT after_json FROM attendance_change_audit WHERE user_id=? AND jdate BETWEEN ? AND ? AND action='attendance_work_test' AND JSON_UNQUOTE(JSON_EXTRACT(after_json,'$.batch_id'))=? ORDER BY jdate",[$uid,self::jdate($p['from']),self::jdate($p['to']),$p['batch']]);
      if($prior){
        $result=[];foreach($prior as $a){$r=json_decode($a['after_json'],true);if(($r['test_signature']??'')!==$signature)self::fail('آزمایش قبلاً با اطلاعات دیگری اجرا شده است',409);$result[]=$r;}
        if(count($result)!==count($rows))self::fail('آزمایش قبلاً اجرا شده است',409);
        $pdo->commit();return ['ok'=>true,'test_only'=>true,'count'=>count($result),'results'=>$result,'replayed'=>true];
      }
      $stations=self::stations($stationIds,$lines,true);$existing=self::existing($uid,$p['from'],$p['to'],true);
      if(!hash_equals($p['station_snapshot'],self::fingerprint($stations))||!hash_equals($p['snapshot'],self::fingerprint($existing)))self::fail('سوابق یا ایستگاه تغییر کرده؛ پیش‌نمایش جدید بگیرید',409);
      $result=[];$scenario=$existing;
      foreach($rows as $r){
        $station=$stations[$r['station_id']]??null;
        if(!$station||(int)$station['line_id']!==$r['line_id'])self::fail('خط و ایستگاه آزمایش مطابقت ندارند');
        $old=self::dayRows($existing,$r['date']);
        if($p['existing_policy']==='replace')$scenario=array_values(array_filter($scenario,static fn($x)=>substr($x['check_in'],0,10)!==$r['date']));
        if(self::conflict($scenario,$r['check_in'],$r['check_out']))self::fail('همپوشانی در سناریوی آزمایش '.$r['jdate'],409);
        $scenario[]=$r;
        $shift=_active_user_shift_assignment($uid,$r['jdate']);
        $dr=($shift&&($shift['type']??'')==='advanced')?_shift_day_row($shift['shift_id']??$shift['id'],$r['jdate']):null;
        $holiday=ShiftCalc::effectiveHoliday($r['jdate']);
        $sessions=static fn($list)=>array_map(static fn($x)=>['in'=>strtotime($x['check_in']),'out'=>$x['check_out']?strtotime($x['check_out']):null],$list);
        $baseline=$shift?ShiftCalc::dayWork($shift,$r['jdate'],$dr,$sessions($old),$holiday):null;
        $computed=$shift?ShiftCalc::dayWork($shift,$r['jdate'],$dr,$sessions(self::dayRows($scenario,$r['date'])),$holiday):null;
        $record=array_merge($r,['test_only'=>true,'source'=>'admin_work_test','location_source'=>'configured_station_not_device','station_reference'=>$station,'reason'=>$reason,'batch_id'=>$p['batch'],'test_signature'=>$signature,'shift_title'=>$shift['title']??null,'baseline'=>$baseline,'computed'=>$computed,'variance'=>$p['variance'],'random'=>$p['random'],'outward'=>$p['outward'],'existing_policy'=>$p['existing_policy']]);
        // Only the audit log is written; no staff_attendance, telemetry or payroll mutation.
        Db::run("INSERT INTO attendance_change_audit(user_id,jdate,punch_id,action,actor_id,before_json,after_json) VALUES(?,?,NULL,'attendance_work_test',?,NULL,?)",[$uid,$r['jdate'],(int)$u['id'],json_encode($record,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
        $result[]=$record;
      }
      $pdo->commit();return ['ok'=>true,'test_only'=>true,'count'=>count($result),'results'=>$result];
    }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
    finally{try{Db::one('SELECT RELEASE_LOCK(?) AS released',[$name]);}catch(Throwable $ignored){}}
  }
  public static function apply(array $b,array $u): array {
    self::admin($u);$p=self::readToken((string)($b['token']??''),(int)$u['id']);$uid=(int)$p['uid'];$lines=self::lineIds($p['lines']??[$p['line']??0]);
    $dates=self::dates($p['from'],$p['to']);self::identity($uid,$lines);
    $policy=$p['existing_policy']??'keep';$stationMode=$p['method']==='station';
    $stationIds=$stationMode?self::lineIds($p['station_ids']??[]):[];
    if($policy==='replace'&&($b['confirm_replace']??false)!==true)self::fail('تأیید صریح جایگزینی ترددهای قبلی لازم است');
    $reason=trim((string)($b['reason']??''));
    if(mb_strlen($reason)<5||mb_strlen($reason)>1000)self::fail('علت اصلاح و مرجع مستند بین ۵ تا ۱۰۰۰ نویسه لازم است');
    $input=$b['rows']??null;
    if(!is_array($input)||!count($input)||count($input)>count($dates))self::fail('حداقل یک روز را انتخاب کنید');
    $allowed=array_fill_keys($dates,true);$rows=[];
    foreach($input as $r){
      if(!is_array($r)||($r['verified']??false)!==true)self::fail('تطبیق هر ردیف انتخابی با مستند واقعی لازم است');
      $d=(string)($r['date']??'');
      if(!isset($allowed[$d])||isset($rows[$d])||!is_bool($r['out_next_day']??null))self::fail('تاریخ تکراری یا خارج از بازه است');
      [$ci,$co]=self::pair($d,(string)($r['in_time']??''),(string)($r['out_time']??''),$r['out_next_day']);
      if(self::future($co))self::fail('ثبت زمان آینده مجاز نیست');
      // A single, explicitly reviewed line belongs to the entire attendance pair.
      // Old single-line previews/clients remain compatible; multi-line rows must specify it.
      $line=self::lineIds([$r['line_id']??(count($lines)===1?$lines[0]:0)])[0];
      if(!in_array($line,$lines,true))self::fail('خط روز انتخابی خارج از فهرست پیش‌نمایش است');
      $stationId=$stationMode?self::lineIds([$r['station_id']??0])[0]:null;
      if($stationMode&&!in_array($stationId,$stationIds,true))self::fail('ایستگاه خارج از فهرست تأییدشده است');
      $rows[$d]=['date'=>$d,'line_id'=>$line,'station_id'=>$stationId,'jdate'=>self::jdate($d),'check_in'=>$ci,'check_out'=>$co];
    }
    ksort($rows);$days=array_keys($rows);foreach($rows as $r)$days[]=substr($r['check_out'],0,10);
    $months=self::months(array_unique($days),$policy==='replace');$locks=[];$pdo=Db::pdo();
    try{
      foreach($months as [$y,$m]){
        $name='khatyar-work-final-'.$y.'-'.$m;
        if((int)(Db::one('SELECT GET_LOCK(?,0) AS locked',[$name])['locked']??0)!==1)self::fail('ماه در حال نهایی‌سازی است',409);
        $locks[]=$name;
      }
      $name='khatyar-attendance-correction-'.$uid;
      if((int)(Db::one('SELECT GET_LOCK(?,0) AS locked',[$name])['locked']??0)!==1)self::fail('اصلاح این کاربر در حال اجرا است',409);
      $locks[]=$name;
      try{Db::one('SELECT id FROM attendance_change_audit LIMIT 1');}catch(PDOException $e){_attendance_change_audit_schema();}
      foreach($months as [$y,$m])if(_final_work_month($y,$m))self::fail('اصلاح ماه نهایی‌شده مجاز نیست',409);
      $pdo->beginTransaction();
      if(!Db::one('SELECT id FROM users WHERE id=? FOR UPDATE',[$uid]))self::fail('کاربر یافت نشد',404);
      self::identity($uid,$lines,true);
      $prior=Db::all("SELECT punch_id,after_json FROM attendance_change_audit WHERE user_id=? AND jdate BETWEEN ? AND ? AND action='punch_bulk_add' AND JSON_UNQUOTE(JSON_EXTRACT(after_json,'$.batch_id'))=?",[$uid,self::jdate($p['from']),self::jdate($p['to']),$p['batch']]);
      if($prior){
        $seen=[];$ids=[];foreach($prior as $a){
          $v=json_decode($a['after_json'],true);$d=substr((string)($v['check_in']??''),0,10);$r=$rows[$d]??null;
          if(!$r||isset($seen[$d])||$v['check_in']!==$r['check_in']||$v['check_out']!==$r['check_out']||(int)$v['line_id']!==$r['line_id']||($v['station_reference']['id']??null)!==$r['station_id']||$v['reason']!==$reason)self::fail('پیش‌نمایش قبلاً با اطلاعات دیگری ثبت شده است',409);
          $seen[$d]=true;$ids[]=(int)$a['punch_id'];
        }
        if(count($seen)!==count($rows))self::fail('پیش‌نمایش قبلاً ثبت شده است',409);
        $replaced=$policy==='replace'?(int)(Db::one("SELECT COUNT(*) n FROM attendance_change_audit WHERE user_id=? AND jdate BETWEEN ? AND ? AND action='punch_bulk_replace' AND JSON_UNQUOTE(JSON_EXTRACT(after_json,'$.batch_id'))=?",[$uid,self::jdate($p['from']),self::jdate($p['to']),$p['batch']])['n']??0):0;
        $pdo->commit();return ['ok'=>true,'count'=>count($ids),'ids'=>$ids,'replayed'=>true,'replaced'=>$replaced];
      }
      $stations=$stationMode?self::stations($stationIds,$lines,true):[];
      if($stationMode&&!hash_equals((string)$p['station_snapshot'],self::fingerprint($stations)))self::fail('تعریف ایستگاه تغییر کرده است؛ پیش‌نمایش جدید بگیرید',409);
      $existing=self::existing($uid,$p['from'],$p['to'],true);$ids=[];$replaced=0;
      if($policy==='replace'&&!hash_equals((string)($p['snapshot']??''),self::fingerprint($existing)))self::fail('ترددهای قبلی پس از پیش‌نمایش تغییر کرده‌اند؛ پیش‌نمایش جدید بگیرید',409);
      foreach($rows as $r){
        $station=$stationMode?($stations[$r['station_id']]??null):null;
        if($stationMode&&(!$station||(int)$station['line_id']!==$r['line_id']))self::fail('خط و ایستگاه روز مطابقت ندارند');
        $old=self::dayRows($existing,$r['date']);
        if($policy==='replace'&&$old){
          if(!self::replaceable($old))self::fail('تردد حفاظت‌شده در '.$r['jdate'].'؛ هیچ ردیفی تغییر نکرد',409);
          foreach($old as $before){
            $id=(int)$before['id'];
            Db::run("INSERT INTO attendance_change_audit(user_id,jdate,punch_id,action,actor_id,before_json,after_json) VALUES(?,?,?,'punch_bulk_replace',?,?,?)",[$uid,$r['jdate'],$id,(int)$u['id'],json_encode($before,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),json_encode(array_merge($r,['reason'=>$reason,'batch_id'=>$p['batch'],'source'=>'admin_bulk_correction','replacement'=>$r]),JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
            if(Db::exec('DELETE FROM staff_attendance WHERE id=? AND user_id=?',[$id,$uid])!==1)self::fail('تردد قبلی تغییر کرده است',409);
            $replaced++;
          }
          $existing=array_values(array_filter($existing,static fn($x)=>substr($x['check_in'],0,10)!==$r['date']));
        }
        if(self::conflict($existing,$r['check_in'],$r['check_out']))self::fail('تردد موجود یا همپوشان در '.$r['jdate'].'؛ هیچ ردیفی ثبت نشد',409);
        // The station is an admin-attested reference, not device telemetry.
        // Never populate GPS fields or device timestamps from a geofence.
        if($station){
          $stationLabel=mb_substr('اصلاح مدیر: '.$station['name'],0,120);
          $id=(int)Db::insert("INSERT INTO staff_attendance(user_id,line_id,method,check_in,check_out,in_station,out_station) VALUES(?,?,'manual',?,?,?,?)",[$uid,$r['line_id'],$r['check_in'],$r['check_out'],$stationLabel,$stationLabel]);
        }else $id=(int)Db::insert("INSERT INTO staff_attendance(user_id,line_id,method,check_in,check_out) VALUES(?,?,'manual',?,?)",[$uid,$r['line_id'],$r['check_in'],$r['check_out']]);
        $audit=['id'=>$id,'user_id'=>$uid,'line_id'=>$r['line_id'],'method'=>'manual','check_in'=>$r['check_in'],'check_out'=>$r['check_out'],'source'=>'admin_bulk_correction','verification'=>'administrator_attested','reason'=>$reason,'batch_id'=>$p['batch'],'preview_variance_minutes'=>$p['variance'],'existing_policy'=>$policy,'preview_outward'=>$p['outward']??false,'preview_random'=>$p['random']??true];
        if($station){$audit['source']='admin_station_correction';$audit['station_reference']=$station;$audit['location_source']='configured_station_not_device';}
        Db::run("INSERT INTO attendance_change_audit(user_id,jdate,punch_id,action,actor_id,before_json,after_json) VALUES(?,?,?,'punch_bulk_add',?,NULL,?)",[$uid,$r['jdate'],$id,(int)$u['id'],json_encode($audit,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
        $existing[]=['check_in'=>$r['check_in'],'check_out'=>$r['check_out']];$ids[]=$id;
      }
      $pdo->commit();return ['ok'=>true,'count'=>count($ids),'ids'=>$ids,'replaced'=>$replaced];
    }catch(Throwable $e){if($pdo->inTransaction())$pdo->rollBack();throw $e;}
    finally{foreach(array_reverse($locks) as $name){try{Db::one('SELECT RELEASE_LOCK(?) AS released',[$name]);}catch(Throwable $ignored){}}}
  }
}
if(function_exists('route')){
  foreach(['preview','apply','testWork'] as $action){
    route('POST','/api/admin/attendance-correction/'.$action,static function($p,$b,$u)use($action){
      try{return KhAttendanceCorrection::$action(is_array($b)?$b:[],$u);}
      catch(KhAttendanceCorrectionError $e){Http::error($e->getMessage(),$e->getCode());}
    },false,3);
  }
}
