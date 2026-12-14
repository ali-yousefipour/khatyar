<?php
$handlers=[];
function route($method,$path,$callback){$GLOBALS['handlers'][$path]=$callback;}
function _ensure_reports_index(){}
function expiry_alerts($u){return Db::$alerts;}
function expiry_notification_settings($uid){return ['types'=>[]];}
class Db {
    static $count=153,$alerts=[['id'=>'expiry:fixture','is_read'=>false]],$queries=[];
    static function all($sql,$args){return [['id'=>1,'title'=>'fixture','body'=>'','data'=>'{}','is_read'=>0,'created_at'=>'2026-12-05 00:00:00']];}
    static function one($sql,$args){
        self::$queries[]=$sql;
        if(str_contains($sql,'FROM notifications')&&str_contains($sql,'COUNT(*)')&&!str_contains($sql,'JSON_EXTRACT'))return ['n'=>self::$count];
        if(str_contains($sql,' unread_messages'))return ['today'=>0,'checklists'=>0,'notices'=>0,'reports'=>0,'unread_messages'=>0];
        if(str_contains($sql,'COUNT(CASE WHEN is_read=0'))return ['total'=>0,'unread'=>0];
        return ['n'=>0,'value'=>json_encode(['at'=>time()])];
    }
}
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$helperStart=strpos($source,'function _notification_visibility_scope(');
$helperEnd=strpos($source,"route('GET', '/api/my/notifications'",$helperStart);
eval(substr($source,$helperStart,$helperEnd-$helperStart));
$a=strpos($source,'function _my_inbox_report_count(');$b=strpos($source,"\nroute(",$a);eval(substr($source,$a,$b-$a));
foreach([['/api/my/notifications','/api/my/expiry-notification-settings'],['/api/my/dashboard','/api/admin/attendance']] as [$path,$next]){
    $a=strpos($source,"route('GET', '$path'");$b=strpos($source,"\nroute(",$a+1);eval(substr($source,$a,$b-$a));
}
foreach([153,0,1] as $count){
    Db::$count=$count;
    $feed=$handlers['/api/my/notifications']([],[],['id'=>7]);$dashboard=$handlers['/api/my/dashboard']([],[],['id'=>7]);
    if($feed['unread']!==$count+1||$dashboard['unread']!==$feed['unread'])throw new RuntimeException('Dashboard/list counter mismatch');
}
if(array_filter(Db::$queries,fn($sql)=>str_contains($sql,'dismissed_alerts_')))throw new RuntimeException('Obsolete blanket dismissal must not hide a new alert');
echo "PASS real notification/dashboard callbacks: full unread count beyond page limit, zero and per-alert dismissal parity\n";
