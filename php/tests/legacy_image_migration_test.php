<?php
require __DIR__.'/../lib/Media.php';
function ok($v,$m){if(!$v)throw new RuntimeException($m);}
$db=new PDO(getenv('RETENTION_TEST_DSN'),getenv('RETENTION_TEST_USER'),getenv('RETENTION_TEST_PASS'),[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION,PDO::ATTR_EMULATE_PREPARES=>false]);
$db->exec("CREATE TABLE IF NOT EXISTS app_settings (`key` VARCHAR(100) PRIMARY KEY,value TEXT) ENGINE=InnoDB");
$db->exec("CREATE TABLE IF NOT EXISTS reports (id INT PRIMARY KEY,created_at DATETIME,attachment_path VARCHAR(255),attachment_data LONGTEXT) ENGINE=InnoDB");
$db->exec("DELETE FROM reports");$db->exec("DELETE FROM app_settings");
$db->exec("INSERT INTO app_settings VALUES('image_max_width','240'),('image_max_height','240'),('image_max_bytes','100000'),('attachment_retention_days','30')");
$im=imagecreatetruecolor(400,300);imagefilledrectangle($im,0,0,399,299,imagecolorallocate($im,255,0,0));ob_start();imagepng($im);$raw=ob_get_clean();imagedestroy($im);
$png='data:image/png;base64,'.base64_encode($raw);
$pdf='data:application/pdf;base64,'.base64_encode('%PDF-1.4 test');
$st=$db->prepare("INSERT INTO reports VALUES(?,DATE_SUB(NOW(),INTERVAL ? DAY),?,?)");
$st->execute([1,1,null,$png]);$st->execute([2,1,null,$pdf]);$st->execute([3,100,null,$png]);$st->execute([4,1,'uploads/reports/existing.jpg',$png]);
$root=sys_get_temp_dir().'/legacy-jpeg-'.bin2hex(random_bytes(8));mkdir($root,0700);
$dry=LegacyImageMigration::run($db,$root,false,[],10,'reports');
ok($dry['ok']&&$dry['report']['reports']['eligible']===1&&$dry['report']['reports']['failed']===1,'preview valid image only');
ok(count(scandir($root))===2,'preview no file');
ok($db->query('SELECT attachment_data FROM reports WHERE id=1')->fetchColumn()===$png,'preview no update');
$run=LegacyImageMigration::run($db,$root,true,[],10,'reports');
ok($run['ok']&&$run['migrated']===1&&$run['source_bytes_cleared']===strlen($png),'migration metrics '.json_encode($run));
$r=$db->query('SELECT attachment_path,attachment_data FROM reports WHERE id=1')->fetch(PDO::FETCH_ASSOC);
ok($r['attachment_data']===null,'verified source cleared');
$f=$root.'/'.substr($r['attachment_path'],8);$dim=getimagesize($f);
ok($dim[2]===IMAGETYPE_JPEG&&$dim[0]<=240&&$dim[1]<=240&&filesize($f)<=100000,'JPEG bounds and type');
ok($db->query('SELECT attachment_data FROM reports WHERE id=2')->fetchColumn()===$pdf,'PDF preserved');
ok($db->query('SELECT attachment_data FROM reports WHERE id=3')->fetchColumn()===$png,'expired retained for retention workflow');
ok($db->query('SELECT attachment_data FROM reports WHERE id=4')->fetchColumn()===$png,'existing path conflict preserved');
$again=LegacyImageMigration::run($db,$root,true,[],10,'reports');
ok($again['ok']&&$again['migrated']===0,'idempotent');
// Matching existing file is reusable; mismatches remain untouched.
$jpeg=LegacyImageMigration::jpeg($png,240,240,45,100000);
ok(is_string($jpeg),'fixture JPEG');
file_put_contents($root.'/reports/existing.jpg',$jpeg);
$duplicate=LegacyImageMigration::run($db,$root,true,[],10,'reports');
ok($duplicate['ok']&&$duplicate['migrated']===1&&$duplicate['jpeg_bytes_written']===0,'verified duplicate reconciled');
ok($db->query('SELECT attachment_data FROM reports WHERE id=4')->fetchColumn()===null,'duplicate source cleared');
// Identical bytes behind a symlink must not authorize removal of legacy data.
$st->execute([5,1,'uploads/reports/link.jpg',$png]);
ok(symlink($root.'/reports/existing.jpg',$root.'/reports/link.jpg'),'symlink fixture');
ok(LegacyImageMigration::existingFile($root,'uploads/reports/link.jpg')===null,'reject symlink file');
ok(symlink($root.'/reports',$root.'/notices'),'symlink directory fixture');
ok(LegacyImageMigration::existingFile($root,'uploads/notices/existing.jpg')===null,'reject symlink directory');
ok(LegacyImageMigration::existingFile($root,'uploads/reports/../reports/existing.jpg')===null,'reject traversal');
$symlink=LegacyImageMigration::run($db,$root,true,[],10,'reports');
ok($symlink['ok']&&$db->query('SELECT attachment_data FROM reports WHERE id=5')->fetchColumn()===$png,'symlink source preserved');
// Preserve transparent PNGs for explicit format policy rather than flattening signatures.
$alpha=imagecreatetruecolor(32,32);
imagealphablending($alpha,false);imagesavealpha($alpha,true);
imagefill($alpha,0,0,imagecolorallocatealpha($alpha,255,255,255,127));
ob_start();imagepng($alpha);$alphaRaw=ob_get_clean();imagedestroy($alpha);
ok(LegacyImageMigration::jpeg(base64_encode($alphaRaw),240,240,45,100000)===null,'transparent PNG preserved');
// Read-only audit validates raw Base64 and nested JSON separately from ordinary text.
$rawB64=base64_encode($raw);
$audit=LegacyImageMigration::auditValue(json_encode(['pictures'=>[$png,['raw'=>$rawB64]],'note'=>'unrelated data','pdf'=>$pdf]));
ok($audit['images']===2&&$audit['json_images']===2&&$audit['base64_images']===2&&$audit['base64_bytes']===2*strlen($rawB64),'nested JSON audit bytes');
ok(LegacyImageMigration::auditValue($raw)['binary_images']===1,'binary audit');
ok(LegacyImageMigration::auditValue(str_repeat('a',100))['images']===0,'ordinary string ignored');
ok(LegacyImageMigration::auditValue('data:image/png;base64,not_a_valid_image')['unverified']===1,'invalid data URI flagged');
$db->exec("CREATE TABLE IF NOT EXISTS legacy_image_audit_fixture (id BIGINT PRIMARY KEY, payload LONGTEXT) ENGINE=InnoDB");
$db->exec("DELETE FROM legacy_image_audit_fixture");
$insert=$db->prepare('INSERT INTO legacy_image_audit_fixture VALUES (?,?)');
$insert->execute([1,$rawB64]);$insert->execute([2,json_encode(['image'=>$png])]);$insert->execute([3,'ordinary text']);
$page=LegacyImageMigration::auditColumnPage($db,'legacy_image_audit_fixture','payload',null,2);
ok($page['ok']&&!$page['complete']&&$page['cursor']==='2'&&$page['base64_images']===2,'first keyset audit page');
$next=LegacyImageMigration::auditColumnPage($db,'legacy_image_audit_fixture','payload',$page['cursor'],2);
ok($next['ok']&&$next['complete']&&$next['rows_scanned']===1&&$next['base64_images']===0,'last keyset audit page');
$db->exec("DROP TABLE legacy_image_audit_fixture");
// A distant legacy image must be found through bounded empty windows.
$db->exec("DELETE FROM reports");
for($i=1;$i<=220;$i++)$st->execute([$i,1,null,null]);
$st->execute([221,1,null,$png]);
$one=LegacyImageMigration::run($db,$root,false,[],1,'reports');
ok($one['ok']&&$one['more']&&$one['cursors']['reports']===100&&$one['report']['reports']['scanned_ids']===100,'first sparse migration window');
$two=LegacyImageMigration::run($db,$root,false,$one['cursors'],1,'reports');
ok($two['more']&&$two['cursors']['reports']===200,'second sparse migration window');
$three=LegacyImageMigration::run($db,$root,true,$two['cursors'],1,'reports');
ok($three['ok']&&!$three['more']&&$three['migrated']===1&&$three['cursors']['reports']==='done','bounded sparse migration completes safely');
echo "PASS legacy JPEG migration preview, compression, CAS persistence, preservation, repeat and sparse cursor\n";
