<?php
// Isolated test: no production database or session is touched.
class AttendanceReplayError extends RuntimeException {}
class Http {
  public static function error($message,$code=400){throw new AttendanceReplayError($message,$code);}
}
class Db {
  public static $ready=true;
  public static $receipts=[];
  public static $queries=[];
  public static $sessions=[];
  public static function all($sql,$params=[]) {
    self::$queries[]=[$sql,$params];
    if(strpos($sql,'FROM staff_attendance WHERE user_id=? AND check_out IS NOT NULL')!==false){
      [$uid,$limit,$threshold]=$params;
      return array_values(array_filter(self::$sessions,fn($r)=>(int)$r['user_id']===(int)$uid
        && !empty($r['check_out']) && $r['check_in']<=$limit && $r['check_out']>=$threshold));
    }
    throw new RuntimeException('Unexpected SQL in receipt candidate test');
  }
  public static function one($sql,$params=[]) {
    self::$queries[]=[$sql,$params];
    if(strpos($sql,'INFORMATION_SCHEMA.TABLES')!==false)return ['n'=>self::$ready?1:0];
    if(strpos($sql,'FROM staff_attendance WHERE id=?')!==false){
      foreach(self::$sessions as $session)if((int)$session['id']===(int)$params[0])return $session;
      return null;
    }
    if(strpos($sql,'SELECT attendance_id FROM attendance_action_receipts')!==false){
      $reply=self::$receipts[$params[0].':checkin:'.$params[1]]??null;
      return $reply?['attendance_id'=>78]:null;
    }
    if(strpos($sql,'FROM attendance_action_receipts')!==false) {
      $key=implode(':',$params);return self::$receipts[$key]??null;
    }
    throw new RuntimeException('Unexpected SQL in receipt test');
  }
  public static function run($sql,$params=[]) {
    self::$queries[]=[$sql,$params];
    if(strpos($sql,'INSERT INTO attendance_action_receipts')!==false){
      $key=implode(':',array_slice($params,0,3));
      if(isset(self::$receipts[$key]))throw new RuntimeException('duplicate receipt');
      self::$receipts[$key]=['response_json'=>$params[4]];
      return true;
    }
    throw new RuntimeException('Unexpected SQL in receipt test');
  }
}
function _app_en_digits($value){return (string)$value;}
function insist($ok,$message){if(!$ok)throw new RuntimeException($message);}
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,'function _attendance_receipts_ready(): bool {');
$end=strpos($source,'// ثبت ورود', $start);
insist($start!==false && $end!==false,'Attendance receipt helper boundaries missing');
eval(substr($source,$start,$end-$start));
$checkoutHelperStart=strpos($source,'function _attendance_checkout_target(');
$checkoutRouteStart=strpos($source,"route('POST', '/api/my/checkout'", $checkoutHelperStart);
insist($checkoutHelperStart!==false && $checkoutRouteStart!==false,
  'Checkout reconciliation helper boundaries missing');
