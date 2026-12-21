<?php
// Execute the actual isolated route with a deterministic fake database.
$source=file_get_contents(__DIR__.'/../lib/routes.php');
$start=strpos($source,"route('GET', '/api/admin/report', function");
$end=strpos($source,'// ==================== بکاپ',$start);
if($start===false||$end===false) throw new RuntimeException('missing report route');
function route($method,$path,$handler){$GLOBALS['reportHandler']=$handler;}
function fa_datetime($value){return $value;}
function _ensure_temp_line_drivers(){}
function checkReport($ok,$label){if(!$ok)throw new RuntimeException($label);echo "PASS $label\n";}
class Http { public static function error($msg,$status){throw new RuntimeException($msg,$status);} }
class Db {
  public static $rows=[];
  public static $sql='';
  public static $params=[];
  public static function one($sql,$params=[]){return $params===[700]?['id'=>700]:null;}
  public static function all($sql,$params=[]){
    self::$sql=$sql;self::$params=$params;
    $rows=self::$rows;
    if(str_contains($sql,' AND id<?')){
      $id=end($params);
      $rows=array_values(array_filter($rows,fn($r)=>$r['report_id']<$id));
    }elseif(preg_match('/ AND \(([anc]\.created_at)<\? OR \(\1=\? AND [anc]\.id<\?\)\)/',$sql)){
      [$date,$sameDate,$id]=array_slice($params,-3);
      if($date!==$sameDate)throw new RuntimeException('cursor dates differ');
      $rows=array_values(array_filter($rows,fn($r)=>$r['created_at']<$date||($r['created_at']===$date&&$r['report_id']<$id)));
    }
    if(preg_match('/ LIMIT (\d+)$/',$sql,$m))return array_slice($rows,0,(int)$m[1]);
    return $rows;
  }
}
eval(substr($source,$start,$end-$start));
$roles=['beneficiary','helper','driver','operator','assistant',null,'unknown','کمکی','other'];
$labels=['بهره‌بردار','کمکی','راننده','بهره‌بردار','کمکی','راننده','بهره‌بردار','کمکی','نامشخص'];
for($id=6503;$id>=1;$id--){
  $i=(6503-$id)%count($roles);
  Db::$rows[]=['report_id'=>$id,'created_at'=>'2026-12-20 '.($id>3200?'12':'11').':00:00','exit_at'=>null,
    'nid'=>(string)$id,'driver'=>'راننده '.$id,'vrole'=>$roles[$i],'dtype'=>$i===5?'driver':($i===6?'beneficiary':''),
    'line'=>'700','line_code'=>'23','plate'=>'plate','by_user'=>'بازرس','reason'=>'تذکر','priority'=>'low',
    'person_title'=>'راننده '.$id,'national_id'=>(string)$id,'amount'=>1000,'status'=>'paid'];
}
foreach(['attendance','notices','checklists','bills'] as $type){
  $all=[];$cursor=null;$calls=0;
  do{
    $_GET=['type'=>$type,'batch'=>'1','from'=>'2026-12-01','to'=>'2026-12-21'];
    if($cursor){$_GET['before_id']=$cursor['id'];if(isset($cursor['date']))$_GET['before_date']=$cursor['date'];}
    $page=$GLOBALS['reportHandler']([],[],[]);
    if(!str_ends_with(Db::$sql,'LIMIT 1001')||count($page['rows'])>1000)throw new RuntimeException('unbounded paged query');
    if($cursor&&$type!=='bills'&&array_slice(Db::$params,0,2)!==['2026-12-01','2026-12-21'])throw new RuntimeException('date filters lost');
    $all=array_merge($all,$page['rows']);$cursor=$page['next_cursor'];$calls++;
    if($calls>8)throw new RuntimeException('cursor did not advance');
  }while($cursor!==null);
  checkReport(count($all)===6503&&$calls===7,"$type returns every row above 5000");
  $idx=$type==='bills'?1:2;
  checkReport(array_column($all,$idx)===array_map('strval',range(6503,1)),"$type has no omissions or duplicates, including tied timestamps");
  if($type!=='bills')checkReport(array_column(array_slice($all,0,9),6)===$labels,"$type activity labels are Persian including fallback");
  $_GET=['type'=>$type];$legacy=$GLOBALS['reportHandler']([],[],[]);
  checkReport($legacy['rows']===$all&&!array_key_exists('next_cursor',$legacy),"$type legacy response has no 5000 ceiling");
  $_GET=['type'=>$type,'batch'=>'1','before_id'=>'0'];
  try{$GLOBALS['reportHandler']([],[],[]);throw new RuntimeException('invalid cursor accepted');}
  catch(RuntimeException $e){if($e->getCode()!==400)throw $e;}
}

Db::$rows=[
  ['driver'=>'راننده یک','nid'=>'0012345678','attendance_count'=>'3','present_days'=>'2','last_attendance'=>'2026-12-21 23:59:59'],
  ['driver'=>'راننده دو','nid'=>'0000012345','attendance_count'=>'0','present_days'=>'0','last_attendance'=>null]
];
$_GET=['type'=>'line_attendance','line_id'=>'700','batch'=>'1','from'=>'2026-12-01','to'=>'2026-12-21'];
$lineReport=$GLOBALS['reportHandler']([],[],[]);
checkReport($lineReport['next_cursor']===null&&$lineReport['rows']===[
  ['راننده یک','0012345678',3,2,'2026-12-21 23:59:59'],
  ['راننده دو','0000012345',0,0,'']
], 'line attendance response includes integer visit/day counts, string identifiers and zero attendance');
checkReport(Db::$params===[700,700,'2026-12-22 00:00:00','2026-12-01 00:00:00',700,'2026-12-01 00:00:00','2026-12-22 00:00:00'], 'line attendance includes full final day and binds every line and date');
checkReport(!str_contains(Db::$sql,'LIMIT'), 'line attendance has no artificial row ceiling');
$valid=$_GET;
foreach([['line_id'=>'0'],['from'=>'2026-02-30'],['from'=>'2026-12-22'],['to'=>''],['line_id'=>'999']] as $invalid){
  $_GET=array_replace($valid,$invalid);
  try{$GLOBALS['reportHandler']([],[],[]);throw new RuntimeException('invalid line/date accepted');}
  catch(RuntimeException $e){if($e->getCode()!==($invalid===['line_id'=>'999']?404:422))throw $e;}
}
checkReport(true,'line attendance rejects missing/invalid lines and dates');
