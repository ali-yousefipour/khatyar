<?php
$prefs=[];
function expiry_notification_settings($uid){if($uid!==7)throw new RuntimeException('Wrong owner');return ['types'=>$GLOBALS['prefs']];}
class Db {
  static $call;
  static function one($sql,$args){self::$call=[$sql,$args];return ['n'=>2];}
}
$src=file_get_contents(__DIR__.'/../lib/routes.php');$a=strpos($src,'function _notification_visibility_scope(');$b=strpos($src,"route('GET', '/api/my/notifications'",$a);
if($a===false||$b===false)throw new RuntimeException('Visibility helpers missing');
eval(substr($src,$a,$b-$a));
if(_notification_visibility_scope(['id'=>7])!==['user_id=?',[7]])throw new RuntimeException('Default policy changed');
$prefs=['taxi_license'=>false];[$where,$args]=_notification_visibility_scope(['id'=>7]);
if($args!==[7,'taxi_license']||!str_contains($where,'NOT IN (?)')||!str_contains($where,'JSON_VALID(data)'))throw new RuntimeException('Single disabled category or malformed JSON scope failed');
$prefs=array_fill_keys(['taxi_license','operation_license','technical_inspection','third_party_insurance'],false);
[$where,$args]=_notification_visibility_scope(['id'=>7]);
if(count($args)!==6||end($args)!=='generic_expiry'||!str_contains($where,'NOT IN (?,?,?,?,?)'))throw new RuntimeException('All disabled must hide generic expiry');
if(_notification_visible_unread_count(['id'=>7],[$where,$args])!==2||!str_contains(Db::$call[0],'AND is_read=0')||str_contains(Db::$call[0],'LIMIT'))throw new RuntimeException('Unread count restricted to first page');
$feedStart=strpos($src,"route('GET', '/api/my/notifications'");$feedEnd=strpos($src,"route('GET', '/api/my/expiry-notification-settings'",$feedStart);$feed=substr($src,$feedStart,$feedEnd-$feedStart);
if(!str_contains($feed,'WHERE $where ORDER BY created_at DESC LIMIT 100')||!str_contains($feed,'_notification_visible_unread_count($u,$scope)'))throw new RuntimeException('Feed/count filters diverged');
echo "PASS notification visibility: owner scope, defaults, disabled categories, malformed JSON safety, full unread count and filtering before page limit\n";
if(in_array('--emit-scope',$argv??[],true))echo json_encode([$where,$args],JSON_UNESCAPED_UNICODE);