eval(substr($source,$checkoutHelperStart,$checkoutRouteStart-$checkoutHelperStart));
$uuid='q_20261121_replay_1840';
insist(_attendance_request_uuid(['client_uuid'=>$uuid])===$uuid,'UUID normalization failed');
try {_attendance_request_uuid(['client_uuid'=>'bad']);throw new RuntimeException('Invalid UUID accepted');}
catch(AttendanceReplayError $e){insist($e->getCode()===422,'Wrong UUID validation status');}
insist(_attendance_saved_reply(14,'checkin',$uuid)===null,'Unexpected initial receipt');
$answer=['ok'=>true,'id'=>78,'check_in'=>'2026-11-21 09:00:00'];
_attendance_save_reply(14,'checkin',$uuid,78,$answer);
$again=_attendance_saved_reply(14,'checkin',$uuid);
insist($again['id']===78 && $again['duplicate']===true,'Lost ACK replay should return original successful ID');
insist(_attendance_saved_reply(15,'checkin',$uuid)===null,'Receipts must be user scoped');
insist(_attendance_saved_reply(14,'checkout',$uuid)===null,'Receipts must be action scoped');
_attendance_save_reply(14,'checkout',$uuid,78,['ok'=>true,'check_out'=>'2026-11-21 10:00:00']);
insist(_attendance_saved_reply(14,'checkout',$uuid)['check_out']==='2026-11-21 10:00:00','Checkout replay receipt failed');
$checkinStart=strpos($source,"route('POST', '/api/my/checkin'");
$checkoutStart=strpos($source,"route('POST', '/api/my/checkout'");
$nextRoute=strpos($source,"route('POST', '/api/my/shift-handover/start'",$checkoutStart);
$in=substr($source,$checkinStart,$checkoutStart-$checkinStart);
$out=substr($source,$checkoutStart,$nextRoute-$checkoutStart);
insist(strpos($in,'FOR UPDATE')!==false && strpos($in,"_attendance_save_reply((int)".chr(36)."u['id'],'checkin'")!==false,'Checkin receipt must be inserted under lock');
insist(strpos($out,'AND check_out IS NULL')!==false && strpos($out,"_attendance_save_reply((int)".chr(36)."u['id'],'checkout'")!==false,'Checkout must atomically guard the close and store receipt');
insist(strpos($out,'$pdo->commit();')!==false,'Checkout receipt must commit before response');
insist(strpos($out,"'auto_closed'=>true")!==false && strpos($out,"_attendance_save_reply((int)".chr(36)."u['id'],'checkout'")!==false,'Auto-closed checkout must persist an idempotent acknowledgement');
$logoutStart=strpos($source,"route('POST', '/api/auth/logout'");
$logoutEnd=strpos($source,"route('POST', '/api/me/forget-checkin'",$logoutStart);
$logout=substr($source,$logoutStart,$logoutEnd-$logoutStart);
insist(strpos($logout,"['id'], ".chr(36)."eventAt")===false,'Logout SQL must not bind an undefined event time');


// A delayed checkout must never be attributed to another user or a newer session.
$first=['id'=>78,'user_id'=>14,'check_in'=>date('Y-m-d H:i:s',time()-7200),
  'check_out'=>date('Y-m-d H:i:s',time()-3600),'line_id'=>4,'method'=>'gps'];
$second=['id'=>79,'user_id'=>14,'check_in'=>date('Y-m-d H:i:s',time()-1800),
  'check_out'=>null,'line_id'=>4,'method'=>'gps'];
Db::$sessions=[$first,$second];
$linked=_attendance_checkout_target(14,['attendance_id'=>78]);
insist((int)$linked['id']===78 && !empty($linked['check_out']),'Explicit old session must resolve while new session is open');
insist(_attendance_checkout_target(14,['attendance_id'=>79])['check_out']===null,'Current open session must remain distinct');
try{_attendance_checkout_target(15,['attendance_id'=>78]);throw new RuntimeException('Cross-user checkout accepted');}
catch(AttendanceReplayError $e){insist($e->getCode()===403,'Cross-user ID must be denied');}
$previousAt=date('c',time()-4000);
$legacy=_attendance_checkout_target(14,['client_time'=>$previousAt]);
insist((int)$legacy['id']===78,'Legacy unique timestamp must match its own closed session');
$ack=_attendance_closed_checkout_reply(14,'',$linked);
insist($ack['ok'] && $ack['already_closed'] && (int)$ack['attendance_id']===78,'Closed session acknowledgement must be immutable');
insist($second['check_out']===null,'New session must stay open after replay');
Db::$sessions[]=['id'=>80,'user_id'=>14,'check_in'=>$first['check_in'],'check_out'=>$first['check_out'],'line_id'=>4,'method'=>'gps'];
insist(_attendance_checkout_target(14,['client_time'=>$previousAt])===null,'Ambiguous legacy checkout must not be guessed');
insist(_attendance_checkout_target(14,[])===null,'Missing legacy evidence must not be treated as success');
insist(strpos($out,'_attendance_checkout_target')!==false,'Checkout route must resolve the intended attendance session');
insist(strpos($out,'_attendance_closed_checkout_reply')!==false,'Checkout route must acknowledge proven closed sessions');
insist(strpos($out,'\'attendance_id\'=>(int)$open[\'id\']')!==false,'Checkout success must contain session identity');

echo "Attendance replay receipts: isolated tests passed\n";

$noticeEnd=strpos($source,"route('GET', '/api/me/forget-status'",$logoutEnd);
$notice=substr($source,$logoutEnd,$noticeEnd-$logoutEnd);
insist(str_contains($notice,'INSERT INTO activity_logs')&&str_contains($notice,'forget_checkin_monthly_limit'),'Forget notice still logged and limited');
insist(!preg_match('/\b(?:attendances|staff_attendance)\b|\$eventAt/',$notice),'Forget notice cannot close an unrelated attendance');
