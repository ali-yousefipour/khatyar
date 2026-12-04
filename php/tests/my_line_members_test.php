<?php
class Db{static $allowed=true,$rows=[],$reads=0;static function one($sql,$args){return self::$allowed?['line_id'=>2]:null;}static function all($sql,$args){self::$reads++;if(!str_contains($sql,'LIMIT 51 OFFSET'))throw new Exception('unbounded query');return self::$rows;}}
class Http{static function error($message,$code){throw new RuntimeException($message,$code);}}
function route($method,$path,$handler){$GLOBALS['handler']=$handler;}
$source=file_get_contents(__DIR__.'/../lib/routes.php');$start=strpos($source,"route('GET','/api/my/lines/{id}/members'");$end=strpos($source,"route('GET', '/api/my/reports'",$start);eval(substr($source,$start,$end-$start));
Db::$rows=array_fill(0,51,['id'=>1]);$_GET=['kind'=>'fleet'];$r=$GLOBALS['handler'](['id'=>2],[],['id'=>7]);if(count($r['items'])!==50||!$r['has_more'])throw new Exception('pagination failed');
foreach([['kind'=>'invalid'],['page'=>0],['page'=>'1 OR 1=1']] as $params){$_GET=$params;try{$GLOBALS['handler'](['id'=>2],[],['id'=>7]);throw new Exception('invalid input accepted');}catch(RuntimeException $e){if($e->getCode()!==422)throw $e;}}
Db::$allowed=false;$reads=Db::$reads;try{$GLOBALS['handler'](['id'=>2],[],['id'=>7]);throw new Exception('scope bypass');}catch(RuntimeException $e){if($e->getCode()!==403||Db::$reads!==$reads)throw $e;}
echo "PASS line members: assigned-line scope, bounded pagination and validation\n";
