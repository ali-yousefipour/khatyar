<?php
require_once __DIR__.'/../lib/Jwt.php';
function idleAssert($ok,$message){if(!$ok)throw new RuntimeException($message);}
$secret='synthetic-idle-test-key';$device='test-'.bin2hex(random_bytes(6));
$identity=['sub'=>123,'dt'=>'web','device_id'=>$device];
$file=dirname(__DIR__).'/.web-idle-sessions/'.hash_hmac('sha256',json_encode([123,$device]),$secret).'.lease';
try{
 $old=Jwt::sign($identity+['t'=>'a'],$secret,3600);
 idleAssert(Jwt::verify($old,$secret)===null,'Legacy web session must reauthenticate');
 $id=Jwt::webIdleStart(123,$device,$secret);
 idleAssert(is_string($id),'Create lease');
 $p=$identity+['web_idle'=>$id,'t'=>'a'];
 $access=Jwt::sign($p,$secret,3600);
 $refresh=Jwt::sign(array_merge($p,['t'=>'r']),$secret,3600);
 $media=Jwt::sign(array_merge($p,['t'=>'media']),$secret,900);
 idleAssert(Jwt::verify($access,$secret)!==null&&Jwt::verify($refresh,$secret,true)!==null&&Jwt::verify($media,$secret)!==null,'Active lease applies to all web token types');
 $record=new ReflectionMethod(Jwt::class,'webIdleRecord');
 $now=time();
 idleAssert($record->invoke(null,$p,$secret,'check',$now+299),'Lease valid before five minutes');
 idleAssert(!$record->invoke(null,$p,$secret,'check',$now+300),'Lease expires exactly at 300 seconds');
 $before=file_get_contents($file);Jwt::verify($access,$secret);Jwt::verify($refresh,$secret,true);
 idleAssert(file_get_contents($file)===$before,'Passive read and renewal verification do not touch lease');
 idleAssert($record->invoke(null,$p,$secret,'touch',$now+120),'Explicit input extends lease');
 idleAssert(!$record->invoke(null,$p,$secret,'touch',$now+420),'Expired lease cannot be revived');
 idleAssert($record->invoke(null,$p,$secret,'check',$now+419),'Touch extends to next boundary');
 // Force expired record, then verify that actual entry points reject it.
 file_put_contents($file,json_encode(['id'=>$id,'at'=>time()-300]));
 idleAssert(Jwt::verify($access,$secret)===null&&Jwt::verify($refresh,$secret,true)===null&&Jwt::verify($media,$secret)===null,'Expired access, refresh and scoped media all rejected');
 idleAssert(!Jwt::webIdleTouch($p,$secret),'Expired activity rejected');
 $new=Jwt::webIdleStart(123,$device,$secret);
 idleAssert($new!==$id&&Jwt::verify($access,$secret)===null,'New login does not revive old credential');
 $p['web_idle']=$new;idleAssert(Jwt::webIdleTouch($p,$secret),'New login activity');
 idleAssert(Jwt::webIdleEnd($p,$secret)&&!Jwt::webIdleTouch($p,$secret),'Signout irrevocable');
 $android=Jwt::sign(['sub'=>123,'dt'=>'android','device_id'=>'android-test','t'=>'r'],$secret,-3600);
 idleAssert(Jwt::verify($android,$secret,true)!==null,'Android durable refresh unchanged');
 $router=file_get_contents(__DIR__.'/../app/index.php');$routes=file_get_contents(__DIR__.'/../lib/routes.php');
 $a=strpos($router,"if (\$path === '/api/session/web-activity'");$b=strpos($router,'// Liveness',$a);
 idleAssert($a!==false&&$b!==false&&!str_contains(substr($router,$a,$b-$a),'Db::'),'Activity path does not use DB');
 idleAssert(str_contains($routes,"issueTokens((int)\$user['id'], \$deviceId, \$dt, \$payload['web_idle']??null)"),'Renewal preserves lease');
 echo "PASS five-minute browser lease, passive requests, expiry, renewal, scoped media, re-login, signout and Android isolation\n";
}finally{if(is_file($file))unlink($file);}
