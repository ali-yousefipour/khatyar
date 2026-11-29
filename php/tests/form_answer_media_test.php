<?php
require __DIR__.'/../lib/FormAnswerMedia.php';
function check($ok,$msg){if(!$ok)throw new RuntimeException($msg);}
$root=sys_get_temp_dir().'/form-answer-media-'.bin2hex(random_bytes(8));mkdir($root,0700);
$im=imagecreatetruecolor(400,300);imagefilledrectangle($im,0,0,399,299,imagecolorallocate($im,20,100,200));ob_start();imagepng($im);$raw=ob_get_clean();imagedestroy($im);
$png='data:image/png;base64,'.base64_encode($raw);
$im=imagecreatetruecolor(48,32);imagealphablending($im,false);imagesavealpha($im,true);
imagefill($im,0,0,imagecolorallocatealpha($im,255,255,255,127));ob_start();imagepng($im);$signature=ob_get_clean();imagedestroy($im);
$sig='data:image/png;base64,'.base64_encode($signature);
$schema=[['key'=>'pictures','type'=>'file'],['key'=>'sig','type'=>'signature'],['key'=>'note','type'=>'text']];
$j=static fn($v)=>json_encode($v,JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
$input='{"pictures":['.$j($png).',{"nested":'.$j(base64_encode($raw)).'}], "sig":'.$j($sig).', "note":'.$j($png).', "large":900719925474099312345,"decimal":1.2300,"flag":true,"empty":{}}';
$settings=['image_max_width'=>240,'image_max_height'=>240,'image_max_bytes'=>100000,'image_quality'=>45];
$dry=FormAnswerMedia::externalize($root,$input,$schema,false,false,$settings);
check($dry['images']===3&&$dry['file_bytes_written']===0&&!is_dir($root.'/private'),'dry run has no filesystem writes');
$apply=FormAnswerMedia::externalize($root,$input,$schema,true,false,$settings);
check($apply['images']===3&&$apply['file_bytes_written']>0,'migrated nested images');
check($apply['json']===$dry['json'],'deterministic references');
check(str_contains($apply['json'],'"note":'.$j($png).', "large":900719925474099312345,"decimal":1.2300,"flag":true,"empty":{}'),'all unrelated bytes preserved');
$parsed=json_decode($apply['json'],true);
check(FormAnswerMedia::isReference($parsed['pictures'][0])&&$parsed['pictures'][0]===$parsed['pictures'][1]['nested'],'dedup within form');
check(str_ends_with($parsed['pictures'][0],'.jpg')&&str_ends_with($parsed['sig'],'.png'),'photo JPEG and signature PNG');
$hydrated=json_decode(FormAnswerMedia::hydrate($root,$apply['json'],$schema),true);
check($hydrated['sig']===$sig&&$hydrated['note']===$png&&str_starts_with($hydrated['pictures'][0],'data:image/jpeg;base64,'),'authorized legacy response hydrated');
check(FormAnswerMedia::externalize($root,$apply['json'],$schema,true,false,$settings)['images']===0,'idempotent');
check(FormAnswerMedia::externalize($root,'[]',$schema,true,true,$settings)['json']==='[]','empty answers compatible');
foreach([$j(['note'=>$png]),$j(['pictures'=>$parsed['pictures'][0]])] as $bad){
  try{FormAnswerMedia::externalize($root,$bad,$schema,true,true,$settings);throw new RuntimeException('invalid incoming image accepted');}
  catch(InvalidArgumentException $expected){}
}
$db=new PDO(getenv('RETENTION_TEST_DSN'),getenv('RETENTION_TEST_USER'),getenv('RETENTION_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("CREATE TABLE custom_forms (id INT PRIMARY KEY, `schema` LONGTEXT) ENGINE=InnoDB");
$db->exec("CREATE TABLE form_submissions (id INT PRIMARY KEY,form_id INT,answers LONGTEXT) ENGINE=InnoDB");
$st=$db->prepare("INSERT INTO custom_forms VALUES(?,?)");$st->execute([1,$j($schema)]);
$st=$db->prepare("INSERT INTO form_submissions VALUES(?,?,?)");$st->execute([1,1,$input]);$invalid=$j(['pictures'=>'data:image/png;base64,not-valid-image']);$st->execute([2,1,$invalid]);
$preview=FormAnswerMedia::migrate($db,$root,false,0,1);
check($preview['ok']&&$preview['eligible']===1&&$preview['more']&&$preview['cursor']===1,'bounded dry run');
check($db->query('SELECT answers FROM form_submissions WHERE id=1')->fetchColumn()===$input,'preview does not update');
$run=FormAnswerMedia::migrate($db,$root,true,0,1);
check($run['ok']&&$run['migrated']===1&&$run['source_bytes_cleared']>0,'database JSON CAS update');
check(str_contains($db->query('SELECT answers FROM form_submissions WHERE id=1')->fetchColumn(),'khform:v1:'),'DB stores file reference');
$failed=FormAnswerMedia::migrate($db,$root,true,$run['cursor'],1);
check($failed['ok']&&!$failed['more']&&count($failed['issues'])===1,'invalid image retained and reported');
check($db->query('SELECT answers FROM form_submissions WHERE id=2')->fetchColumn()===$invalid,'invalid data intact');
$again=FormAnswerMedia::migrate($db,$root,true,0,2);
check($again['ok']&&$again['migrated']===0,'repeat migration does not change references');
$file=$root.'/private/form-answer-media/'.substr($parsed['sig'],strlen('khform:v1:'));
unlink($file);symlink(__FILE__,$file);
try{FormAnswerMedia::hydrate($root,$apply['json'],$schema);throw new RuntimeException('symlink was accepted');}catch(RuntimeException $e){check($e->getMessage()!=='symlink was accepted','reject symlink media');}
$db->exec("DROP TABLE form_submissions");$db->exec("DROP TABLE custom_forms");
echo "PASS private form images, exact JSON tokens, signatures, nested data, dry run, CAS, idempotence and symlink rejection\n";
