<?php
require_once __DIR__.'/../lib/Media.php';
require_once __DIR__.'/../tools/legacy_media_byte_audit.php';
function check($v,$m){if(!$v)throw new RuntimeException($m);}
$db=new PDO(getenv('AUDIT_TEST_DSN'),getenv('AUDIT_TEST_USER'),getenv('AUDIT_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("CREATE TABLE reports(id INT PRIMARY KEY,attachment_data LONGTEXT NULL) ENGINE=InnoDB");
$db->exec("CREATE TABLE form_submissions(id INT PRIMARY KEY,answers JSON) ENGINE=InnoDB");
$db->exec("CREATE TABLE other_media(a INT,b INT,payload LONGTEXT,PRIMARY KEY(a,b)) ENGINE=InnoDB");
$im=imagecreatetruecolor(40,40);ob_start();imagejpeg($im);$raw=ob_get_clean();imagedestroy($im);
$b64=base64_encode($raw);$uri='data:image/jpeg;base64,'.$b64;
$s=$db->prepare("INSERT INTO reports VALUES(?,?)");$s->execute([1,null]);$s->execute([2,$uri]);$s->execute([3,'ordinary text']);
$db->prepare("INSERT INTO form_submissions VALUES(1,?)")->execute([json_encode(['nested'=>[$uri,$b64]])]);
$catalog=LegacyMediaByteAudit::catalog($db);
check(isset($catalog['reports.attachment_data'],$catalog['form_submissions.answers'])&&$catalog['other_media.payload']['pk']===null,'schema candidate coverage');
$dir=sys_get_temp_dir().'/kh-media-audit-'.bin2hex(random_bytes(6));mkdir($dir,0700);
$r=LegacyMediaByteAudit::run($db,$dir,10,8);
check($r['ok']&&$r['totals']['base64_images']===3&&$r['totals']['base64_bytes']===3*strlen($b64)&&$r['totals']['json_images']===2,'exact validated nested and scalar bytes '.json_encode($r));
check($r['unsupported_columns']===1&&!$r['scan_complete']&&$r['supported_scan_complete'],'unsupported explicitly incomplete');
$r2=LegacyMediaByteAudit::run($db,$dir,10,8);
check($r2['totals']===$r['totals']&&$r2['scan_id']===$r['scan_id'],'durable checkpoint not double counted');
check($db->query("SELECT attachment_data FROM reports WHERE id=2")->fetchColumn()===$uri,'read-only original unchanged');
check((fileperms($dir.'/legacy-media-byte-audit/checkpoint.json')&0077)===0,'checkpoint private');
echo "PASS validated byte totals, nested JSON, incomplete schema, private durable checkpoint and read-only audit\n";
