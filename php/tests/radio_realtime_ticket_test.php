<?php
class RadioTicketResponse extends RuntimeException { public array $data; function __construct(array $data,int $status){parent::__construct('response',$status);$this->data=$data;} }
function rj($value,$status=200){throw new RadioTicketResponse($value,$status);}
function re($message,$status=400){rj(['ok'=>false,'error'=>$message],$status);}
function kh_radio_shift_require($user){if(!empty($GLOBALS['deny_shift']))re('shift denied',403);}
function radio_listen_all_column(){return true;}
function canListenAll($user){return (int)($user['level']??0)>=1&&(int)($user['level']??0)<=4;}
function requireListenAll($user){if(!canListenAll($user))re('forbidden',403);}
function ec($channel,$user){if(!in_array((int)$channel,$GLOBALS['allowed_channels'],true))re('forbidden',403);return ['id'=>(int)$channel];}
function kh_radio_realtime_ticket(array $grant): ?string {$GLOBALS['issued_grant']=$grant;return 'ticket-for-test';}
class Db {
  static array $settings=['enabled'=>1,'channel_id'=>2,'listen_all'=>0]; static int $reads=0;
  static function one($sql,$params=[]){self::$reads++;if(str_contains($sql,'radio_user_settings'))return self::$settings;throw new RuntimeException('unexpected query');}
  static function all($sql,$params=[]){self::$reads++;if(str_contains($sql,'FROM radio_channels'))return [['id'=>2],['id'=>3]];throw new RuntimeException('unexpected query');}
}
function check_ticket(bool $ok,string $message){if(!$ok)throw new RuntimeException($message);}
$source=file_get_contents(__DIR__.'/../app/radio-api-v2.php');
$start=strpos($source,"if(\$op==='realtime-ticket'&&\$method==='GET')");
if($start===false)throw new RuntimeException('ticket route missing');
$route='';$depth=0;$opened=false;
foreach(token_get_all('<?php '.substr($source,$start)) as $token){if(is_array($token)){if($token[0]!==T_OPEN_TAG)$route.=$token[1];continue;}$route.=$token;if($token==='{'){$depth++;$opened=true;}if($token==='}'&&--$depth===0&&$opened)break;}
function run_ticket(array $query,array $user){global $route;$op='realtime-ticket';$method='GET';$_GET=$query;$u=$user;try{if(in_array($op,['presence','take','send','poll','poll-all','archive','responsible-recent','latest-three','realtime-ticket'],true))kh_radio_shift_require($u);eval($route);}catch(RadioTicketResponse $response){return $response;}throw new RuntimeException('route did not respond');}
$user=['id'=>8,'level'=>6,'__radio_device_id'=>'device-test','__radio_dt'=>'android'];$GLOBALS['allowed_channels']=[2,3];$GLOBALS['deny_shift']=false;
$result=run_ticket(['channel_id'=>3,'listen_all'=>0],$user);
check_ticket($result->getCode()===200&&$GLOBALS['issued_grant']['channels']===[3],'channel ticket must match an authorized selected channel');
check_ticket($GLOBALS['issued_grant']['device_id']==='device-test'&&$GLOBALS['issued_grant']['device_type']==='android','ticket is bound to the authenticated device');
$reads=Db::$reads;$result=run_ticket(['channel_id'=>4],$user);check_ticket($result->getCode()===403,'unauthorized channel denied');check_ticket(!isset($GLOBALS['issued_grant']['channels'][1])&&Db::$reads===$reads+1,'no unauthorized ticket is created');
$result=run_ticket(['listen_all'=>1],$user);check_ticket($result->getCode()===403,'listen-all requires privileged role');
$admin=$user;$admin['level']=2;Db::$settings['listen_all']=0;$result=run_ticket(['listen_all'=>1],$admin);check_ticket($result->getCode()===200&&$GLOBALS['issued_grant']['listen_all']===true&&$GLOBALS['issued_grant']['channels']===[2,3],'privileged listen-all grant is limited to active channels');
Db::$settings['enabled']=0;$result=run_ticket(['channel_id'=>2],$user);check_ticket($result->getCode()===403,'disabled radio cannot receive a ticket');
Db::$settings['enabled']=1;$GLOBALS['deny_shift']=true;$result=run_ticket(['channel_id'=>2],$user);check_ticket($result->getCode()===403,'shift gate applies before ticket issue');
echo "PASS realtime ticket authorization, device scope, channel isolation, listen-all role, disabled state and shift gate\n";
