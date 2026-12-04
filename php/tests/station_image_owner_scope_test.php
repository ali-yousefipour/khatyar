<?php
class Db{static $assigned=false;static function one($sql,$args){return self::$assigned?['x'=>1]:null;}}
function image_fail($status,$message){throw new RuntimeException($message,$status);}
$source=file_get_contents(__DIR__.'/../app/api/station-image.php');
$start=strpos($source,'if(!$admin&&');$end=strpos($source,"\n\$rel=",$start);
if($start===false||$end===false)throw new RuntimeException('authorization guard missing');
$guard=substr($source,$start,$end-$start);
$check=static function($admin,$owner,$assigned)use($guard){$u=['id'=>7];$row=['captured_by'=>$owner,'line_id'=>2];Db::$assigned=$assigned;eval($guard);};
$check(false,7,false);$check(false,8,true);$check(true,8,false);
try{$check(false,8,false);throw new LogicException('unrelated user allowed');}catch(RuntimeException $e){if($e->getCode()!==403)throw $e;}
if(!str_contains($source,'s.line_id,s.captured_by')||!str_contains($source,'photo_path,line_id,captured_by'))throw new RuntimeException('photo/sign owner metadata missing');
echo "PASS station image: owner, assigned line, admin allowed; unrelated account denied\n";
