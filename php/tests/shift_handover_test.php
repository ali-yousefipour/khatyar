<?php
// Execute real start/accept callbacks with transactional failure injection.
class Http { static function error($message,$code=400){throw new RuntimeException($message,$code);} }
function _ensure_attendance_phase1_schema(){}
function _attendance_auto_close_stale($id){}
function user_checkin_line_ids($u){return Db::$allowed;}
function validGeo($lat,$lng){return [$lat,$lng];}
function _station_name_at($lat,$lng,$lines){return 'fixture station';}
class Tx {
    public $active=false,$snapshot;
    function beginTransaction(){$this->active=true;$this->snapshot=[Db::$handover,Db::$source,Db::$created];}
    function commit(){$this->active=false;}
    function inTransaction(){return $this->active;}
    function rollBack(){[Db::$handover,Db::$source,Db::$created]=$this->snapshot;$this->active=false;}
}
class Db {
    static $tx,$handover,$source,$created=[],$allowed=[7],$myOpen=false,$fail='',$inactive=0,$queries=[];
    static function pdo(){return self::$tx??=new Tx;}
    static function one($sql,$p=[]){
        self::$queries[]=$sql;
        if(str_contains($sql,'FROM users'))return ['id'=>$p[0],'is_active'=>$p[0]!==self::$inactive?1:0];
        if(str_contains($sql,'FROM shift_handovers'))return self::$handover;
        if(str_contains($sql,'SELECT NOW()'))return ['event_at'=>'2026-12-05 12:00:00'];
        if(str_contains($sql,'WHERE handover_id='))return self::$created[0]??null;
        if(str_contains($sql,'WHERE id=?'))return self::$source;
        if(str_contains($sql,'FROM staff_attendance'))return $p[0]===1?((self::$source['check_out']??null)===null?self::$source:null):(self::$myOpen?['id'=>90]:null);
        throw new RuntimeException('Unhandled fixture query: '.$sql);
    }
    static function run($sql,$p){
        if(str_contains($sql,'UPDATE staff_attendance'))self::$source['check_out']=$p[0];
        if(str_contains($sql,'UPDATE shift_handovers')){
            if(self::$fail==='consume')throw new RuntimeException('fixture consume failure',500);
            self::$handover['status']='accepted';self::$handover['to_user_id']=$p[0];
        }
        return new class {function rowCount(){return 1;}};
    }
    static function insert($sql,$p){
        if(self::$fail==='insert')throw new RuntimeException('fixture insert failure',500);
        if(str_contains($sql,'shift_handovers'))return 5;
        self::$created[]=['id'=>42,'user_id'=>$p[0],'line_id'=>$p[1],'check_in'=>$p[3]];return 42;
    }
    static function reset(){
        self::$handover=['id'=>5,'token'=>str_repeat('a',48),'from_user_id'=>1,'to_user_id'=>null,'line_id'=>7,'attendance_id'=>8,'status'=>'pending','valid_now'=>1];
        self::$source=['id'=>8,'user_id'=>1,'line_id'=>7,'check_in'=>'2026-12-05 08:00:00','check_out'=>null];
        self::$created=[];self::$allowed=[7];self::$myOpen=false;self::$fail='';self::$inactive=0;self::$queries=[];
    }
}
$handlers=[];
function route($method,$path,$callback){$GLOBALS['handlers'][$path]=$callback;}
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$a=strpos($source,"route('POST', '/api/my/shift-handover/start'");$b=strpos($source,"route('GET', '/api/my/work-timer'",$a);eval(substr($source,$a,$b-$a));
function accept($body=[],$uid=2){return $GLOBALS['handlers']['/api/my/shift-handover/accept']([],array_merge(['token'=>'SHIFT_HANDOVER:'.str_repeat('a',48),'lat'=>36.3,'lng'=>59.6],$body),['id'=>$uid]);}
function expectCode($fn,$code){try{$fn();}catch(RuntimeException $e){if($e->getCode()===$code)return;throw $e;}throw new RuntimeException('Expected rejection '.$code);}
Db::reset();$result=accept();
if($result['checkin_id']!==42||Db::$source['check_out']!==Db::$created[0]['check_in']||Db::$handover['status']!=='accepted')throw new RuntimeException('Atomic handover/time continuity failed');
$replay=accept();if(empty($replay['replayed'])||count(Db::$created)!==1)throw new RuntimeException('Response loss replay duplicated attendance');
Db::$created[0]['check_out']='2026-12-05 13:00:00';if(empty(accept()['session_closed'])||count(Db::$created)!==1)throw new RuntimeException('Closed replay reopened attendance');
if(!in_array('SELECT id,is_active FROM users WHERE id=? FOR UPDATE',Db::$queries,true)||!array_filter(Db::$queries,fn($s)=>str_contains($s,'shift_handovers WHERE token=? FOR UPDATE')))throw new RuntimeException('Concurrency locks missing');
foreach(['insert','consume'] as $failure){Db::reset();Db::$fail=$failure;expectCode(fn()=>accept(),500);if(Db::$source['check_out']!==null||Db::$created||Db::$handover['status']!=='pending'||Db::pdo()->inTransaction())throw new RuntimeException('Partial handover persisted after '.$failure);}
foreach(['expired','closed','wrong-line','inactive','already-open','used'] as $case){
    Db::reset();$code=409;
    if($case==='expired')Db::$handover['valid_now']=0;
    if($case==='closed')Db::$source['check_out']='2026-12-05 10:00:00';
    if($case==='wrong-line'){Db::$allowed=[9];$code=403;}
    if($case==='inactive'){Db::$inactive=1;$code=403;}
    if($case==='already-open'){Db::$myOpen=true;$code=400;}
    if($case==='used'){Db::$handover['status']='accepted';Db::$handover['to_user_id']=3;}
    expectCode(fn()=>accept(),$code);if(Db::$created||Db::pdo()->inTransaction())throw new RuntimeException('Rejected case mutated state: '.$case);
}
Db::reset();expectCode(fn()=>accept([],1),422);expectCode(fn()=>accept(['token'=>'invalid']),422);
$start=$handlers['/api/my/shift-handover/start'];$r=$start([],['ttl_min'=>99],['id'=>1]);
if(strlen($r['token'])!==48||$r['qr']!=='SHIFT_HANDOVER:'.$r['token']||$r['expires_min']!==15||$r['attendance_id']!==8)throw new RuntimeException('Start QR contract');
Db::$source['check_out']='2026-12-05 10:00:00';expectCode(fn()=>$start([],[],['id'=>1]),400);
echo "PASS real handover callbacks: atomic pair, timestamp continuity, replay, rollback, expired/closed/unauthorized/self/inactive/open guards and QR contract\n";
